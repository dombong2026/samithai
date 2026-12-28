<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\AiKnowledgeStore;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

final class AiKnowledgeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['ai_workspace.enabled'=>true]);
        Http::preventStrayRequests();
    }

    public function test_private_routes_require_auth_enabled_workspace_and_verification_when_required(): void
    {
        $id = (string) Str::uuid();
        $requests = [
            ['GET', route('ai.knowledge.index'), []],
            ['POST', route('ai.knowledge.search'), ['query'=>'source']],
            ['POST', route('ai.knowledge.selection'), ['sources'=>[['id'=>$id,'revision'=>0]]]],
            ['POST', route('ai.knowledge.create'), ['title'=>'Source','body'=>'Text']],
            ['GET', route('ai.knowledge.show',$id), []],
            ['PATCH', route('ai.knowledge.update',$id), ['title'=>'Source','body'=>'Text','revision'=>0]],
            ['DELETE', route('ai.knowledge.destroy',$id), ['revision'=>0]],
        ];
        foreach ($requests as [$method,$url,$data]) {
            $this->json($method,$url,$data)->assertUnauthorized();
        }
        $this->actingAs(User::factory()->create());
        config(['ai_workspace.enabled'=>false]);
        foreach ($requests as [$method,$url,$data]) {
            $this->json($method,$url,$data)->assertNotFound();
        }
        config(['ai_workspace.enabled'=>true,'samith.require_verified_email'=>true]);
        $this->actingAs(User::factory()->unverified()->create());
        $this->getJson(route('ai.knowledge.index'))->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_encrypted_owner_scoped_crud_literal_search_and_revision_conflict(): void
    {
        $owner = User::factory()->create();
        $this->actingAs($owner);
        $source = $this->postJson(route('ai.knowledge.create'), ['title'=>'Review <img src=x>','body'=>"First line\r\nខ្មែរ 100%_MATCH"])
            ->assertCreated()->assertJsonPath('source.revision',0)->assertJsonPath('source.body',"First line\nខ្មែរ 100%_MATCH")->json('source');
        $id = $source['id'];
        $raw = DB::table('ai_knowledge_sources')->where('id',$id)->first();
        $this->assertStringNotContainsString('Review',$raw->title);
        $this->assertStringNotContainsString('100%_MATCH',$raw->body);
        $this->getJson(route('ai.knowledge.index'))->assertOk()->assertHeader('Cache-Control','no-store, private')
            ->assertJsonCount(1,'sources')->assertJsonPath('sources.0.id',$id)->assertJsonMissingPath('sources.0.body');
        foreach (['review','ខ្មែរ','100%_match'] as $query) {
            $this->postJson(route('ai.knowledge.search'), ['query'=>$query])->assertOk()
                ->assertJsonCount(1,'sources')->assertJsonPath('sources.0.id',$id)->assertJsonMissingPath('sources.0.body');
        }
        $this->postJson(route('ai.knowledge.search'), ['query'=>'100XXMATCH'])->assertExactJson(['sources'=>[]]);
        $this->actingAs(User::factory()->create());
        $this->getJson(route('ai.knowledge.index'))->assertExactJson(['sources'=>[]]);
        $this->postJson(route('ai.knowledge.search'), ['query'=>'ខ្មែរ'])->assertExactJson(['sources'=>[]]);
        $this->getJson(route('ai.knowledge.show',$id))->assertNotFound();
        $this->patchJson(route('ai.knowledge.update',$id),['title'=>'Stolen','body'=>'Text','revision'=>0])->assertNotFound();
        $this->deleteJson(route('ai.knowledge.destroy',$id),['revision'=>0])->assertNotFound();
        $this->actingAs($owner);
        $this->getJson(route('ai.knowledge.show',$id))->assertOk()->assertJsonPath('source.body',"First line\nខ្មែរ 100%_MATCH");
        $this->patchJson(route('ai.knowledge.update',$id),['title'=>'New title','body'=>'New exact text','revision'=>0])
            ->assertOk()->assertJsonPath('source.revision',1)->assertJsonPath('source.body','New exact text');
        $this->getJson(route('ai.knowledge.show',$id))->assertJsonPath('source.title','New title')->assertJsonPath('source.revision',1);
        $this->assertStringNotContainsString('New exact text',DB::table('ai_knowledge_sources')->where('id',$id)->value('body'));
        $this->patchJson(route('ai.knowledge.update',$id),['title'=>'Stale','body'=>'Stale','revision'=>0])->assertStatus(409);
        $this->deleteJson(route('ai.knowledge.destroy',$id),['revision'=>0])->assertStatus(409);
        $this->deleteJson(route('ai.knowledge.destroy',$id),['revision'=>1])->assertExactJson(['deleted'=>true]);
        $this->assertDatabaseMissing('ai_knowledge_sources',['id'=>$id]);
        Http::assertNothingSent();
    }

    public function test_strict_input_limits_and_no_model_calls(): void
    {
        $this->actingAs(User::factory()->create());
        foreach ([
            ['title'=>'','body'=>'ok'], ['title'=>str_repeat('ខ',101),'body'=>'ok'],
            ['title'=>"a\nb",'body'=>'ok'], ['title'=>'ok','body'=>str_repeat('ខ',2501)],
            ['title'=>'ok','body'=>str_repeat("a\n",81)], ['title'=>'ok','body'=>"a\x00b"],
            ['title'=>'ok','body'=>[]], ['title'=>'ok','body'=>'ok','user_id'=>2],
        ] as $data) {
            $this->postJson(route('ai.knowledge.create'),$data)->assertUnprocessable();
        }
        foreach ([[],['query'=>''],['query'=>[]],['query'=>'ok','user_id'=>1]] as $data) {
            $this->postJson(route('ai.knowledge.search'),$data)->assertUnprocessable();
        }
        $this->assertDatabaseCount('ai_knowledge_sources',0);
        Http::assertNothingSent();
    }

    public function test_selection_is_atomic_ordered_revision_checked_and_owner_scoped(): void
    {
        $owner = User::factory()->create();
        $outsider = User::factory()->create();
        $store = app(AiKnowledgeStore::class);
        $first = $store->create($owner->id, 'Original policy', "Policy line one\nPolicy line two");
        $second = $store->create($owner->id, 'ខ្មែរ', 'Second text');
        $private = $store->create($outsider->id, 'Other account', 'Do not disclose');
        $this->actingAs($owner);
        $pick = fn ($s) => ['id'=>$s->id,'revision'=>$s->revision];
        $url = route('ai.knowledge.selection');
        $this->postJson($url,['sources'=>[$pick($second),$pick($first)]])->assertOk()
            ->assertHeader('Cache-Control','no-store, private')->assertJsonCount(2,'sources')
            ->assertJsonPath('sources.0.id',$second->id)->assertJsonPath('sources.0.title','ខ្មែរ')
            ->assertJsonPath('sources.1.body',"Policy line one\nPolicy line two")
            ->assertJsonMissingPath('sources.1.user_id');
        $this->postJson($url,['sources'=>[$pick($first),$pick($private)]])->assertStatus(409)->assertExactJson(['code'=>'conflict']);
        $this->postJson($url,['sources'=>[$pick($first),['id'=>(string) Str::uuid(),'revision'=>0]]])->assertStatus(409)->assertExactJson(['code'=>'conflict']);
        $original = $pick($first);
        $updated = $store->update($first,0,'Revised','New text');
        $this->postJson($url,['sources'=>[$original,$pick($second)]])->assertStatus(409)->assertExactJson(['code'=>'conflict']);
        $this->postJson($url,['sources'=>[$pick($updated),$pick($second)]])->assertOk()->assertJsonPath('sources.0.body','New text');
        $store->delete($second,0);
        $this->postJson($url,['sources'=>[$pick($updated),$pick($second)]])->assertStatus(409)->assertExactJson(['code'=>'conflict']);
        Http::assertNothingSent();
    }

    public function test_selection_rejects_invalid_duplicates_and_unbounded_requests(): void
    {
        $this->actingAs(User::factory()->create());
        $pick = ['id'=>(string) Str::uuid(),'revision'=>0];
        $url = route('ai.knowledge.selection');
        foreach ([[],['sources'=>[]],['sources'=>[$pick,$pick]],['sources'=>array_fill(0,4,$pick)],
            ['sources'=>[['id'=>'invalid','revision'=>0]]],['sources'=>[['id'=>$pick['id'],'revision'=>'0']]],
            ['sources'=>[['id'=>$pick['id'],'revision'=>-1]]],['sources'=>[$pick+['body'=>'Injected']]],
            ['sources'=>[$pick],'user_id'=>123]] as $input) {
            $this->postJson($url,$input)->assertUnprocessable();
        }
        Http::assertNothingSent();
    }

    public function test_account_source_cap_and_user_deletion(): void
    {
        $owner=User::factory()->create();
        $other=User::factory()->create();
        $store=app(AiKnowledgeStore::class);
        for ($i=0;$i<AiKnowledgeStore::MAX_SOURCES;$i++) {
            $this->assertNotNull($store->create($owner->id,'Source '.$i,'Reviewed text'));
        }
        $this->actingAs($owner);
        $this->postJson(route('ai.knowledge.create'),['title'=>'Over limit','body'=>'Text'])->assertUnprocessable()->assertJsonPath('code','limit');
        $this->assertCount(50,$store->list($owner->id));
        $this->assertNotNull($store->create($other->id,'Independent source','Text'));
        $owner->delete();
        $this->assertDatabaseCount('ai_knowledge_sources',1);
        Http::assertNothingSent();
    }
}
