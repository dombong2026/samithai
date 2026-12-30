<?php

namespace Tests\Feature;

use App\Models\{SiteContent,User};
use App\Services\PlatformSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class ConsoleRefinementTest extends TestCase
{
    use RefreshDatabase;

    public function test_recent_confirmation_reuses_authorization_but_expired_and_wrong_passwords_are_rejected(): void
    {
        $admin=User::factory()->create(['role'=>'admin','password'=>'ExamplePassword123']);
        $this->actingAs($admin);
        $this->put(route('dashboard.settings.auth.save'),['setting'=>'registration','registration'=>0])->assertSessionHasErrors('current_password');
        $this->postJson(route('account.confirm.settings'),['current_password'=>'wrong'])->assertUnprocessable();
        $this->postJson(route('account.confirm.settings'),['current_password'=>'ExamplePassword123'])->assertOk()->assertJsonStructure(['until']);
        $this->put(route('dashboard.settings.auth.save'),['setting'=>'registration','registration'=>0])->assertSessionHasNoErrors();
        $this->assertFalse(PlatformSettings::auth('registration'));
        $this->assertTrue(PlatformSettings::auth('public_login'));
        $this->put(route('dashboard.settings.security.save'),['setting'=>'password_min','password_min'=>16])->assertSessionHasNoErrors();
        $this->assertSame(16,PlatformSettings::passwordMin());
        $this->assertSame(0,PlatformSettings::read('security_policy',PlatformSettings::SECURITY)['idle_minutes']);
        $this->put(route('dashboard.settings.auth.save'),['setting'=>'registration','registration'=>1,'current_password'=>'wrong'])->assertSessionHasErrors('current_password');
        $this->withSession(['settings_authorization'=>['user'=>$admin->id,'at'=>now()->subMinutes(16)->timestamp]])
            ->put(route('dashboard.settings.auth.save'),['setting'=>'registration','registration'=>1])->assertSessionHasErrors('current_password');
        $this->assertFalse(PlatformSettings::auth('registration'));
    }

    public function test_overview_counts_are_current_and_admin_only(): void
    {
        $admin=User::factory()->create(['role'=>'admin']);
        $member=User::factory()->create(['role'=>'customer']);
        $this->getJson(route('dashboard.overview.data'))->assertUnauthorized();
        $this->actingAs($member)->getJson(route('dashboard.overview.data'))->assertForbidden();
        $this->actingAs($admin)->get(route('dashboard'))->assertOk()->assertSee('data-overview',false);
        $this->getJson(route('dashboard.overview.data'))->assertOk()->assertJsonPath('metrics.total_users',2)
            ->assertJsonPath('roles.administrators',1)->assertJsonPath('roles.members',1)
            ->assertJsonStructure(['metrics','roles','content','days','updated']);
        User::factory()->create(['role'=>'customer']);
        $this->getJson(route('dashboard.overview.data'))->assertJsonPath('metrics.total_users',3)->assertJsonPath('roles.members',2);
    }

    public function test_preview_strips_raw_html_and_unsafe_links(): void
    {
        $this->actingAs(User::factory()->create(['role'=>'customer']))->postJson(route('dashboard.content.preview'),['body'=>'**Hello**'])->assertForbidden();
        $this->actingAs(User::factory()->create(['role'=>'admin']));
        $response=$this->postJson(route('dashboard.content.preview'),['body'=>"## Heading\n\n**Hello**\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))"])->assertOk();
        $html=$response->json('html');
        $this->assertStringContainsString('<h2>Heading</h2>',$html);
        $this->assertStringContainsString('<strong>Hello</strong>',$html);
        $this->assertStringNotContainsString('<script',$html);
        $this->assertStringNotContainsString('href="javascript:',$html);
    }

    public function test_expanded_policy_drafts_preserve_edited_and_published_items(): void
    {
        $legacy=require config_path('policy_templates_legacy.php');
        $current=require config_path('policy_templates.php');
        $this->assertCount(17,$current);
        foreach($current as $template) {
            $this->assertGreaterThan(1000,strlen($template['body']));
            $this->assertStringContainsString('[VERIFY:',$template['body']);
        }
        $make=fn($slug,$extra=[])=>SiteContent::create(array_replace(['kind'=>'policies','locale'=>'en','slug'=>$slug,'status'=>'draft','revision'=>1,...$legacy[$slug]],$extra));
        $untouched=$make('privacy-policy');
        $edited=$make('terms-of-service',['body'=>'Customized editorial body']);
        $public=$make('cookie-notice',['status'=>'published','published_at'=>now()]);
        $this->actingAs(User::factory()->create(['role'=>'admin']))->post(route('dashboard.content.templates'))->assertRedirect();
        $this->assertSame($current['privacy-policy']['body'],$untouched->refresh()->body);
        $this->assertSame(2,$untouched->revision);
        $this->assertSame('Customized editorial body',$edited->refresh()->body);
        $this->assertSame($legacy['cookie-notice']['body'],$public->refresh()->body);
        $this->assertSame('published',$public->status);
        $this->assertDatabaseCount('site_contents',17);
    }
}
