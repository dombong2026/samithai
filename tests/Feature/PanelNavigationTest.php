<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class PanelNavigationTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_portals_separate_profile_security_and_developer_tools(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);
        $this->get(route('account'))->assertOk()
            ->assertSee('data-panel-context="account"', false)
            ->assertSee('id="account-profile"', false)
            ->assertSee('id="account-security"', false)
            ->assertDontSee(route('dashboard.developers'));
        $this->get(route('developer'))->assertOk()
            ->assertSee('data-panel-context="developer"', false)
            ->assertSee('id="developer-access"', false)
            ->assertSee('id="developer-keys"', false)
            ->assertSee('id="developer-create-key"', false)
            ->assertSee('id="developer-quickstart"', false);
        $this->get(route('dashboard'))->assertForbidden();
    }

    public function test_admin_sections_keep_role_management_and_support_separate(): void
    {
        $admin = User::factory()->create();
        $admin->forceFill(['role'=>'admin'])->save();
        $this->actingAs($admin);
        $this->get(route('dashboard'))->assertOk()
            ->assertSee('data-panel-context="admin"', false)
            ->assertSee('People & roles')
            ->assertSee(route('dashboard.developers'))
            ->assertSee(route('dashboard.support'));
        $this->get(route('dashboard.developers'))->assertOk()
            ->assertSee('data-panel-context="admin"', false);
        $this->get(route('dashboard.support'))->assertOk()
            ->assertSee('data-panel-context="admin"', false);
    }
}
