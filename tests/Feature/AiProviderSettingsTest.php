<?php

namespace Tests\Feature;

use App\Exceptions\AllAiProvidersExhaustedException;
use App\Models\User;
use App\Services\AiProviderSettings;
use App\Services\FreeAiRouter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

final class AiProviderSettingsTest extends TestCase
{
    use RefreshDatabase;

    private const OPENAI = 'https://api.openai.com/v1/chat/completions';
    private const GOOGLE = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
    private const KEY = 'fixture-openai-key';
    private const MESSAGES = [['role' => 'user', 'content' => 'Hello']];

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.free_ai_router_enabled' => true,
            'services.free_ai_providers.google_ai_studio.key' => 'fixture-free-google',
            'services.free_ai_providers.google_ai_studio.free_verified' => true,
            'services.free_ai_providers.groq.key' => null,
            'services.free_ai_providers.openrouter.key' => null,
            'services.free_ai_providers.cloudflare.key' => null,
            'services.free_ai_providers.private_server.enabled' => false,
            'samith.require_verified_email' => false,
        ]);
        Http::preventStrayRequests();
    }

    private function admin(): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'admin'])->save();
        return $user;
    }

    private function data(): array
    {
        return ['current_password' => 'password', 'enabled' => '1', 'verified' => '1',
            'model' => 'gpt-6.1-terra', 'api_key' => self::KEY];
    }

    private function configurePaid(int $limit = 1): AiProviderSettings
    {
        $settings = app(AiProviderSettings::class);
        $settings->saveProvider('openai_paid', $this->data());
        $settings->savePolicy(true, true, $limit, true);
        return $settings;
    }

    public function test_credentials_are_admin_only_encrypted_and_never_returned(): void
    {
        $this->get(route('dashboard.ai-providers'))->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create())->get(route('dashboard.ai-providers'))->assertForbidden();
        $this->put(route('dashboard.ai-providers.update', 'openai_paid'), $this->data())->assertForbidden();
        $this->actingAs($this->admin())->put(route('dashboard.ai-providers.update', 'openai_paid'), $this->data())->assertSessionHasNoErrors();
        $cipher = DB::table('ai_provider_settings')->where('slot', 'openai_paid')->value('credential');
        $this->assertNotSame(self::KEY, $cipher);
        $this->assertSame(self::KEY, Crypt::decryptString($cipher));
        $this->get(route('dashboard.ai-providers'))->assertOk()->assertDontSee(self::KEY)->assertDontSee($cipher);
        $this->assertStringNotContainsString(self::KEY, (string) DB::table('audit_events')->where('action', 'ai.provider.update')->value('details'));
        $this->assertFalse(app(AiProviderSettings::class)->paidEnabled());
    }

    public function test_password_billing_confirmation_and_separate_keys_required(): void
    {
        $this->actingAs($this->admin());
        $this->put(route('dashboard.ai-providers.update', 'openai_paid'), array_replace($this->data(), ['current_password'=>'wrong']))
            ->assertSessionHasErrors('current_password')->assertSessionMissing('_old_input.api_key');
        $this->put(route('dashboard.ai-providers.update', 'openai_paid'), array_replace($this->data(), ['model'=>'arbitrary']))
            ->assertSessionHasErrors('model')->assertSessionMissing('_old_input.api_key');
        $this->put(route('dashboard.ai-providers.policy'), ['current_password'=>'password','routing_enabled'=>'1','paid_enabled'=>'1','daily_paid_limit'=>1])
            ->assertSessionHasErrors('paid_enabled');
        $this->put(route('dashboard.ai-providers.update', 'google_ai_studio_paid'), array_replace($this->data(), ['model'=>'gemini-helium','api_key'=>'fixture-free-google']))
            ->assertSessionHasErrors('api_key');
        $this->assertFalse(app(AiProviderSettings::class)->paidEnabled());
    }

    public function test_free_only_exhaustion_never_spends_even_with_paid_enabled(): void
    {
        $settings = $this->configurePaid();
        Http::fake([self::GOOGLE => Http::response(['error'=>'quota'], 429)]);
        try {
            app(FreeAiRouter::class)->chat(self::MESSAGES, 'auto', allowPaid: true);
            $this->fail('Free-only routing must stop');
        } catch (AllAiProvidersExhaustedException) {
            Http::assertSentCount(1);
            Http::assertNotSent(fn (Request $request) => $request->url() === self::OPENAI);
            $this->assertSame(0, $settings->dashboard()['used_today']);
        }
    }

    public function test_mixed_falls_back_with_daily_cap_and_paid_kill_switch(): void
    {
        $settings = $this->configurePaid(1);
        Http::fake([self::GOOGLE => Http::response(['error'=>'quota'], 429),
            self::OPENAI => Http::response(['choices'=>[['message'=>['content'=>'Valid response']]]])]);
        $router = app(FreeAiRouter::class);
        $result = $router->chat(self::MESSAGES, 'auto_mixed', allowPaid: true);
        $this->assertSame('paid', $result['tier']);
        $this->assertSame('openai_paid', $result['provider']);
        $this->assertTrue($result['fallback_used']);
        Http::assertSent(fn (Request $r) => $r->url() === self::OPENAI && $r->hasHeader('Authorization','Bearer '.self::KEY)
            && $r['max_completion_tokens'] === 4096 && $r['store'] === false);
        $this->assertSame(1, $settings->dashboard()['used_today']);
        $this->assertFalse($settings->paidAvailable());
        $this->assertFalse($settings->reservePaid('openai_paid', self::KEY, 'gpt-6.1-terra'));
        $settings->savePolicy(true, false, 2, false);
        $this->assertFalse($settings->reservePaid('openai_paid', self::KEY, 'gpt-6.1-terra'));
        $this->assertSame(1, $settings->dashboard()['used_today']);
        $this->expectException(ValidationException::class);
        $router->shouldRoute(['provider'=>'openai_paid','allow_external'=>true,'allow_paid'=>true]);
    }

    public function test_paid_requires_explicit_consent_and_availability_never_contains_keys(): void
    {
        $this->configurePaid();
        $router = app(FreeAiRouter::class);
        $availability = $router->availability();
        $this->assertContains('paid', array_column($availability, 'tier'));
        $this->assertStringNotContainsString(self::KEY, json_encode($availability));
        $this->expectException(ValidationException::class);
        $router->shouldRoute(['provider'=>'auto_mixed','allow_external'=>true]);
    }
    public function test_billing_acknowledgement_is_saved_and_reloaded_without_enabling_paid(): void
    {
        $this->actingAs($this->admin());
        $settings = app(AiProviderSettings::class);
        $settings->saveProvider('openai_paid', $this->data());
        $keyBefore = DB::table('ai_provider_settings')->where('slot', 'openai_paid')->value('credential');
        $policy = ['current_password'=>'password','routing_enabled'=>'1','paid_enabled'=>'0','daily_paid_limit'=>0];
        $this->put(route('dashboard.ai-providers.policy'), $policy + ['billing_ack'=>'1'])->assertSessionHasNoErrors();
        $this->assertTrue($settings->dashboard()['billing_ack']);
        $this->assertFalse($settings->paidEnabled());
        $this->get(route('dashboard.ai-providers'))->assertOk()->assertSee('name="billing_ack" value="1" checked', false);
        $this->put(route('dashboard.ai-providers.policy'), $policy)->assertSessionHasNoErrors();
        $this->assertFalse($settings->dashboard()['billing_ack']);
        $this->get(route('dashboard.ai-providers'))->assertDontSee('name="billing_ack" value="1" checked', false);
        $this->assertSame($keyBefore, DB::table('ai_provider_settings')->where('slot', 'openai_paid')->value('credential'));
    }

    public function test_paid_reply_is_not_cut_off_and_length_stop_does_not_trigger_extra_paid_attempts(): void
    {
        $settings = $this->configurePaid(2);
        $reply = str_repeat('Detailed paid reply. ', 350).'Final words.';
        Http::fake([self::OPENAI => Http::response(['choices'=>[['message'=>['content'=>$reply], 'finish_reason'=>'length']]])]);
        $result = app(FreeAiRouter::class)->chat(self::MESSAGES, 'openai_paid', allowPaid: true);
        $this->assertSame($reply, $result['reply']);
        $this->assertTrue($result['truncated']);
        $this->assertSame(1, $settings->dashboard()['used_today']);
        Http::assertSentCount(1);
    }

}
