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
