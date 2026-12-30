<?php

namespace Tests\Feature;

use App\Models\SiteContent;
use App\Models\User;
use App\Services\SiteIntegrations;
use App\Services\PlatformSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

final class PublicPlatformTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['role'=>'admin','password'=>'test-password-for-settings']);
    }

    protected function setUp(): void
    {
        parent::setUp();
        config(['samith.require_verified_email'=>false,'app.url'=>'https://samithai.com']);
        Http::preventStrayRequests();
    }

    private function content(string $kind,string $slug,array $extra=[]): SiteContent
    {
        return SiteContent::create(array_replace(['kind'=>$kind,'locale'=>'en','slug'=>$slug,'title'=>$slug,'body'=>'## Article content','status'=>'published','published_at'=>now(),'revision'=>1],$extra));
    }

    public function test_public_roots_policy_ids_and_unpublished_items(): void
    {
        $policy=$this->content('policies','privacy-notice',['category'=>'privacy']);
        $this->content('pages','about-us');
        $post=$this->content('posts','news-post',['post_category'=>'Updates','author_name'=>'Editorial']);
        $this->content('posts','draft-news',['status'=>'draft']);
        for ($i=1;$i<=12;$i++) $this->content('posts','related-'.$i,['post_category'=>'Updates']);
        $this->get('/policies')->assertOk()->assertSee('privacy-notice');
        $this->get('/policies/'.$policy->id)->assertRedirect(route('policy.show',[$policy->id,$policy->slug]));
        $this->get('/policies/'.$policy->id.'/wrong')->assertRedirect(route('policy.show',[$policy->id,$policy->slug]));
        $this->get('/policies/'.$policy->id.'/'.$policy->slug)->assertOk();
        $this->get('/about-us')->assertOk()->assertSee('Article content');
        $this->get('/news-post')->assertOk()->assertSee('Editorial')->assertSee('Related posts')->assertDontSee('draft-news')->assertHeaderContains('Cache-Control','no-store')
            ->assertViewHas('related',fn($rows)=>$rows->count()===10);
        $this->get('/draft-news')->assertNotFound();
        $this->get('/login')->assertOk();
        $this->get('/en/posts/news-post')->assertOk();
        $this->post('/posts/'.$post->id.'/feedback',['helpful'=>1])->assertRedirect(route('login'));
        $member=User::factory()->create();
        $this->actingAs($member)->post('/posts/'.$post->id.'/feedback',['helpful'=>1,'note'=>'Private note'])->assertRedirect();
        $this->post('/posts/'.$post->id.'/feedback',['helpful'=>0,'note'=>'Updated'])->assertRedirect();
        $this->assertDatabaseCount('site_post_feedback',1);
        $this->assertDatabaseHas('site_post_feedback',['user_id'=>$member->id,'helpful'=>false,'note'=>'Updated']);
        $this->actingAs(User::factory()->create())->get('/news-post')->assertDontSee('Updated');
    }

    public function test_frontend_uses_individual_published_page_titles_without_pages_navigation(): void
    {
        $this->content('pages','fixture-about',['title'=>'About project']);
        $this->content('pages','fixture-about',['locale'=>'km','title'=>'Khmer About fixture']);
        $this->content('pages','fixture-testing',['title'=>'Testing project']);
        $this->content('pages','contact',['title'=>'Contact fixture']);
        $this->content('pages','fixture-draft',['title'=>'Draft page fixture','status'=>'draft']);
        $this->content('pages','fixture-future',['title'=>'Future page fixture','published_at'=>now()->addDay()]);
        $this->content('posts','fixture-post',['title'=>'Post fixture']);
        foreach (['/pages','/fixture-about','/fixture-post','/posts','/contact','/policies'] as $path) {
            $response = $this->get($path)->assertOk()
                ->assertDontSee('>Pages</a>',false)->assertDontSee('<h1>Pages</h1>',false)
                ->assertDontSee('Pages — Samith AI')->assertDontSee('Draft page fixture')->assertDontSee('Future page fixture')
                ->assertSee('>About project</a>',false)->assertSee('>Testing project</a>',false)
                ->assertSee('href="'.route('site.flat','fixture-about').'"',false);
            preg_match('~<nav class="site-footer-links"[^>]*>(.*?)</nav>~s',$response->getContent(),$footer);
            $this->assertArrayHasKey(1,$footer);
            $this->assertStringNotContainsString('Post fixture',$footer[1]);
            $this->assertSame(1,substr_count($footer[1],'href="'.route('contact.show').'"'));
        }
        $this->get('/km/pages/fixture-about')->assertOk()->assertSee('>Khmer About fixture</a>',false)
            ->assertSee('>Testing project</a>',false)->assertDontSee('>About project</a>',false);
        $this->get('/en/pages/fixture-about')->assertOk()->assertSee('<h1>About project</h1>',false);
        $this->get('/en/pages')->assertOk();
        $this->get('/dashboard/pages')->assertRedirect(route('login'));
    }

    public function test_policy_templates_are_idempotent_and_unfinished_drafts_cannot_publish(): void
    {
        $this->actingAs($this->admin());
        $this->post('/dashboard/policies/templates')->assertRedirect();
        $this->assertDatabaseCount('site_contents',count(config('policy_templates')));
        $this->post('/dashboard/policies/templates')->assertRedirect();
        $this->assertDatabaseCount('site_contents',count(config('policy_templates')));
        $item=SiteContent::where('slug','privacy-policy')->firstOrFail();
        $this->get('/policies/'.$item->id.'/privacy-policy')->assertNotFound();
        $this->put('/dashboard/policies/'.$item->id,array_merge($item->only(['title','body','slug','locale','category','revision']),['action'=>'publish']))->assertSessionHasErrors('body');
        $this->get('/dashboard/settings/basic')->assertOk();
        $this->get('/dashboard/settings/security?configure=audit')->assertOk();
        $this->get('/dashboard/settings/auth?configure=registration')->assertOk();
        $this->get('/dashboard/settings/social-auth?configure=google')->assertOk();
    }

    public function test_admin_auth_controls_are_enforced_and_do_not_disable_admin_password_login(): void
    {
        $admin=$this->admin();
        $member=User::factory()->create(['password'=>'test-password-for-settings']);
        $this->actingAs($member)->put('/dashboard/settings/auth',[])->assertForbidden();
        $this->actingAs($admin)->put('/dashboard/settings/auth',[
            'public_login'=>0,'registration'=>0,'recovery'=>0,'reset'=>0,'current_password'=>'test-password-for-settings',
        ])->assertRedirect();
        $this->assertFalse(PlatformSettings::auth('public_login'));
        $this->post('/logout');
        $this->get('/register')->assertNotFound();
        $this->post('/register',[])->assertNotFound();
        $this->get('/forgot-password')->assertNotFound();
        $this->get('/reset-password/example')->assertNotFound();
        $this->post('/login',['email'=>$member->email,'password'=>'test-password-for-settings'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->post('/login',['email'=>$admin->email,'password'=>'test-password-for-settings'])->assertRedirect();
        $this->assertAuthenticatedAs($admin);
    }

    public function test_security_password_and_idle_controls(): void
    {
        $admin=$this->admin();
        $this->actingAs($admin)->put('/dashboard/settings/security',['password_min'=>16,'idle_minutes'=>15,'verify_email'=>0,'current_password'=>'test-password-for-settings'])->assertRedirect();
        $this->assertSame(16,PlatformSettings::passwordMin());
        $this->withSession(['platform_last_activity'=>time()-901])->get('/account')->assertRedirect(route('login'));
        $this->assertGuest();
        $this->post('/register',['name'=>'Example','email'=>'example@example.com','password'=>'short123456','password_confirmation'=>'short123456'])->assertSessionHasErrors('password');
    }

    public function test_social_credentials_encrypted_and_verified_oauth_state_is_single_use(): void
    {
        $admin=$this->admin();
        $this->actingAs($admin)->put('/dashboard/settings/social-auth/google',[
            'client_id'=>'test-client','social_client_secret'=>'test-social-secret','enabled'=>1,'current_password'=>'test-password-for-settings',
        ])->assertRedirect();
        $this->assertStringNotContainsString('test-social-secret',DB::table('site_integration_settings')->where('slot','social_google')->value('credential'));
        $this->get('/dashboard/settings/social-auth?configure=google')->assertDontSee('test-social-secret');
        $this->post('/logout');
        $r=$this->post('/auth/social/start',['provider'=>'google']);
        $r->assertRedirect();
        parse_str(parse_url($r->headers->get('Location'),PHP_URL_QUERY),$query);
        $this->assertSame('S256',$query['code_challenge_method']);
        $this->get('/auth/social/google/callback?code=bad&state=invalid')->assertRedirect(route('login'));
        Http::assertNothingSent();
        Http::fake([
            'https://oauth2.googleapis.com/token'=>Http::response(['access_token'=>'temporary-token']),
            'https://openidconnect.googleapis.com/v1/userinfo'=>Http::response(['sub'=>'test-subject','email'=>'social@example.com','email_verified'=>true,'name'=>'Social Test']),
        ]);
        $r=$this->post('/auth/social/start',['provider'=>'google']);
        parse_str(parse_url($r->headers->get('Location'),PHP_URL_QUERY),$query);
        $this->get('/auth/social/google/callback?code=test-code&state='.$query['state'])->assertRedirect();
        $this->assertAuthenticated();
        $this->assertDatabaseHas('social_identities',['provider'=>'google','subject'=>'test-subject','user_id'=>auth()->id()]);
        $this->get('/auth/social/google/callback?code=test-code&state='.$query['state'])->assertRedirect();
        Http::assertSentCount(2);
    }

    public function test_root_slug_conflict_and_brand_upload_access(): void
    {
        $this->actingAs($this->admin());
        $data=['locale'=>'en','slug'=>'dashboard','title'=>'Reserved','body'=>'Text','action'=>'publish','revision'=>0];
        $this->post('/dashboard/pages',$data)->assertSessionHasErrors('slug');
        $data['slug']='about-example';
        $this->post('/dashboard/pages',$data)->assertRedirect();
        $this->post('/dashboard/posts',$data)->assertSessionHasErrors('slug');
        Storage::fake('local');
        // Small real PNG, wrong required dimensions: never accept an arbitrary file.
        $this->put('/dashboard/settings/basic/favicon',['image'=>UploadedFile::fake()->create('bad.png',10,'image/png')])->assertSessionHasErrors();
        $this->get('/brand-assets/favicon')->assertOk()->assertHeader('Content-Type','image/svg+xml');
    }
}
