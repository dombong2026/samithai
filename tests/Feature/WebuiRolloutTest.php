<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WebuiRolloutTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_home_is_the_workspace_and_never_the_marketplace_when_enabled(): void
    {
        Http::preventStrayRequests();
        config(['samith.legacy_marketplace_test_mode' => true, 'samith.webui_enabled' => false, 'ai_workspace.enabled' => false]);
        $this->get(route('home'))->assertOk()->assertDontSee('data-ai-entry', false);
        config(['samith.legacy_marketplace_test_mode' => false, 'samith.webui_enabled' => true]);

        $response = $this->withSession(['samith_locale' => 'en'])->get(route('home'));
        $response->assertOk()->assertSee('What would you like to work on?')
            ->assertSee('data-ai-entry', false)->assertSee('ai-entry.js')->assertSee('ai-v2.css')
            ->assertSee('AI generation is not enabled yet')->assertSee(route('login'))
            ->assertSee('id="ai-send" disabled', false)
            ->assertDontSee('Marketplace navigation')->assertDontSee('Search prompts')
            ->assertDontSee('Recently published prompts')->assertDontSee('webui-portal', false)
            ->assertDontSee(route('prompts.index'))->assertDontSee(route('cart.index'))
            ->assertDontSee('data-ai-workspace', false);
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));

        foreach (array_keys(config('samith.locales')) as $locale) {
            $this->get(route('locale.home', $locale))->assertOk()
                ->assertSee('data-ai-entry', false)
                ->assertDontSee('Marketplace navigation')->assertDontSee(route('prompts.index'));
        }
        $this->get(route('locale.home', 'km'))->assertOk()->assertSee('តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?');
        $this->get(route('login'))->assertOk()->assertSee('webui.css');
        $this->get(route('prompts.index'))->assertNotFound();
        $this->getJson(route('ai.models'))->assertUnauthorized();

        $this->actingAs(User::factory()->create())->get(route('home'))->assertOk()
            ->assertSee('data-ai-entry', false)->assertSee(route('account.settings'))
            ->assertDontSee(route('prompts.index'))->assertDontSee(route('dashboard'));
        $this->get(route('account'))->assertOk()->assertSee('webui.css');
        $this->get(route('ai.workspace'))->assertNotFound();
        $this->getJson(route('ai.models'))->assertNotFound();
        $this->getJson(route('ai.conversations.index'))->assertNotFound();
        $this->get(route('dashboard'))->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_signed_in_home_enters_the_real_ai_workspace_only_when_enabled(): void
    {
        Http::preventStrayRequests();
        config(['samith.legacy_marketplace_test_mode' => false, 'samith.webui_enabled' => true, 'ai_workspace.enabled' => true]);
        $this->get(route('home'))->assertOk()->assertSee('data-ai-entry', false)->assertDontSee('data-ai-workspace', false);
        $response = $this->actingAs(User::factory()->create())->get(route('home'));
        $response->assertOk()->assertSee('data-ai-workspace', false)
            ->assertSee('id="ai-form"', false)->assertDontSee(route('prompts.index'))
            ->assertDontSee(route('cart.index'));
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        Http::assertNothingSent();
    }

    public function test_authentication_returns_to_ai_home_and_preserves_intended_legacy_links(): void
    {
        config(['samith.legacy_marketplace_test_mode' => false, 'samith.webui_enabled' => true, 'ai_workspace.enabled' => false]);
        $user = User::factory()->create(['password' => Hash::make('TestOnlyPassword123')]);
        $credentials = ['email' => $user->email, 'password' => 'TestOnlyPassword123'];
        $this->post(route('login.submit'), $credentials)->assertRedirect(route('home'));
        $this->post(route('logout'))->assertRedirect(route('home'));
        $this->withSession(['url.intended' => route('account.library')])
            ->post(route('login.submit'), $credentials)->assertRedirect(route('account.library'));
    }

    public function test_role_navigation_and_historical_records_remain_available_when_ai_is_off(): void
    {
        config(['samith.legacy_marketplace_test_mode' => false, 'samith.webui_enabled' => true, 'ai_workspace.enabled' => false]);
        $creator = User::factory()->create(['role' => 'creator']);
        $this->actingAs($creator)->get(route('account.prompts'))->assertNotFound();
        $this->get(route('account.library'))->assertOk();
        $this->get(route('account.orders'))->assertOk();
        $this->get(route('account.settings'))->assertOk()->assertSee('webui.css');
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->get(route('home'))->assertOk()->assertSee(route('dashboard'))->assertDontSee(route('prompts.index'));
        $this->get(route('dashboard'))->assertOk()->assertSee('webui.css');
        $this->get(route('dashboard.users'))->assertOk()->assertSee('webui.css');
        $this->get(route('prompts.index'))->assertNotFound();
    }
}
