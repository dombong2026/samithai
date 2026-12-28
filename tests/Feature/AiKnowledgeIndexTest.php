<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\AiKnowledgeIndex;
use App\Support\AiKnowledgeStore;
use App\Support\HostedOllama;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

final class AiKnowledgeIndexTest extends TestCase
{
    use RefreshDatabase;

    private const BASE='http://127.0.0.1:11434';
    protected function setUp(): void
    {
        parent::setUp();
        config(['ai_workspace.enabled'=>true,'ai_workspace.semantic_enabled'=>true,'ai_workspace.index_enabled'=>true]);
        Http::preventStrayRequests();
    }
    private function digest(): string {return str_repeat('a',64);}
    private function fixture(array $vectors, ?string $digest=null): void
    {
        Http::fake([
            self::BASE.'/api/tags'=>fn()=>Http::response(['models'=>[['name'=>HostedOllama::EMBEDDING_MODEL,'size'=>100,'digest'=>$digest??$this->digest()]]]),
            self::BASE.'/api/show'=>fn()=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>fn()=>Http::response(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>$vectors]),
        ]);
    }
    private function createSource(User $owner,string $title='Saved',string $body='Reviewed text')
    {
        return app(AiKnowledgeStore::class)->create($owner->id,$title,$body);
    }

    public function test_synthetic_bilingual_benchmark_uses_actual_web_transport_and_query_only_ranking(): void
    {
        $corpus = \Tests\Support\KnowledgeRetrievalBenchmark::corpus();
        $dimension = count($corpus['sources']) + 2;
        $vec = static fn ($i) => array_map(static fn ($j) => (int) ($i === $j), range(0, $dimension - 1));
        $sequence = Http::sequence();
        $expectedInputs = [];
        foreach ($corpus['sources'] as $i=>$source) {
            $chunks = AiKnowledgeIndex::chunks($source);
            $expectedInputs[] = $chunks;
            $vectors = [];
            foreach ($chunks as $p=>$chunk) $vectors[] = $vec($source['id'] === 'handbook' && $p !== 2 ? $dimension - 1 : $i);
            $sequence->push(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>$vectors]);
        }
        foreach ($corpus['queries'] as $q) {
            $expectedInputs[] = [$q['text']];
            $i = array_search($q['source'], array_column($corpus['sources'], 'id'), true);
            $sequence->push(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>[$vec($i)]]);
        }
        Http::fake([
            self::BASE.'/api/tags'=>fn()=>Http::response(['models'=>[['name'=>HostedOllama::EMBEDDING_MODEL,'size'=>100,'digest'=>$this->digest()]]]),
            self::BASE.'/api/show'=>fn()=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>$sequence,
        ]);
        $result = \Tests\Support\KnowledgeRetrievalBenchmark::evaluate([app(HostedOllama::class), 'indexEmbedding']);
        $this->assertEquals(1, $result['overall']['hitAt1']);
        $this->assertEquals(1, $result['overall']['jointTop1PassageAccuracy']);
        $this->assertSame(6, $result['byLanguage']['en']['queries']);
        $this->assertSame(6, $result['byLanguage']['km']['queries']);
        $this->assertSame(9, $result['passages']);
        $this->assertSame($this->digest(), $result['digest']);
        $inputs = Http::recorded(fn(Request $r)=>$r->url()===self::BASE.'/api/embed')->map(fn($pair)=>$pair[0]->data()['input'])->values()->all();
        $this->assertSame($expectedInputs, $inputs);
        $this->assertDatabaseCount('ai_knowledge_sources', 0);
        $this->assertDatabaseCount('ai_knowledge_indexes', 0);
        $this->assertStringNotContainsString($corpus['queries'][0]['text'], json_encode($result));
    }

    public function test_index_requires_auth_and_separate_gate_and_removal_works_disabled(): void
    {
        $owner=User::factory()->create();$s=$this->createSource($owner);
        $build=route('ai.knowledge.index-build',$s->id);
        $search=route('ai.knowledge.index-search');
        $this->postJson($build,['revision'=>0])->assertUnauthorized();
        $this->getJson(route('ai.knowledge.index-state'))->assertUnauthorized();
        $this->actingAs($owner);
        config(['ai_workspace.index_enabled'=>false]);
        $this->postJson($build,['revision'=>0])->assertNotFound();
        $this->postJson($search,['query'=>'meaning'])->assertNotFound();
        app(AiKnowledgeIndex::class)->save($owner->id,$s->id,0,$this->digest(),[[1,0]]);
        $this->getJson(route('ai.knowledge.index-state'))->assertExactJson(['indexed'=>[['id'=>$s->id,'revision'=>0]]]);
        $this->deleteJson(route('ai.knowledge.index-remove',$s->id),['revision'=>0])->assertExactJson(['indexed'=>[]]);
        $this->assertDatabaseHas('ai_knowledge_sources',['id'=>$s->id]);
        $this->assertDatabaseCount('ai_knowledge_indexes',0);
        Http::assertNothingSent();
    }

    public function test_build_encrypted_index_then_search_sends_only_query_and_returns_best_passage(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);
        $s=$this->createSource($owner,'Reviewed',str_repeat('ខ',800).str_repeat('ក',400));
        $chunks=AiKnowledgeIndex::chunks(app(AiKnowledgeStore::class)->detail($s));
        $this->assertCount(2,$chunks);
        Http::fake([
            self::BASE.'/api/tags'=>fn()=>Http::response(['models'=>[['name'=>HostedOllama::EMBEDDING_MODEL,'size'=>100,'digest'=>$this->digest()]]]),
            self::BASE.'/api/show'=>fn()=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>Http::sequence()
                ->push(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>[[0,1],[1,0]]])
                ->push(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>[[1,0]]]),
        ]);
        $this->postJson(route('ai.knowledge.index-build',$s->id),['revision'=>0])->assertOk()
            ->assertExactJson(['indexed'=>[['id'=>$s->id,'revision'=>0]]]);
        Http::assertSent(fn(Request $r)=>$r->url()===self::BASE.'/api/embed'&&$r->data()['input']===$chunks);
        $cipher=DB::table('ai_knowledge_indexes')->where('source_id',$s->id)->value('vectors');
        $this->assertStringNotContainsString('[[0,1],[1,0]]',$cipher);
        Http::assertSentCount(4);
        $this->postJson(route('ai.knowledge.index-search'),['query'=>'policy'])->assertOk()
            ->assertJsonPath('examined',1)->assertJsonPath('stale',0)->assertJsonPath('sources.0.id',$s->id)
            ->assertJsonPath('sources.0.part',2)->assertJsonPath('sources.0.parts',2)
            ->assertJsonMissingPath('sources.0.body')->assertJsonMissingPath('sources.0.vectors');
        Http::assertSent(fn(Request $r)=>$r->url()===self::BASE.'/api/embed'&&$r->data()['input']===['policy']);
        Http::assertSentCount(8);
        $this->patchJson(route('ai.knowledge.update',$s->id),['revision'=>0,'title'=>'Changed','body'=>'New text'])->assertOk();
        $this->assertDatabaseCount('ai_knowledge_indexes',0);
    }

    public function test_indexed_search_is_owner_scoped_across_older_sources_and_skips_changed_model(): void
    {
        $owner=User::factory()->create();$other=User::factory()->create();$this->actingAs($owner);
        $index=app(AiKnowledgeIndex::class);
        $first=$this->createSource($owner,'Oldest');$index->save($owner->id,$first->id,0,$this->digest(),[[1,0]]);
        for($i=0;$i<15;$i++){
            $s=$this->createSource($owner,'More '.$i);$index->save($owner->id,$s->id,0,$this->digest(),[[0,1]]);
        }
        $stale=$this->createSource($owner,'Stale');$index->save($owner->id,$stale->id,0,str_repeat('b',64),[[1,0]]);
        $foreign=$this->createSource($other,'Foreign');$index->save($other->id,$foreign->id,0,$this->digest(),[[1,0]]);
        $this->fixture([[1,0]]);
        $this->postJson(route('ai.knowledge.index-search'),['query'=>'meaning'])->assertOk()
            ->assertJsonPath('examined',16)->assertJsonPath('stale',1)->assertJsonPath('sources.0.id',$first->id)
            ->assertJsonMissing(['id'=>$foreign->id])->assertJsonMissing(['id'=>$stale->id]);
        Http::assertSent(fn(Request $r)=>$r->url()===self::BASE.'/api/embed'&&$r->data()['input']===['meaning']);
        $this->postJson(route('ai.knowledge.index-build',$foreign->id),['revision'=>0])->assertNotFound();
        $this->deleteJson(route('ai.knowledge.index-remove',$foreign->id),['revision'=>0])->assertStatus(409);
        $this->assertDatabaseHas('ai_knowledge_indexes',['source_id'=>$foreign->id]);
        $this->deleteJson(route('ai.knowledge.destroy',$first->id),['revision'=>0])->assertOk();
        $this->assertDatabaseMissing('ai_knowledge_indexes',['source_id'=>$first->id]);
        $owner->delete();
        $this->assertDatabaseCount('ai_knowledge_indexes',1);
    }

    public function test_invalid_digest_and_vector_dont_replace_existing_index_and_busy_gate_is_shared(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$s=$this->createSource($owner);
        $index=app(AiKnowledgeIndex::class);$index->save($owner->id,$s->id,0,$this->digest(),[[1,0]]);
        $before=$index->state($owner->id);$url=route('ai.knowledge.index-build',$s->id);
        $lock=Cache::lock('samith-ai-v2:inference',60);$this->assertTrue($lock->get());
        try{$this->postJson($url,['revision'=>0])->assertStatus(429);Http::assertNothingSent();}finally{$lock->release();}
        $tag=fn($digest)=>['models'=>[['name'=>HostedOllama::EMBEDDING_MODEL,'size'=>100,'digest'=>$digest]]];
        Http::fake([
            self::BASE.'/api/tags'=>Http::sequence()->push($tag('bad'))->push($tag($this->digest()))->push($tag($this->digest())),
            self::BASE.'/api/show'=>fn()=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>fn()=>Http::response(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>[[0,0]]]),
        ]);
        $this->postJson($url,['revision'=>0])->assertStatus(422);
        Http::assertNotSent(fn(Request $r)=>str_ends_with($r->url(),'/api/embed'));
        $this->postJson($url,['revision'=>0])->assertStatus(503);
        $this->assertSame($before,$index->state($owner->id));
    }

    public function test_edit_during_index_build_does_not_restore_old_vectors(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$s=$this->createSource($owner);
        Http::fake([
            self::BASE.'/api/tags'=>fn()=>Http::response(['models'=>[['name'=>HostedOllama::EMBEDDING_MODEL,'size'=>100,'digest'=>$this->digest()]]]),
            self::BASE.'/api/show'=>fn()=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>function()use($s){
                app(AiKnowledgeStore::class)->update($s,0,'Changed','Edited');
                return Http::response(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>[[1,0]]]);
            },
        ]);
        $this->postJson(route('ai.knowledge.index-build',$s->id),['revision'=>0])->assertStatus(409);
        $this->assertDatabaseCount('ai_knowledge_indexes',0);
    }

    public function test_model_digest_changed_mid_batch_never_persists_index(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$source=$this->createSource($owner);
        $tag=fn($digest)=>['models'=>[['name'=>HostedOllama::EMBEDDING_MODEL,'size'=>100,'digest'=>$digest]]];
        Http::fake([
            self::BASE.'/api/tags'=>Http::sequence()->push($tag(str_repeat('a',64)))->push($tag(str_repeat('b',64))),
            self::BASE.'/api/show'=>fn()=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>fn()=>Http::response(['model'=>HostedOllama::EMBEDDING_MODEL,'embeddings'=>[[1,0]]]),
        ]);
        $this->postJson(route('ai.knowledge.index-build',$source->id),['revision'=>0])->assertStatus(503);
        Http::assertSentCount(4);
        $this->assertDatabaseCount('ai_knowledge_indexes',0);
    }

    public function test_chunking_and_rank_and_dimension_limits(): void
    {
        $body=str_repeat('😀',2500);$chunks=AiKnowledgeIndex::chunks(['title'=>'Title','body'=>$body]);
        $this->assertCount(4,$chunks);$this->assertSame('Title'."\n".str_repeat('😀',800),$chunks[0]);
        $this->assertSame([['index'=>1,'part'=>2,'parts'=>2],['index'=>0,'part'=>1,'parts'=>1]],
            AiKnowledgeIndex::rank([1,0],[['vectors'=>[[0,1]]],['vectors'=>[[-1,0],[1,0]]]]));
        $this->expectException(RuntimeException::class);
        AiKnowledgeIndex::validate([array_fill(0,1025,1)],1);
    }
}
