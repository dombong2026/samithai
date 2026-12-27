<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Prompt;
use App\Models\SiteSetting;
use App\Models\User;
use App\Support\LegacyMarketplace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class LegacyMarketplaceRetirementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['samith.legacy_marketplace_test_mode'=>false, 'samith.webui_enabled'=>false, 'ai_workspace.enabled'=>false]);
        Http::preventStrayRequests();
    }

    public function test_home_and_public_routes_are_ai_first_even_with_old_settings(): void
    {
        SiteSetting::create(['key'=>'frontend_page.enabled.catalog','value'=>'1']);
        SiteSetting::create(['key'=>'site_description','value'=>'LEGACY MARKETPLACE DESCRIPTION']);
        SiteSetting::create(['key'=>'frontend_copy.login','value'=>json_encode(['subtitle'=>'LEGACY PURCHASE COPY'])]);
        $this->assertFalse(LegacyMarketplace::enabled());
        foreach (array_keys(config('samith.locales')) as $locale) {
            $this->get('/'.$locale)->assertOk()->assertSee('data-ai-entry', false)
                ->assertDontSee('LEGACY MARKETPLACE DESCRIPTION')
                ->assertDontSee('href="'.route('prompts.index').'"',false)
                ->assertDontSee('href="'.route('cart.index').'"',false);
            $this->get('/'.$locale.'/prompts')->assertNotFound();
        }
        $this->get('/')->assertOk()->assertSee('ai-v2.css')->assertSee('data-ai-entry', false)->assertDontSee('webui-portal', false);
        $this->get('/prompts')->assertNotFound();
        $this->get('/login')->assertOk()->assertDontSee('LEGACY PURCHASE COPY');
        $this->get('/register')->assertOk();
        $this->get('/support-center')->assertOk();
        Http::assertNothingSent();
    }

    public function test_retired_actions_and_navigation_are_blocked_for_all_roles(): void
    {
        foreach (['customer','creator','admin'] as $role) {
            $this->actingAs(User::factory()->create(['role'=>$role]));
            $this->get('/account')->assertOk()->assertSee('My workspace')
                ->assertDontSee('href="'.route('account.saved').'"', false)
                ->assertDontSee('href="'.route('account.prompts').'"', false);
            foreach (['/cart','/account/saved','/account/prompts','/account/creator/insights','/account/prompt-quality','/dashboard/prompts','/dashboard/categories','/dashboard/prompt-quality','/dashboard/footer'] as $path) {
                $this->get($path)->assertNotFound();
            }
            $this->post('/checkout')->assertNotFound();
            $this->post('/account/creator')->assertNotFound();
            $this->post('/account/prompts')->assertNotFound();
            $this->post('/dashboard/categories')->assertNotFound();
            $this->get('/workspace/tasks')->assertOk();
            $this->get('/account/settings')->assertOk();
            $this->get('/account/ai')->assertNotFound();
        }
        $this->get('/dashboard')->assertOk()->assertSee('Samith AI administration')->assertDontSee('Marketplace dashboard');
        $this->get('/dashboard/appearance')->assertOk()->assertDontSee('Shopping cart')->assertDontSee('Creator prompt manager');
        $this->put('/dashboard/appearance/frontend-pages/catalog/visibility',['enabled'=>true])->assertStatus(422);
        Http::assertNothingSent();
    }

    public function test_existing_licensed_snapshot_stays_private_after_retirement(): void
    {
        $creator = User::factory()->create(['role'=>'creator']);
        $customer = User::factory()->create();
        $category = Category::create(['name'=>'Writing','slug'=>'writing','is_active'=>true]);
        $prompt = Prompt::create(['user_id'=>$creator->id,'category_id'=>$category->id,'title'=>'Example',
            'slug'=>'example','summary'=>'Example summary','content'=>'ORIGINAL_PRIVATE_CONTENT',
            'price'=>0,'status'=>'published','license_type'=>'regular','published_at'=>now()]);
        // Create a genuine legacy fixture using the existing checkout boundary, then retire it.
        config(['samith.legacy_marketplace_test_mode'=>true]);
        $this->actingAs($customer)->post(route('cart.add',$prompt))->assertRedirect();
        $this->post(route('checkout'))->assertRedirect(route('account.library'));
        config(['samith.legacy_marketplace_test_mode'=>false]);
        $prompt->update(['content'=>'CHANGED_PRIVATE_CONTENT','status'=>'draft']);
        $this->get(route('account.settings'))->assertOk()->assertSee('Past purchases');
        $this->get(route('account.library'))->assertOk()->assertSee('Example')->assertDontSee('Browse marketplace');
        $this->get(route('account.library.show',$prompt))->assertOk()->assertSee('ORIGINAL_PRIVATE_CONTENT')->assertDontSee('CHANGED_PRIVATE_CONTENT');
        $this->get(route('account.orders'))->assertOk();
        $this->get(route('prompts.show',$prompt))->assertNotFound();
        $this->get(route('categories.show',$category))->assertNotFound();
        $this->assertDatabaseHas('prompt_entitlements',['user_id'=>$customer->id,'prompt_id'=>$prompt->id,'content_snapshot'=>'ORIGINAL_PRIVATE_CONTENT']);
        $this->actingAs(User::factory()->create())->get(route('account.library.show',$prompt))->assertForbidden();
    }

    public function test_compatibility_flag_cannot_reactivate_marketplace_in_production(): void
    {
        config(['samith.legacy_marketplace_test_mode'=>true]);
        $this->app->instance('env','production');
        $this->assertFalse(LegacyMarketplace::enabled());
    }
}
