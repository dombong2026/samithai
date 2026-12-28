<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\AiKnowledgeStore;
use App\Support\AiSemanticRank;
use App\Support\HostedOllama;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

final class AiSemanticSearchTest extends TestCase
{
    use RefreshDatabase;

    private const BASE = 'http://127.0.0.1:11434';
    private const MODEL = HostedOllama::EMBEDDING_MODEL;

    protected function setUp(): void
    {
        parent::setUp();
        config(['ai_workspace.enabled'=>true,'ai_workspace.semantic_enabled'=>true]);
        Http::preventStrayRequests();
    }

    private function saved(int $user, string $title='Source', string $body='Reviewed text')
    {
        return app(AiKnowledgeStore::class)->create($user,$title,$body);
    }

    private function fixture($embeddings = [[1,0],[1,0]], array $tag = [], array $show = ['capabilities'=>['embedding']]): void
    {
        Http::fake([
            self::BASE.'/api/tags'=>Http::response(['models'=>[$tag+['name'=>self::MODEL,'size'=>100]]]),
            self::BASE.'/api/show'=>Http::response($show),
            self::BASE.'/api/embed'=>Http::response(['model'=>self::MODEL,'embeddings'=>$embeddings]),
        ]);
    }

    public function test_auth_disabled_validation_and_empty_library_never_contact_engine(): void
    {
        $url=route('ai.knowledge.semantic');$this->postJson($url,['query'=>'meaning'])->assertUnauthorized();
        $user=User::factory()->create();$this->actingAs($user);
        config(['ai_workspace.semantic_enabled'=>false]);
        $this->postJson($url,['query'=>'meaning'])->assertNotFound();
        config(['ai_workspace.semantic_enabled'=>true,'ai_workspace.enabled'=>false]);
        $this->postJson($url,['query'=>'meaning'])->assertNotFound();
        config(['ai_workspace.enabled'=>true]);
        $this->postJson($url,['query'=>'meaning'])->assertExactJson(['sources'=>[],'examined'=>0]);
        Http::assertNothingSent();
    }

    public function test_rejects_bad_query_and_extra_fields(): void
    {
        $this->actingAs(User::factory()->create());
        $url=route('ai.knowledge.semantic');
        $this->postJson($url,['query'=>str_repeat('ក',101)])->assertUnprocessable();
        $this->postJson($url,['query'=>'meaning','model'=>'remote'])->assertUnprocessable();
        $this->postJson($url,['query'=>['invalid']])->assertUnprocessable();
        Http::assertNothingSent();
    }

    public function test_ranks_only_recent_owned_sources_and_returns_no_vectors_or_bodies(): void
    {
        $owner=User::factory()->create();$other=User::factory()->create();$this->actingAs($owner);
        $this->saved($other->id,'Foreign','Sensitive foreign record');
        $store=app(AiKnowledgeStore::class);
        // Deliberate timestamps guarantee deterministic recency.
        $old=$this->saved($owner->id,'Old','Not examined');
        $old->forceFill(['updated_at'=>now()->subDays(2)])->save();
        for($i=0;$i<12;$i++) {
            $s=$this->saved($owner->id,'Source '.$i,'Reviewed text '.$i);
            $s->forceFill(['updated_at'=>now()->subMinutes(12-$i)])->save();
        }
        $snapshot=$store->semanticCandidates($owner->id);
        $inputs=AiSemanticRank::inputs('unmatched concept',$snapshot);
        $vectors=[[1,0]];
        foreach($snapshot as $i=>$s){$vectors[]=$i===10?[2,0]:[0,1];}
        $this->fixture($vectors);
        $this->postJson(route('ai.knowledge.semantic'),['query'=>'unmatched concept'])->assertOk()
            ->assertHeader('Cache-Control','no-store, private')->assertJsonCount(12,'sources')
            ->assertJsonPath('examined',12)->assertJsonPath('sources.0.id',$snapshot[10]['id'])
            ->assertJsonMissingPath('sources.0.body')->assertJsonMissingPath('embeddings')
            ->assertJsonMissing(['id'=>$old->id]);
        Http::assertSentCount(3);
        Http::assertSent(fn(Request $r)=>$r->url()===self::BASE.'/api/embed' &&
            $r->data()===['model'=>self::MODEL,'input'=>$inputs,'truncate'=>false,'keep_alive'=>'0s']);
        $this->assertStringNotContainsString('Foreign',json_encode($inputs));
    }

