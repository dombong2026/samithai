<?php

namespace Tests\Feature;

use App\Exceptions\AllAiProvidersExhaustedException;
use App\Models\User;
use App\Services\FreeAiRouter;
use App\Support\AiLanguagePreference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

final class FreeAiRouterTest extends TestCase
{
    use RefreshDatabase;

    private const GOOGLE = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
    private const GROQ = 'https://api.groq.com/openai/v1/chat/completions';
    private const OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions';
    private const LOCAL = 'http://127.0.0.1:11434';
    private const MESSAGES = [['role' => 'user', 'content' => 'Hello']];

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.free_ai_router_enabled' => true,
            'services.free_ai_providers.google_ai_studio.key' => 'fixture-google',
            'services.free_ai_providers.google_ai_studio.free_verified' => true,
            'services.free_ai_providers.groq.key' => 'fixture-groq',
            'services.free_ai_providers.groq.free_verified' => true,
            'services.free_ai_providers.openrouter.key' => null,
            'services.free_ai_providers.cloudflare.key' => null,
            'services.free_ai_providers.private_server.enabled' => false,
            'services.free_ai_providers.private_server.model' => 'test:local',
            'ai_workspace.enabled' => true,
            'ai_workspace.models' => ['test:local'],
            'samith.require_verified_email' => false,
        ]);
        Http::preventStrayRequests();
    }

    private function answer(string $reply = 'A valid reply')
    {
        return Http::response(['choices' => [['message' => ['content' => $reply]]],
            'usage' => ['prompt_tokens' => 5, 'completion_tokens' => 4]]);
    }

    public function test_primary_provider_uses_bearer_and_returns_metadata(): void
    {
        Http::fake([self::GOOGLE => $this->answer()]);
        $result = app(FreeAiRouter::class)->chat(self::MESSAGES);
        $this->assertSame('google_ai_studio', $result['provider']);
        $this->assertSame('A valid reply', $result['reply']);
        $this->assertFalse($result['fallback_used']);
        $this->assertSame(9, $result['usage']['total_tokens']);
        Http::assertSent(fn (Request $r) => $r->url() === self::GOOGLE
            && $r->hasHeader('Authorization', 'Bearer fixture-google') && $r['stream'] === false);
        Http::assertSentCount(1);
    }

    public function test_rate_limit_falls_back_and_cooldown_skips_next_request(): void
    {
        Http::fake([self::GOOGLE => Http::response(['error' => 'quota exhausted'], 429, ['Retry-After' => '120']),
            self::GROQ => $this->answer()]);
        $router = app(FreeAiRouter::class);
        $result = $router->chat(self::MESSAGES);
        $this->assertSame('groq', $result['provider']);
        $this->assertTrue($result['fallback_used']);
        $this->assertTrue(Cache::has('ai_provider_cooldown:google_ai_studio'));
        $this->assertFalse($router->availability()[0]['available']);
        $this->assertSame('groq', $router->chat(self::MESSAGES)['provider']);
        Http::assertSentCount(3);
    }

    public function test_private_priority_checks_approved_local_model_without_remote_calls(): void
    {
        Http::fake([self::LOCAL.'/api/tags' => Http::response(['models' => [['name' => 'test:local', 'size' => 100]]]),
            self::LOCAL.'/api/show' => Http::response(['capabilities' => ['completion']]),
            self::LOCAL.'/api/chat' => Http::response(['message' => ['content' => 'Local reply']])]);
        $result = app(FreeAiRouter::class)->chat(self::MESSAGES, 'groq', true);
        $this->assertSame('private_server', $result['provider']);
        $this->assertFalse($result['fallback_used']);
        Http::assertSentCount(3);
    }

    public function test_preference_and_daily_quota_then_zero_price_openrouter(): void
    {
        config(['services.free_ai_providers.openrouter.key' => 'fixture-router',
            'services.free_ai_providers.openrouter.free_verified' => true]);
        Cache::put('ai_provider_cooldown:google_ai_studio', true, 120);
        Http::fake([self::GROQ => Http::response(['error' => 'daily quota'], 402), self::OPENROUTER => $this->answer()]);
        $result = app(FreeAiRouter::class)->chat(self::MESSAGES, 'groq');
        $this->assertSame('openrouter', $result['provider']);
        Http::assertSent(fn (Request $r) => $r->url() === self::OPENROUTER
            && $r['model'] === 'openrouter/free' && $r['provider']['max_price'] === ['prompt' => 0, 'completion' => 0, 'request' => 0]
            && $r->hasHeader('HTTP-Referer', 'https://samithai.com'));
        $this->travel(61)->seconds();
        $this->assertTrue(Cache::has('ai_provider_cooldown:groq'));
    }

    public function test_unverified_paid_or_arbitrary_endpoint_is_never_contacted(): void
    {
        config(['services.free_ai_providers.google_ai_studio.url' => 'https://example.test',
            'services.free_ai_providers.groq.free_verified' => false,
            'services.free_ai_providers.openrouter.key' => 'fixture-router',
            'services.free_ai_providers.openrouter.model' => 'paid/model',
            'services.free_ai_providers.openrouter.free_verified' => true]);
        Http::fake();
        try {
            app(FreeAiRouter::class)->chat(self::MESSAGES);
            $this->fail('Expected exhaustion');
        } catch (AllAiProvidersExhaustedException) {
            Http::assertNothingSent();
        }
    }

    public function test_connection_failure_and_empty_reply_are_skipped(): void
    {
        Http::fake([self::GOOGLE => Http::failedConnection(), self::GROQ => $this->answer(' ')]);
        try {
            app(FreeAiRouter::class)->chat(self::MESSAGES);
            $this->fail('Expected exhaustion');
        } catch (AllAiProvidersExhaustedException) {
            $this->assertTrue(Cache::has('ai_provider_cooldown:google_ai_studio'));
            $this->assertTrue(Cache::has('ai_provider_cooldown:groq'));
        }
    }

    public function test_web_requires_consent_and_fallback_preserves_conversation_revision(): void
    {
        $this->actingAs(User::factory()->create());
        $id = $this->postJson(route('ai.conversations.create'), ['title' => 'Translation'])->assertCreated()->json('conversation.id');
        $input = ['provider' => 'auto', 'prompt' => 'Translate into natural Khmer: Conversational communication',
            'revision' => 0, 'operation' => (string) Str::uuid()];
        Http::fake([self::GOOGLE => Http::response([], 503), self::GROQ => $this->answer('ការប្រាស្រ័យទាក់ទងតាមរយៈការសន្ទនា')]);
        $this->postJson(route('ai.conversations.turn', $id), $input)->assertUnprocessable();
        Http::assertNothingSent();
        $response = $this->postJson(route('ai.conversations.turn', $id), $input + ['allow_external' => true])->assertOk();
        $events = array_map(fn ($line) => json_decode($line, true, flags: JSON_THROW_ON_ERROR), explode("\n", trim($response->streamedContent())));
        $last = end($events);
        $this->assertSame('done', $last['type']);
        $this->assertSame('groq', $last['provider']);
        $this->assertSame($id, $last['conversation']['id']);
        $this->getJson(route('ai.conversations.show', $id))->assertJsonPath('conversation.revision', 1)
            ->assertJsonCount(2, 'conversation.messages');
        $this->getJson(route('ai.providers'))->assertOk()->assertJsonPath('providers.0.available', false)
            ->assertJsonMissingPath('providers.0.key')->assertJsonMissingPath('providers.0.url');
    }

    public function test_developer_api_requires_bearer_and_explicit_external_consent(): void
    {
        config(['developer_api.enabled' => true]);
        $user = User::factory()->create();
        DB::table('developer_accounts')->insert(['user_id' => $user->id, 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()]);
        $key = 'sai_'.bin2hex(random_bytes(32));
        DB::table('developer_api_tokens')->insert(['user_id' => $user->id, 'label' => 'Test', 'prefix' => substr($key, 0, 12),
            'token_hash' => hash('sha256', $key), 'expires_at' => now()->addDay(), 'created_at' => now(), 'updated_at' => now()]);
        Http::fake([self::GOOGLE => $this->answer()]);
        $this->getJson('/api/v1/providers')->assertUnauthorized();
        $this->withToken($key)->getJson('/api/v1/providers')->assertOk()->assertJsonMissingPath('providers.0.key');
        $payload = ['provider' => 'auto', 'messages' => self::MESSAGES];
        $this->postJson('/api/v1/chat', $payload)->assertUnprocessable();
        Http::assertNothingSent();
        $this->postJson('/api/v1/chat', $payload + ['allow_external' => true, 'tool' => 'assistant'])
            ->assertOk()->assertJsonPath('provider', 'google_ai_studio')->assertJsonPath('message.content', 'A valid reply');
    }

    public function test_natural_khmer_request_gets_guidance_and_rejects_mostly_english_prose(): void
    {
        $prompt = 'Translate into natural Khmer: Conversational communication';
        $context = AiLanguagePreference::context([['role' => 'user', 'content' => $prompt]], $prompt, 'en');
        $this->assertTrue(AiLanguagePreference::requiresReview($context));
        $this->assertTrue(AiLanguagePreference::failedReply($context, $prompt,
            'This response is mostly English prose about communication and is far too long to count as a natural translation. សួស្តី'));
        $this->assertFalse(AiLanguagePreference::failedReply($context, $prompt, 'ការប្រាស្រ័យទាក់ទងតាមរយៈការសន្ទនា'));
    }
    public function test_long_free_reply_is_preserved_in_full_with_explicit_limit_status(): void
    {
        $this->actingAs(User::factory()->create());
        $reply = str_repeat('Detailed sentence. ', 400).'Last response line.';
        Http::fake([self::GOOGLE => Http::response(['choices'=>[['message'=>['content'=>$reply], 'finish_reason'=>'length']]])]);
        $id = $this->postJson(route('ai.conversations.create'), ['title'=>'Long answer'])->assertCreated()->json('conversation.id');
        $input = ['provider'=>'auto','allow_external'=>true,'prompt'=>'Explain in detail','revision'=>0,'operation'=>(string) Str::uuid()];
        $response = $this->postJson(route('ai.conversations.turn', $id), $input)->assertOk();
        $events = array_map(fn ($line) => json_decode($line, true, flags: JSON_THROW_ON_ERROR), explode("\n", trim($response->streamedContent())));
        $last = end($events);
        $this->assertSame('done', $last['type']);
        $this->assertSame($reply, $last['conversation']['messages'][1]['content']);
        $this->assertTrue($last['conversation']['messages'][1]['truncated']);
        $this->getJson(route('ai.conversations.show', $id))->assertJsonPath('conversation.messages.1.content', $reply)
            ->assertJsonPath('conversation.messages.1.truncated', true);
        Http::assertSent(fn (Request $r) => $r->url() === self::GOOGLE && $r['max_tokens'] === 4096);
        Http::assertSentCount(1);
    }

    public function test_stateless_free_chat_reports_length_limit_without_losing_text(): void
    {
        $this->actingAs(User::factory()->create());
        $reply = str_repeat('Full text. ', 600).'Ending.';
        Http::fake([self::GOOGLE => Http::response(['choices'=>[['message'=>['content'=>$reply], 'finish_reason'=>'length']]])]);
        $this->postJson(route('ai.chat'), ['provider'=>'auto','allow_external'=>true,'messages'=>self::MESSAGES])
            ->assertOk()->assertJsonPath('message.content', $reply)->assertJsonPath('finish_reason', 'length')
            ->assertJsonPath('truncated', true);
    }

}
