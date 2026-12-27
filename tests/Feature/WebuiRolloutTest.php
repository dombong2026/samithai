<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WebuiRolloutTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_presentation_can_be_rolled_out_without_enabling_ai(): void
    {
        Http::preventStrayRequests();
        config(['samith.webui_enabled' => false, 'ai_workspace.enabled' => false]);
        $this->get(route('home'))->assertOk()->assertDontSee('webui-portal', false);
        config(['samith.webui_enabled' => true]);
        $this->withSession(['samith_locale' => 'en'])->get(route('home'))
            ->assertOk()->assertSee('A space for your next idea.')
            ->assertSee('AI generation is not enabled yet')->assertSee('webui.css')
            ->assertSee(route('login'))->assertSee(route('prompts.index'))
            ->assertDontSee('href="'.route('ai.workspace').'"', false);
        $this->get(route('login'))->assertOk()->assertSee('webui.css');
        $this->get(route('prompts.index'))->assertOk()->assertSee('webui.css');
        $this->get(route('locale.home', 'km'))->assertOk()->assertSee('កន្លែងសម្រាប់គំនិតថ្មីៗរបស់អ្នក។');
        $this->getJson(route('ai.models'))->assertUnauthorized();
        $this->actingAs(User::factory()->create())->get(route('account'))->assertOk()->assertSee('webui.css');
        $this->get(route('ai.workspace'))->assertNotFound();
        $this->getJson(route('ai.models'))->assertNotFound();
        $this->get(route('dashboard'))->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_role_navigation_and_marketplace_remain_available_when_ai_is_off(): void
    {
        config(['samith.webui_enabled' => true, 'ai_workspace.enabled' => false]);
        $creator = User::factory()->create(['role' => 'creator']);
        $this->actingAs($creator)->get(route('account.prompts'))->assertOk()->assertSee('webui.css');
        $this->get(route('account.settings'))->assertOk()->assertSee('webui.css');
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->get(route('dashboard'))->assertOk()->assertSee('webui.css');
        $this->get(route('dashboard.users'))->assertOk()->assertSee('webui.css');
        $this->get(route('prompts.index'))->assertOk()->assertSee('webui.css');
    }
}