    public function test_missing_remote_wrong_capability_and_busy_fail_closed(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$this->saved($owner->id);
        $url=route('ai.knowledge.semantic');
        $lock=Cache::lock('samith-ai-v2:inference',60);$this->assertTrue($lock->get());
        try{$this->postJson($url,['query'=>'meaning'])->assertStatus(429)->assertExactJson(['code'=>'busy']);Http::assertNothingSent();}
        finally{$lock->release();}
        $this->fixture([[1,0],[0,1]],['remote_host'=>'other']);
        $this->postJson($url,['query'=>'meaning'])->assertUnprocessable()->assertExactJson(['code'=>'model']);
        Http::assertNotSent(fn(Request $r)=>str_ends_with($r->url(),'/api/embed'));
        Http::assertNotSent(fn(Request $r)=>str_ends_with($r->url(),'/api/pull'));
    }

    public function test_wrong_capability_never_sends_source_text(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$this->saved($owner->id);
        $this->fixture([[1,0],[0,1]],[],['capabilities'=>['completion']]);
        $this->postJson(route('ai.knowledge.semantic'),['query'=>'meaning'])->assertUnprocessable()->assertExactJson(['code'=>'model']);
        Http::assertNotSent(fn(Request $r)=>str_ends_with($r->url(),'/api/embed'));
    }

    public function test_invalid_vector_response_releases_lock_and_never_returns_partial_results(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$this->saved($owner->id);
        $this->fixture([[1,0],[0,0]]);
        $this->postJson(route('ai.knowledge.semantic'),['query'=>'meaning'])->assertStatus(503)->assertExactJson(['code'=>'unavailable']);
        $lock=Cache::lock('samith-ai-v2:inference',60);$this->assertTrue($lock->get());$lock->release();
    }

    public function test_source_changed_during_embedding_returns_conflict(): void
    {
        $owner=User::factory()->create();$this->actingAs($owner);$source=$this->saved($owner->id);
        Http::fake([
            self::BASE.'/api/tags'=>Http::response(['models'=>[['name'=>self::MODEL,'size'=>100]]]),
            self::BASE.'/api/show'=>Http::response(['capabilities'=>['embedding']]),
            self::BASE.'/api/embed'=>function() use($source){
                app(AiKnowledgeStore::class)->update($source,0,'Edited','Changed');
                return Http::response(['model'=>self::MODEL,'embeddings'=>[[1,0],[1,0]]]);
            },
        ]);
        $this->postJson(route('ai.knowledge.semantic'),['query'=>'meaning'])->assertStatus(409)->assertExactJson(['code'=>'conflict']);
    }

    public function test_cosine_rank_and_shape_validation(): void
    {
        $this->assertSame([1,0,2],AiSemanticRank::order([[1,0],[0,1],[4,0],[-1,0]],3));
        $this->assertSame([0,1],AiSemanticRank::order([[1,0],[4,0],[1,0]],2));
        foreach([[[1,0]],[[1,0],[0,0]],[[1,0],[1]],[[1,0],['1',0]],[[INF,0],[1,0]],[[1,0],[1000001,0]]] as $bad) {
            try{AiSemanticRank::order($bad,1);$this->fail('Invalid vector accepted');}
            catch(RuntimeException $e){$this->assertSame('Invalid embeddings',$e->getMessage());}
        }
    }
}
