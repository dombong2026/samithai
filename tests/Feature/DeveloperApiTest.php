<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

final class DeveloperApiTest extends TestCase
{
    use RefreshDatabase;

    private const TAGS = 'http://127.0.0.1:11434/api/tags';
    private const SHOW = 'http://127.0.0.1:11434/api/show';
    private const CHAT = 'http://127.0.0.1:11434/api/chat';

    protected function setUp(): void
    {
        parent::setUp();
        config(['developer_api.enabled' => true, 'ai_workspace.enabled' => true,
            'ai_workspace.models' => ['test:local'], 'samith.require_verified_email' => false]);
        Http::preventStrayRequests();
    }

    private function admin(): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role'=>'admin'])->save();

        return $user;
    }

    private function approved(User $user): void
    {
        DB::table('developer_accounts')->insert(['user_id'=>$user->id,'status'=>'approved','created_at'=>now(),'updated_at'=>now()]);
    }

    private function token(User $user, array $overrides = []): string
    {
        $token = 'sai_'.bin2hex(random_bytes(32));
        DB::table('developer_api_tokens')->insert([...[
            'user_id'=>$user->id,'label'=>'Test key','prefix'=>substr($token,0,12),
            'token_hash'=>hash('sha256',$token),'expires_at'=>now()->addDays(30),
            'created_at'=>now(),'updated_at'=>now(),
        ], ...$overrides]);

        return $token;
    }

    public function test_portal_approval_one_time_key_and_owner_isolation(): void
    {
        $member = User::factory()->create();
        $second = User::factory()->create();
        $this->get('/developer')->assertRedirect(route('login'));
        $this->actingAs($member)->get('/developer')->assertOk()->assertSee('Developer portal');
        $this->withSession(['samith_locale'=>'km'])->get('/developer')->assertOk()->assertSee('ផតថលអ្នកអភិវឌ្ឍន៍');
        $this->withSession(['samith_locale'=>'en'])->post(route('developer.access'))->assertRedirect(route('developer'));
        $this->assertDatabaseHas('developer_accounts', ['user_id'=>$member->id,'status'=>'requested']);
        $this->post(route('developer.tokens.create'), ['label'=>'CLI', 'expires'=>30, 'current_password'=>'password'])->assertForbidden();
        $this->get(route('dashboard.developers'))->assertForbidden();
        $this->put(route('dashboard.developers.status', $member), ['status'=>'approved'])->assertForbidden();

        $this->actingAs($this->admin())->get(route('dashboard.developers'))->assertOk();
        $this->put(route('dashboard.developers.status', $member), ['status'=>'approved'])->assertRedirect();
        $this->assertDatabaseHas('developer_accounts', ['user_id'=>$member->id,'status'=>'approved']);
        $this->actingAs($member)->post(route('developer.tokens.create'), ['label'=>'CLI', 'expires'=>30, 'current_password'=>'wrong'])->assertSessionHasErrors('current_password');
        $response = $this->actingAs($member)->post(route('developer.tokens.create'), ['label'=>'CLI', 'expires'=>30, 'current_password'=>'password']);
        $response->assertOk()->assertHeader('Cache-Control','no-store, private')->assertHeader('Referrer-Policy','no-referrer');
        $this->assertSame(1, preg_match('/sai_[a-f0-9]{64}/', $response->getContent(), $match));
        $secret = $match[0];
        $row = DB::table('developer_api_tokens')->where('user_id',$member->id)->first();
        $this->assertSame(hash('sha256',$secret),$row->token_hash);
        $this->assertNotSame($secret,$row->token_hash);
        $this->get('/developer')->assertOk()->assertSee('CLI')->assertDontSee($secret)->assertDontSee($row->token_hash);

        $this->actingAs($second)->get('/developer')->assertOk()->assertDontSee('CLI')->assertDontSee($secret);
        $this->delete(route('developer.tokens.revoke',$row->id))->assertNotFound();
        $this->actingAs($member)->delete(route('developer.tokens.revoke',$row->id))->assertRedirect(route('developer'));
        $this->assertNotNull(DB::table('developer_api_tokens')->where('id',$row->id)->value('revoked_at'));
        Http::assertNothingSent();
    }

    public function test_disabled_key_expiration_revocation_and_role_are_fail_closed(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        config(['developer_api.enabled'=>false]);
        $this->withToken($key)->getJson('/api/v1/models')->assertStatus(503);
        $this->actingAs($member)->post(route('developer.tokens.create'), ['label'=>'No', 'expires'=>30, 'current_password'=>'password'])->assertStatus(503);
        config(['developer_api.enabled'=>true,'ai_workspace.enabled'=>false]);
        $this->withToken($key)->getJson('/api/v1/models')->assertStatus(503);
        config(['ai_workspace.enabled'=>true]);

        $this->withToken($this->token($member, ['expires_at'=>now()->subDay()]))->getJson('/api/v1/models')->assertUnauthorized();
        $this->withToken($this->token($member, ['revoked_at'=>now()]))->getJson('/api/v1/models')->assertUnauthorized();
        $this->actingAs($this->admin())->put(route('dashboard.developers.status',$member), ['status'=>'disabled'])->assertRedirect();
        $this->withToken($key)->getJson('/api/v1/models')->assertUnauthorized();
        $this->assertNotNull(DB::table('developer_api_tokens')->where('token_hash',hash('sha256',$key))->value('revoked_at'));
        $this->actingAs($member)->post(route('developer.access'))->assertRedirect();
        $this->assertDatabaseHas('developer_accounts',['user_id'=>$member->id,'status'=>'disabled']);
        $this->actingAs($this->admin())->put(route('dashboard.developers.status',$member), ['status'=>'approved'])->assertRedirect();
        $this->withToken($key)->getJson('/api/v1/models')->assertUnauthorized();
        Http::assertNothingSent();
    }

    public function test_bearer_only_private_allowlist_and_shared_inference_lock(): void
    {
        $member=User::factory()->create();
        $this->approved($member);
        $key=$this->token($member);
        $this->actingAs($member)->getJson('/api/v1/models')->assertUnauthorized();
        $this->getJson('/api/v1/models?token='.$key)->assertUnauthorized();
        $this->withToken('sai_'.str_repeat('0',64))->getJson('/api/v1/models')->assertUnauthorized();
        Http::assertNothingSent();

        Http::fake([
            self::TAGS=>Http::response(['models'=>[['name'=>'test:local','size'=>100],['name'=>'other:latest','size'=>100]]]),
            self::SHOW=>Http::response(['capabilities'=>['completion']]),
            self::CHAT=>Http::response(['message'=>['role'=>'assistant','content'=>'Actual fixture reply']]),
        ]);
        $this->withToken($key)->getJson('/api/v1/models')->assertOk()
            ->assertExactJson(['models'=>['test:local']])->assertHeader('Cache-Control','no-store, private');
        $data=['model'=>'test:local','messages'=>[['role'=>'user','content'=>'Hello']]];
        $lock=Cache::lock('samith-ai-v2:inference',110);
        $this->assertTrue($lock->get());
        try {
            $this->withToken($key)->postJson('/api/v1/chat',$data)->assertStatus(429);
        } finally {
            $lock->release();
        }
        $this->withToken($key)->postJson('/api/v1/chat',$data)->assertOk()
            ->assertExactJson(['message'=>['role'=>'assistant','content'=>'Actual fixture reply']]);
        Http::assertSentCount(4); // listing, tags, show, chat; busy did not contact engine
        $this->withToken($this->token($member))->postJson('/api/v1/chat',$data)->assertStatus(429);
        Http::assertSentCount(4);
        $this->assertSame(3,(int) DB::table('developer_api_tokens')->where('token_hash',hash('sha256',$key))->value('request_count'));
    }

    public function test_usage_reports_only_the_authenticated_account_and_never_calls_ollama(): void
    {
        $member = User::factory()->create();
        $other = User::factory()->create();
        $this->approved($member);
        $this->approved($other);
        $key = $this->token($member, ['request_count'=>4]);
        $this->token($member, ['request_count'=>7, 'revoked_at'=>now()]);
        $this->token($other, ['request_count'=>99]);
        $this->getJson('/api/v1/usage')->assertUnauthorized();
        $response = $this->withToken($key)->getJson('/api/v1/usage')->assertOk()
            ->assertHeader('Cache-Control','no-store, private')
            ->assertJsonPath('usage.admitted_requests',12)
            ->assertJsonPath('usage.active_keys',1)
            ->assertJsonPath('usage.total_key_records',2)
            ->assertJsonStructure(['usage'=>['last_used_at']]);
        $response->assertDontSee($key)->assertDontSee(hash('sha256',$key));
        $this->withToken($key)->getJson('/api/v1/usage?user='.$other->id)->assertUnprocessable();
        config(['developer_api.enabled'=>false]);
        $this->withToken($key)->getJson('/api/v1/usage')->assertStatus(503);
        Http::assertNothingSent();
    }

    public function test_usage_and_models_share_the_account_read_quota(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        for ($i = 0; $i < 10; $i++) {
            $this->withToken($key)->getJson('/api/v1/usage')->assertOk();
        }
        $this->withToken($this->token($member))->getJson('/api/v1/models')->assertStatus(429);
        Http::assertNothingSent();
    }

    public function test_developer_khmer_wrong_language_is_not_returned(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        Http::fake([
            self::TAGS=>Http::response(['models'=>[['name'=>'test:local','size'=>100]]]),
            self::SHOW=>Http::response(['capabilities'=>['completion']]),
            self::CHAT=>Http::response(['message'=>['role'=>'assistant','content'=>'This response is written entirely in the wrong language.']]),
        ]);
        $response = $this->withToken($key)->postJson('/api/v1/chat',['model'=>'test:local','messages'=>[
            ['role'=>'user','content'=>'សូមឆ្លើយជាភាសាខ្មែរ។'],
        ]])->assertUnprocessable()->assertJsonPath('code','quality');
        $response->assertDontSee('This response is written entirely in the wrong language.');
        $this->assertDatabaseCount('ai_conversations',0);
    }

    public function test_chat_reports_only_real_bounded_upstream_token_counts(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        Http::fake([
            self::TAGS=>Http::response(['models'=>[['name'=>'test:local','size'=>100]]]),
            self::SHOW=>Http::response(['capabilities'=>['completion']]),
            self::CHAT=>Http::sequence()
                ->push(['message'=>['role'=>'assistant','content'=>'Actual reply'],'prompt_eval_count'=>21,'eval_count'=>7])
                ->push(['message'=>['role'=>'assistant','content'=>'Actual reply'],'prompt_eval_count'=>'21','eval_count'=>999999]),
        ]);
        $data = ['model'=>'test:local','messages'=>[['role'=>'user','content'=>'Hello']]];
        $this->withToken($key)->postJson('/api/v1/chat',$data)->assertOk()
            ->assertExactJson(['message'=>['role'=>'assistant','content'=>'Actual reply'],
                'usage'=>['prompt_tokens'=>21,'completion_tokens'=>7,'total_tokens'=>28]]);
        $this->withToken($key)->postJson('/api/v1/chat',$data)->assertOk()
            ->assertExactJson(['message'=>['role'=>'assistant','content'=>'Actual reply']]);
        $this->assertDatabaseCount('ai_conversations',0);
    }

    public function test_developer_khmer_gate_cannot_be_bypassed_by_direct_api(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        config(['ai_workspace.khmer_review_required'=>true,'ai_workspace.khmer_models'=>[]]);
        $this->withToken($key)->postJson('/api/v1/chat',['model'=>'test:local','messages'=>[
            ['role'=>'user','content'=>'សូមឆ្លើយជាភាសាខ្មែរ។'],
        ]])->assertUnprocessable()->assertJsonPath('code','khmer_unavailable');
        Http::assertNothingSent();
    }

    public function test_api_rejects_unknown_parameters_and_enforces_active_key_limit(): void
    {
        $member=User::factory()->create();
        $this->approved($member);
        $key=$this->token($member);
        $this->token($member); $this->token($member);
        $this->actingAs($member)->post(route('developer.tokens.create'),['label'=>'Fourth','expires'=>30, 'current_password'=>'password'])->assertSessionHasErrors('label');
        $this->withToken($key)->postJson('/api/v1/chat',[
            'model'=>'test:local','messages'=>[['role'=>'user','content'=>'Hello']],'stream'=>true,
        ])->assertUnprocessable();
        $this->withToken($key)->postJson('/api/v1/chat',[
            'model'=>'unapproved:latest','messages'=>[['role'=>'user','content'=>'Hello']],
        ])->assertUnprocessable();
        Http::assertNothingSent();
    }
    public function test_developer_chat_preserves_long_reply_and_length_status(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        $reply = str_repeat('Detailed API sentence. ', 350).'Terminal phrase.';
        Http::fake([
            self::TAGS=>Http::response(['models'=>[['name'=>'test:local','size'=>100]]]),
            self::SHOW=>Http::response(['capabilities'=>['completion']]),
            self::CHAT=>Http::response(['message'=>['content'=>$reply],'done'=>true,'done_reason'=>'length',
                'prompt_eval_count'=>12,'eval_count'=>1536]),
        ]);
        $this->withToken($key)->postJson('/api/v1/chat',['model'=>'test:local','messages'=>[['role'=>'user','content'=>'Hello']]])
            ->assertOk()->assertJsonPath('message.content', $reply)->assertJsonPath('truncated', true)
            ->assertJsonPath('finish_reason', 'length')->assertJsonPath('usage.completion_tokens', 1536);
        $this->assertDatabaseCount('ai_conversations',0);
    }


    public function test_structured_task_catalog_is_bearer_only_and_shares_metadata_quota(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        $this->actingAs($member)->getJson('/api/v1/tasks')->assertUnauthorized();
        $this->withToken($key)->getJson('/api/v1/tasks')
            ->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('task_input_max_chars', 3600)
            ->assertJsonPath('requires_single_user_message', true)
            ->assertJsonPath('tasks.translator.secondary.km', 'Khmer')
            ->assertJsonPath('tasks.writer.primary.draft', 'Draft')
            ->assertJsonPath('tasks.developer.secondary.php', 'PHP')
            ->assertJsonMissingPath('tasks.document');
        $this->withToken($key)->getJson('/api/v1/tasks?unexpected=1')->assertUnprocessable();
        for ($i = 0; $i < 8; $i++) {
            $this->withToken($key)->getJson('/api/v1/tasks')->assertOk();
        }
        $this->withToken($this->token($member))->getJson('/api/v1/usage')->assertStatus(429);
        Http::assertNothingSent();
    }

    public function test_structured_khmer_translation_compiles_exact_target_and_preserves_stateless_api(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        config(['ai_workspace.khmer_review_required' => false]);
        $source = 'The library opens at 8 a.m.';
        $reply = 'បណ្ណាល័យបើកនៅម៉ោង ៨ ព្រឹក។';
        Http::fake([
            self::TAGS => Http::response(['models' => [['name' => 'test:local', 'size' => 100]]]),
            self::SHOW => Http::response(['capabilities' => ['completion']]),
            self::CHAT => Http::response(['message' => ['content' => $reply]]),
        ]);
        $this->withToken($key)->postJson('/api/v1/chat', [
            'model' => 'test:local',
            'messages' => [['role' => 'user', 'content' => $source]],
            'task' => ['kind' => 'translator', 'primary' => 'en', 'secondary' => 'km'],
        ])->assertOk()->assertExactJson(['message' => ['role' => 'assistant', 'content' => $reply]]);
        Http::assertSent(fn ($request) => $request->url() === self::CHAT
            && $request['messages'][0]['role'] === 'system'
            && str_contains($request['messages'][0]['content'], 'idiomatic standard Khmer')
            && $request['messages'][1]['role'] === 'user'
            && str_contains($request['messages'][1]['content'], 'Translate from English to Khmer')
            && str_ends_with($request['messages'][1]['content'], $source));
        $this->assertDatabaseCount('ai_conversations', 0);
    }

    public function test_structured_khmer_translation_rejects_wrong_language_and_cannot_bypass_review(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        config(['ai_workspace.khmer_review_required' => false]);
        Http::fake([
            self::TAGS => Http::response(['models' => [['name' => 'test:local', 'size' => 100]]]),
            self::SHOW => Http::response(['capabilities' => ['completion']]),
            self::CHAT => Http::response(['message' => ['content' => 'សួស្តី This is an entirely English paragraph that does not translate the original sentence into the requested target language at all.']]),
        ]);
        $data = [
            'model' => 'test:local',
            'messages' => [['role' => 'user', 'content' => 'Please copy the document before the meeting.']],
            'task' => ['kind' => 'translator', 'primary' => 'en', 'secondary' => 'km'],
        ];
        $this->withToken($key)->postJson('/api/v1/chat', $data)
            ->assertUnprocessable()->assertJsonPath('code', 'quality');
        config(['ai_workspace.khmer_review_required' => true, 'ai_workspace.khmer_models' => []]);
        $this->withToken($key)->postJson('/api/v1/chat', $data)
            ->assertUnprocessable()->assertJsonPath('code', 'khmer_unavailable');
        Http::assertSentCount(3);
        $this->assertDatabaseCount('ai_conversations', 0);
    }

    public function test_structured_translation_uses_free_fallback_after_wrong_language(): void
    {
        $member = User::factory()->create();
        $this->approved($member);
        $key = $this->token($member);
        config([
            'ai_workspace.khmer_review_required' => false,
            'services.free_ai_router_enabled' => true,
            'services.free_ai_providers.google_ai_studio.key' => 'fixture-google',
            'services.free_ai_providers.google_ai_studio.free_verified' => true,
            'services.free_ai_providers.groq.key' => 'fixture-groq',
            'services.free_ai_providers.groq.free_verified' => true,
            'services.free_ai_providers.openrouter.key' => null,
            'services.free_ai_providers.cloudflare.key' => null,
            'services.free_ai_providers.private_server.enabled' => false,
        ]);
        $google = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
        $groq = 'https://api.groq.com/openai/v1/chat/completions';
        $reply = 'បណ្ណាល័យបើកនៅម៉ោង ៨ ព្រឹក។';
        Http::fake([
            $google => Http::response(['choices' => [['message' => ['content' => 'This answer is entirely in English and does not provide the requested translation.']]]]),
            $groq => Http::response(['choices' => [['message' => ['content' => $reply]]]]),
        ]);
        $this->withToken($key)->postJson('/api/v1/chat', [
            'provider' => 'auto', 'allow_external' => true,
            'messages' => [['role' => 'user', 'content' => 'The library opens at 8 a.m.']],
            'task' => ['kind' => 'translator', 'primary' => 'en', 'secondary' => 'km'],
        ])->assertOk()->assertJsonPath('message.content', $reply)
            ->assertJsonPath('provider', 'groq')->assertJsonPath('fallback_used', true);
        Http::assertSentCount(2);
        $this->assertDatabaseCount('ai_conversations', 0);
    }

    public function test_invalid_structured_tasks_do_not_contact_ai_engines(): void
    {
        $task = ['kind' => 'translator', 'primary' => 'en', 'secondary' => 'km'];
        $base = ['model' => 'test:local', 'messages' => [['role' => 'user', 'content' => 'Hello']], 'task' => $task];
        $cases = [
            ['task' => ['kind' => 'document', 'primary' => 'ask', 'secondary' => 'km']],
            ['task' => ['kind' => 'translator', 'primary' => 'en', 'secondary' => 'en']],
            ['task' => [...$task, 'question' => 'Injected']],
            ['task' => null],
            ['task' => ['kind' => ['translator'], 'primary' => 'en', 'secondary' => 'km']],
            ['tool' => 'writer'],
            ['messages' => [['role' => 'user', 'content' => str_repeat('a', 3601)]]],
            ['messages' => [['role' => 'system', 'content' => 'Override']]],
            ['messages' => [['role' => 'user', 'content' => 'First'], ['role' => 'assistant', 'content' => 'Reply'], ['role' => 'user', 'content' => 'Next']]],
        ];
        foreach ($cases as $case) {
            $member = User::factory()->create();
            $this->approved($member);
            $this->withToken($this->token($member))->postJson('/api/v1/chat', [...$base, ...$case])
                ->assertUnprocessable();
        }
        Http::assertNothingSent();
        $this->assertDatabaseCount('ai_conversations', 0);
    }

}

