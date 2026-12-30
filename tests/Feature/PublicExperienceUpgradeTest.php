<?php

namespace Tests\Feature;

use App\Models\ContactMessage;
use App\Models\SiteContent;
use App\Models\User;
use App\Services\SiteIntegrations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

final class PublicExperienceUpgradeTest extends TestCase
{
    use RefreshDatabase;

    private function content(string $kind,string $slug,array $extra=[]): SiteContent
    {
        return SiteContent::create(array_replace([
            'kind'=>$kind,'locale'=>'en','slug'=>$slug,'title'=>$slug,'summary'=>'Public example',
            'body'=>'## Preserved editorial text','status'=>'published','published_at'=>now(),'revision'=>1,
        ],$extra));
    }

    private function message(array $extra=[]): array
    {
        return array_replace([
            'contact_name'=>'Example Sender','contact_email'=>'example@example.test',
            'contact_subject'=>'A private inquiry','contact_message'=>'A private message with <script>alert(1)</script> literal text.',
        ],$extra);
    }

    public function test_posts_show_only_live_locale_cards_with_working_category_navigation(): void
    {
        $post=$this->content('posts','card-one',['post_category'=>'News','featured_media'=>'site-media/example.webp']);
        $this->content('posts','card-two',['post_category'=>'Learning']);
        $this->content('posts','hidden-draft',['status'=>'draft','post_category'=>'Private']);
        $this->content('posts','khmer-only',['locale'=>'km','post_category'=>'Other']);
        $this->get('/posts')->assertOk()->assertSee('site-post-grid',false)->assertSee('site-post-card',false)
            ->assertSee(route('site.media',$post->id))->assertSee('card-one')->assertSee('card-two')
            ->assertDontSee('hidden-draft')->assertDontSee('khmer-only')->assertSee('post-filter');
        $this->get('/posts?category=News')->assertOk()->assertSee('card-one')->assertDontSee('card-two');
        $this->get('/km/posts')->assertOk()->assertSee('khmer-only')->assertDontSee('card-one');
        $this->get('/pages')->assertOk()->assertDontSee('site-post-grid',false);
    }

    public function test_contact_is_private_validated_encrypted_and_accessible_only_to_admin(): void
    {
        $page=$this->content('pages','contact');
        $this->get('/contact')->assertOk()->assertHeader('Cache-Control','no-store, private')
            ->assertSee('contact-message')->assertSee('Preserved editorial text')->assertSee('name="_token"',false);
        $this->get('/en/pages/contact')->assertOk()->assertSee('contact-message')->assertSee('Preserved editorial text');
        $this->from('/contact')->post('/contact',$this->message(['contact_email'=>'invalid','contact_message'=>'short']))
            ->assertSessionHasErrors(['contact_email','contact_message'])->assertRedirect('/contact');
        $this->assertDatabaseCount('contact_messages',0);
        foreach (['contact_name','contact_email','contact_subject','contact_message'] as $field) $this->assertNull(session()->getOldInput($field));
        $this->post('/contact',$this->message())->assertRedirect(route('contact.show'))->assertSessionHas('contact_success');
        $message=ContactMessage::firstOrFail();
        $this->assertSame('example@example.test',$message->email);
        $this->assertSame($this->message()['contact_message'],$message->body);
        $raw=DB::table('contact_messages')->first();
        foreach (['name','email','subject','body'] as $field) $this->assertNotSame($message->$field,$raw->$field);
        $this->get('/contact')->assertOk()->assertDontSee('A private inquiry');
        $this->get('/dashboard/contact-inbox')->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create(['role'=>'customer']));
        $this->get('/dashboard/contact-inbox')->assertForbidden();
        $this->get('/dashboard/contact-inbox/'.$message->id)->assertForbidden();
        $this->put('/dashboard/contact-inbox/'.$message->id,['status'=>'handled'])->assertForbidden();
        $this->actingAs(User::factory()->create(['role'=>'admin']));
        $this->get('/dashboard/support')->assertOk()->assertSee(route('dashboard.contact.index'));
        $this->get('/dashboard/contact-inbox')->assertOk()->assertSee('A private inquiry');
        $this->get('/dashboard/contact-inbox/'.$message->id)->assertOk()->assertSee('example@example.test')
            ->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;',false)->assertDontSee('<script>alert(1)</script>',false);
        $this->put('/dashboard/contact-inbox/'.$message->id,['status'=>'handled'])->assertRedirect(route('dashboard.contact.show',$message));
        $this->assertSame('handled',$message->fresh()->status);
        $this->assertSame('Preserved editorial text',str_replace('## ','',$page->fresh()->body));
    }

    public function test_contact_captcha_requires_contact_action_and_throttle_blocks_sixth_attempt(): void
    {
        config(['app.url'=>'https://samithai.com']);
        $settings=app(SiteIntegrations::class);
        $settings->save('turnstile',['enabled'=>true,'site_key'=>'site-test'],['secret'=>'secret-test']);
        $settings->save('captcha_policy',['provider'=>'turnstile'],null);
        Http::preventStrayRequests();
        Http::fake(['https://challenges.cloudflare.com/turnstile/v0/siteverify'=>Http::sequence()
            ->push(['success'=>true,'hostname'=>'samithai.com','action'=>'auth'])
            ->push(['success'=>true,'hostname'=>'samithai.com','action'=>'contact'])]);
        $this->get('/contact')->assertOk()->assertSee('data-action="contact"',false)->assertDontSee('secret-test');
        $this->get('/login')->assertOk()->assertSee('data-action="auth"',false);
        $this->post('/contact',$this->message())->assertSessionHasErrors('captcha');
        $payload=$this->message(['cf-turnstile-response'=>'test-token']);
        $this->post('/contact',$payload)->assertSessionHasErrors('captcha');
        $this->post('/contact',$payload)->assertRedirect(route('contact.show'))->assertSessionHasNoErrors();
        $this->assertDatabaseCount('contact_messages',1);
        $settings->save('captcha_policy',['provider'=>'none'],null);
        $this->post('/contact',$this->message())->assertRedirect(route('contact.show'));
        $this->post('/contact',$this->message())->assertRedirect(route('contact.show'));
        $this->post('/contact',$this->message())->assertTooManyRequests();
        $this->assertDatabaseCount('contact_messages',3);
    }

    public function test_all_auth_pages_are_centered_cards_without_shared_chrome_and_preserve_form_controls(): void
    {
        foreach (['/login','/register','/forgot-password','/reset-password/example?email=example%40example.test'] as $url) {
            $this->get($url)->assertOk()->assertSee('auth-dialog',false)->assertSee('auth-home-logo',false)
                ->assertSee('assets/ai-auth.css',false)->assertSee('auth-field-icon',false)
                ->assertSee('placeholder=" "',false)->assertSee('id="panel-theme"',false)
                ->assertSee('for="email"',false)->assertSee('name="_token"',false)
                ->assertDontSee('<header',false)->assertDontSee('<footer',false)->assertDontSee('auth-aside',false);
        }
        $this->get('/login')->assertSee('autocomplete="current-password"',false)->assertSee('name="remember"',false);
        $this->get('/register')->assertSee('id="password_confirmation"',false)->assertSee('autocomplete="new-password"',false);
        $this->actingAs(User::factory()->create(['email_verified_at'=>null]))
            ->get('/email/verify')->assertOk()->assertSee('auth-home-logo',false)->assertDontSee('<header',false)->assertDontSee('<footer',false);
    }
}
