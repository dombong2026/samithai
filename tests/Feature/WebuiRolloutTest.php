<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class WebuiRolloutTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_is_the_only_public_root_and_does_not_contact_ollama_when_off(): void
    {
        config(['ai_workspace.enabled'=>false]);
        Http::preventStrayRequests();
        foreach (array_keys(config('samith.locales')) as $locale) {
            $this->get(route('locale.home',$locale))->assertOk()
                ->assertSee('data-ai-entry',false)->assertSee('ai-v2.css')->assertSee('id="ai-send" disabled',false);
        }
        $this->get('/en')->assertSee('What would you like to work on?');
        $this->get('/km')->assertSee('តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?');
        $this->get('/')->assertOk()->assertSee('data-ai-entry',false);
        $this->get('/login')->assertOk()->assertSee('ai-panel.css');
        $this->get('/privacy')->assertOk();
        $this->get('/support-center')->assertOk();
        $this->getJson(route('ai.models'))->assertUnauthorized();
        $this->actingAs(User::factory()->create())->get('/')->assertOk()->assertSee('data-ai-entry',false);
        $this->getJson(route('ai.models'))->assertNotFound();
        $this->getJson(route('ai.conversations.index'))->assertNotFound();
        Http::assertNothingSent();
    }

    public function test_removed_routes_and_schema_are_absent_in_a_new_install(): void
    {
        foreach (['/prompts','/km/prompts','/cart','/checkout','/account/prompts','/dashboard/prompts','/installer'] as $path) {
            $this->get($path)->assertNotFound();
        }
        foreach (['prompts.index','cart.index','checkout','account.prompts','dashboard.prompts'] as $name) {
            $this->assertFalse(Route::has($name));
        }
        foreach (['prompts','cart_items','categories','orders','prompt_entitlements'] as $table) {
            $this->assertFalse(Schema::hasTable($table));
        }
    }

    public function test_existing_account_role_access_and_signin(): void
    {
        config(['ai_workspace.enabled'=>false]);
        $user=User::factory()->create(['password'=>Hash::make('TestOnlyPassword123')]);
        $credentials=['email'=>$user->email,'password'=>'TestOnlyPassword123'];
        $this->post(route('login.submit'),$credentials)->assertRedirect(route('home'));
        $this->get('/account/settings')->assertOk()->assertSee('ai-panel.css');
        $this->get('/dashboard')->assertForbidden();
        $this->post(route('logout'))->assertRedirect(route('home'));
        $this->withSession(['url.intended'=>route('account.settings')])->post(route('login.submit'),$credentials)->assertRedirect(route('account.settings'));
        $this->post(route('logout'));
        $admin=User::factory()->create(['role'=>'admin']);
        $this->actingAs($admin)->get('/dashboard')->assertOk();
        $this->put(route('dashboard.users.role',$admin),['role'=>'customer'])->assertSessionHasErrors('role');
        $this->assertSame('admin',$admin->fresh()->role);
    }

    public function test_enabled_signed_in_home_uses_the_existing_private_ai_runtime(): void
    {
        config(['ai_workspace.enabled'=>true]);
        Http::preventStrayRequests();
        $this->get('/')->assertOk()->assertSee('data-ai-entry',false);
        $this->actingAs(User::factory()->create())->get('/')->assertOk()->assertSee('data-ai-workspace',false)->assertSee('id="ai-form"',false);
        Http::assertNothingSent();
    }

    public function test_support_records_are_private_and_user_content_is_escaped(): void
    {
        $owner=User::factory()->create();
        $this->actingAs($owner)->post(route('support.store'),['subject'=>'<script>test</script>','body'=>'Test support message'])->assertRedirect();
        $ticket=\App\Models\SupportTicket::firstOrFail();
        $this->get(route('support.show',$ticket))->assertOk()->assertDontSee('<script>test</script>',false);
        $this->actingAs(User::factory()->create())->get(route('support.show',$ticket))->assertForbidden();
        $this->actingAs(User::factory()->create(['role'=>'admin']))->get(route('support.show',$ticket))->assertOk();
    }
}
