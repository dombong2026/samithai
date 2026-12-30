<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\SiteContent;
use App\Services\AppearanceSettings;
use App\Services\SiteIntegrations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class AppearanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_appearance_access_independent_audiences_footer_and_reset(): void
    {
        $admin=User::factory()->create(['role'=>'admin']);
        $member=User::factory()->create();
        $route='/dashboard/appearance/';
        $this->get($route.'menu')->assertRedirect(route('login'));
        $this->put($route.'main_guest',[])->assertRedirect(route('login'));
        $this->actingAs($member)->get($route.'menu')->assertForbidden();
        $this->put($route.'main_guest',[])->assertForbidden();
        $this->actingAs($admin)->get($route.'menu')->assertOk()->assertSee('Main Menu — Guest users');
        $this->get($route.'footer')->assertOk()->assertSee('Copyright text');
        foreach (['main_guest'=>'Guest main link','main_member'=>'Member main link','vertical_guest'=>'Guest vertical link','vertical_member'=>'Member vertical link'] as $slot=>$label) {
            $this->put($route.$slot,['items'=>[['label'=>$label,'url'=>'/posts','label_km'=>'តំណខ្មែរ']]])->assertRedirect(route('dashboard.appearance.menu'));
        }
        $this->put($route.'footer',['copyright'=>'Custom copyright','copyright_km'=>'រក្សាសិទ្ធិ','items'=>[['label'=>'Footer link','url'=>'/contact']],'social'=>['github'=>'https://github.com/example','facebook'=>null]])->assertRedirect(route('dashboard.appearance.footer'));
        $this->get('/posts')->assertOk()->assertSee('Member main link')->assertDontSee('Guest main link')->assertSee('Custom copyright')->assertSee('Footer link')->assertSee('https://github.com/example');
        $this->get('/en')->assertOk()->assertSee('Member vertical link')->assertSee('Member main link')->assertDontSee('Guest vertical link')->assertSee('id="ai-profile-menu"',false);
        auth()->logout();
        $this->get('/posts')->assertOk()->assertSee('Guest main link')->assertDontSee('Member main link')->assertSee('Custom copyright');
        $this->get('/en')->assertOk()->assertSee('data-ai-showcase',false)->assertSee('Guest vertical link')
            ->assertSee('Guest main link')->assertDontSee('Member vertical link')->assertDontSee('Member main link')
            ->assertDontSee('id="ai-profile-menu"',false)->assertSee('Custom copyright')
            ->assertSee('Footer link')->assertSee('https://github.com/example');
        $this->get('/km')->assertOk()->assertSee('តំណខ្មែរ');
        $this->actingAs($admin)->put($route.'footer',['reset'=>1])->assertRedirect(route('dashboard.appearance.footer'));
        $this->get('/en');
        $this->get('/posts')->assertSee('Copyright 2026 | All Rights Reserved.')->assertDontSee('Custom copyright');
        $this->assertDatabaseHas('site_integration_settings',['slot'=>'appearance_main_guest']);
        $this->assertSame('Member main link',app(AppearanceSettings::class)->editable('main_member')[0]['label']);
    }

    public function test_appearance_rejects_unsafe_urls_and_does_not_modify_other_settings(): void
    {
        $admin=User::factory()->create(['role'=>'admin']);
        $this->actingAs($admin);
        app(SiteIntegrations::class)->save('auth_policy',['registration'=>false],null);
        foreach (['javascript:alert(1)','//example.org','/%2fexample.org','https://user@example.org','http://example.org','/\\example.org','data:text/html,x'] as $url) {
            $this->put('/dashboard/appearance/main_guest',['items'=>[['label'=>'Unsafe','url'=>$url]]])->assertSessionHasErrors('items.0.url');
        }
        $this->put('/dashboard/appearance/footer',['copyright'=>'Test','social'=>['github'=>'javascript:alert(1)']])->assertSessionHasErrors('social.github');
        $this->assertDatabaseMissing('site_integration_settings',['slot'=>'appearance_main_guest']);
        $this->assertFalse(app(SiteIntegrations::class)->read('auth_policy')['registration']);
        $this->put('/dashboard/appearance/main_guest',['items'=>[]])->assertRedirect();
        $this->assertSame([],app(AppearanceSettings::class)->links('main_guest'));
        $this->put('/dashboard/appearance/main_guest',['reset'=>1])->assertRedirect();
        $this->assertNotEmpty(app(AppearanceSettings::class)->links('main_guest'));
    }
}
