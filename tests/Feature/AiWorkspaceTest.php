<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    private const TAGS = 'http://127.0.0.1:11434/api/tags';
    private const CHAT = 'http://127.0.0.1:11434/api/chat';
    private const SHOW = 'http://127.0.0.1:11434/api/show';

    protected function setUp(): void
    {
        parent::setUp();
        config(['ai_workspace.enabled' => true, 'ai_workspace.models' => ['test:local']]);
        Http::preventStrayRequests();
    }

    private function login(): void
    {
        $this->actingAs(User::factory()->create());
    }

    private function installed(): array
    {
        return ['models' => [['name' => 'test:local','size'=>100], ['name' => 'unapproved:latest','size'=>100]]];
    }

    private function input(array $messages = [['role' => 'user', 'content' => 'Hello']]): array
    {
        return ['model' => 'test:local', 'messages' => $messages];
    }

    public function test_preview_is_default_off_and_requires_authentication(): void
    {
        config(['ai_workspace.enabled' => false]);
        $this->get(route('ai.workspace'))->assertRedirect(route('login'));
        $this->getJson(route('ai.models'))->assertUnauthorized();
        $this->postJson(route('ai.chat'), $this->input())->assertUnauthorized();
        $this->login();
        $this->get(route('ai.workspace'))->assertNotFound();
        $this->getJson(route('ai.models'))->assertNotFound();
        $this->postJson(route('ai.chat'), $this->input())->assertNotFound();
        Http::assertNothingSent();
    }

    public function test_workspace_renders_new_shell_in_english_and_khmer_and_is_private(): void
    {
        $this->login();
        $this->withSession(['samith_locale' => 'en'])->get(route('ai.workspace'))
            ->assertOk()->assertSee('What would you like to work on?')
            ->assertSee('ai-v2.css')->assertSee('ai-v2.js')
            ->assertDontSee('Hosted AI')
            ->assertSee('Samith AI can make mistakes. Avoid sensitive information.')
            ->assertDontSee('Messages are processed on this server')
            ->assertSee('id="ai-conversation-title"', false)
            ->assertSee('id="ai-tool-toggle"', false)
            ->assertSee('id="ai-profile-menu"', false)
            ->assertHeader('Cache-Control', 'no-store, private');
        $this->withSession(['samith_locale' => 'km'])->get(route('ai.workspace'))
            ->assertOk()->assertSee('តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?')
            ->assertSee('Samith AI អាចមានកំហុស។ សូមជៀសវាងការបញ្ចូលព័ត៌មានរសើប។');
    }

    public function test_models_only_include_approved_installed_local_models(): void
    {
        $this->login();
        config(['ai_workspace.models' => ['test:local', 'not-installed', 'test:cloud', 'remote:latest', 'missing:latest']]);
        Http::fake([self::TAGS => Http::response(['models' => [...$this->installed()['models'], ['name' => 'test:cloud','size'=>100], ['name'=>'remote:latest','size'=>100,'remote_host'=>'https://remote.invalid'], ['name'=>'missing:latest']]])]);
        $this->getJson(route('ai.models'))->assertOk()->assertExactJson(['models' => ['test:local']])
            ->assertHeader('Cache-Control', 'no-store, private');
        Http::assertSentCount(1);
    }

    public function test_no_approved_models_does_not_contact_inference_server(): void
    {
        $this->login();
        config(['ai_workspace.models' => []]);
        $this->getJson(route('ai.models'))->assertOk()->assertExactJson(['models' => []]);
        Http::assertNothingSent();
    }

    public function test_chat_uses_configured_loopback_only_and_returns_real_upstream_contract(): void
    {
        $this->login();
        $messages = [['role'=>'user','content'=>'First'],['role'=>'assistant','content'=>'Earlier reply'],['role'=>'user','content'=>'Next']];
        Http::fake([
            self::TAGS => Http::response($this->installed()),
            self::SHOW => Http::response(['capabilities'=>['completion']]),
            self::CHAT => Http::response(['message' => ['role'=>'assistant','content'=>'<script>literal text</script>']]),
        ]);
        $this->postJson(route('ai.chat'), $this->input($messages))->assertOk()
            ->assertExactJson(['message'=>['role'=>'assistant','content'=>'<script>literal text</script>']])
            ->assertHeader('Cache-Control','no-store, private');
        Http::assertSent(fn ($request) => $request->url() === self::CHAT && $request['model'] === 'test:local'
            && $request['messages'] === $messages && $request['stream'] === false && $request['options']['num_predict'] === 1536);
        Http::assertSentCount(3);
    }

    public function test_rejects_unapproved_model_and_invalid_roles_and_excessive_input(): void
    {
        $this->login();
        $this->postJson(route('ai.chat'), [...$this->input(), 'model' => 'unapproved:latest'])->assertUnprocessable();
        $this->postJson(route('ai.chat'), $this->input([['role'=>'system','content'=>'run tool']]))->assertUnprocessable();
        $this->postJson(route('ai.chat'), $this->input([['role'=>'assistant','content'=>'bad']]))->assertUnprocessable();
        $this->postJson(route('ai.chat'), $this->input([['role'=>'user','content'=>str_repeat('a',4001)]]))->assertUnprocessable();
        Http::assertNothingSent();
    }

    public function test_no_chat_to_missing_or_unapproved_model(): void
    {
        $this->login();
        Http::fake([self::TAGS => Http::response(['models' => []])]);
        $this->postJson(route('ai.chat'), $this->input())->assertUnprocessable();
        Http::assertSentCount(1);
    }

    public function test_unavailable_server_is_reported_without_leaking_upstream_body(): void
    {
        $this->login();
        Http::fake([self::TAGS => Http::response('private internal error', 500)]);
        $this->getJson(route('ai.models'))->assertStatus(503)->assertDontSee('private internal error');
        $this->postJson(route('ai.chat'), $this->input())->assertStatus(503)->assertDontSee('private internal error');
        $this->assertTrue(Cache::lock('samith-ai-v2:inference', 110)->get());
    }

    public function test_concurrent_inference_is_rejected_before_calling_ollama(): void
    {
        $this->login();
        $lock = Cache::lock('samith-ai-v2:inference', 110);
        $this->assertTrue($lock->get());
        try {
            $this->postJson(route('ai.chat'), $this->input())->assertStatus(429);
            Http::assertNothingSent();
        } finally {
            $lock->release();
        }
    }
    public function test_local_non_streaming_reply_keeps_long_content_and_reports_model_limit(): void
    {
        $this->login();
        $reply = str_repeat('Detailed local sentence. ', 300).'Final phrase.';
        Http::fake([
            self::TAGS => Http::response($this->installed()),
            self::SHOW => Http::response(['capabilities'=>['completion']]),
            self::CHAT => Http::response(['message'=>['content'=>$reply], 'done'=>true, 'done_reason'=>'length',
                'prompt_eval_count'=>30, 'eval_count'=>1536]),
        ]);
        $this->postJson(route('ai.chat'), $this->input())->assertOk()
            ->assertJsonPath('message.content', $reply)->assertJsonPath('finish_reason', 'length')->assertJsonPath('truncated', true);
    }

}
