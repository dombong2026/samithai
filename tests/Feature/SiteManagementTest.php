<?php

namespace Tests\Feature;

use App\Models\SiteContent;
use App\Models\User;
use App\Services\SiteIntegrations;
use App\Support\AiConversationStore;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

final class SiteManagementTest extends TestCase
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

    public function test_conversation_deep_link_is_private_and_language_switch_preserves_id(): void
    {
        config(['ai_workspace.enabled'=>true]);
        $owner=User::factory()->create();
        $other=User::factory()->create();
        $conversation=app(AiConversationStore::class)->create($owner->id,'Private conversation');
        $url='/en/c/'.$conversation->id;
        $this->get($url)->assertRedirect(route('login'));
        $this->actingAs($other)->get($url)->assertNotFound();
        $this->actingAs($owner)->get($url)->assertOk()->assertSee('data-initial-conversation="'.$conversation->id.'"',false)
            ->assertHeader('Referrer-Policy','no-referrer');
        $this->get('/km/c/'.$conversation->id)->assertOk();
        $this->from(url($url))->get('/language/km')->assertRedirect(url('/km/c/'.$conversation->id));
        $this->get('/en/c/not-a-uuid')->assertNotFound();
    }

    public function test_only_administrators_can_manage_content_or_integration_credentials(): void
    {
        $member=User::factory()->create(['role'=>'customer']);
        foreach (['/dashboard/settings/storage','/dashboard/settings/captcha','/dashboard/policies','/dashboard/pages','/dashboard/posts'] as $path) {
            $this->get($path)->assertRedirect(route('login'));
        }
        $this->actingAs($member);
        foreach (['/dashboard/settings/storage','/dashboard/settings/captcha','/dashboard/policies','/dashboard/pages','/dashboard/posts'] as $path) {
            $this->get($path)->assertForbidden();
        }
        $this->post('/dashboard/pages',['title'=>'No'])->assertForbidden();
        $this->put('/dashboard/settings/storage/r2',[])->assertForbidden();
        $this->post('/dashboard/settings/storage/r2/test')->assertForbidden();
        $this->get('/dashboard/settings/storage/files')->assertForbidden();
        $this->put('/dashboard/settings/captcha/turnstile',[])->assertForbidden();
        $this->put('/dashboard/settings/captcha/policy',['provider'=>'none'])->assertForbidden();
        $this->actingAs($this->admin());
        foreach (['/dashboard/settings/storage','/dashboard/settings/captcha','/dashboard/policies/create','/dashboard/pages/create','/dashboard/posts/create'] as $path) {
            $this->get($path)->assertOk();
        }
    }

    public function test_direct_publication_all_three_managers_and_safe_markdown_revision_history(): void
    {
        $this->actingAs($this->admin());
        foreach (['policies','pages','posts'] as $kind) {
            $data=['locale'=>'km','slug'=>'sample','title'=>'Sample','body'=>"## Heading\n\n**Bold**\n\n<script>alert(1)</script>",'action'=>'publish','revision'=>0];
            if ($kind==='policies') $data += ['category'=>'privacy','jurisdiction'=>'Cambodia','effective_date'=>'2026-12-30'];
            $this->post('/dashboard/'.$kind,$data)->assertRedirect();
            $item=SiteContent::where('kind',$kind)->firstOrFail();
            $this->get('/km/'.$kind.'/sample')->assertOk()->assertSee('<h2>Heading</h2>',false)
                ->assertSee('<strong>Bold</strong>',false)->assertDontSee('<script>alert(1)</script>',false);
            $this->get('/en/'.$kind.'/sample')->assertNotFound();
            $this->get('/km/'.$kind)->assertOk()->assertSee('Sample');
            $this->get('/dashboard/'.$kind.'/'.$item->id.'/edit')->assertOk();
            $this->get('/dashboard/'.$kind.'/'.$item->id.'/versions/1')->assertOk()->assertSee('Sample');
            $this->assertDatabaseHas('site_content_versions',['content_id'=>$item->id,'revision'=>1]);
            $data['title']='Revised'; $data['revision']=1;
            $this->put('/dashboard/'.$kind.'/'.$item->id,$data)->assertRedirect();
            $this->get('/km/'.$kind.'/sample')->assertOk()->assertSee('Revised');
            $this->put('/dashboard/'.$kind.'/'.$item->id,$data)->assertSessionHasErrors('revision');
            $this->delete('/dashboard/'.$kind.'/'.$item->id)->assertRedirect();
            $this->get('/km/'.$kind.'/sample')->assertNotFound();
            $this->assertDatabaseHas('site_contents',['id'=>$item->id,'status'=>'archived']);
            $this->assertDatabaseHas('site_content_versions',['content_id'=>$item->id,'revision'=>2]);
        }
    }

    public function test_drafts_are_never_public_and_slug_is_unique_per_kind_and_language(): void
    {
        $this->actingAs($this->admin());
        $data=['locale'=>'en','slug'=>'about','title'=>'About','body'=>'Draft text','action'=>'draft','revision'=>0];
        $this->post('/dashboard/pages',$data)->assertRedirect();
        $this->get('/en/pages/about')->assertNotFound();
        $this->get('/en/pages')->assertOk()->assertDontSee('Draft text');
        $this->post('/dashboard/pages',$data)->assertSessionHasErrors('slug');
        $this->post('/dashboard/posts',$data)->assertRedirect();
        $data['locale']='km';
        $this->post('/dashboard/pages',$data)->assertRedirect();
        $this->get('/privacy')->assertOk();
    }

    public function test_credentials_are_encrypted_and_storage_probes_use_only_synthetic_objects(): void
    {
        $this->actingAs($this->admin());
        $secret='temporary-secret-not-real';
        $body='';
        Http::fake(function (Request $request) use (&$body,$secret) {
            $this->assertMatchesRegularExpression('#^https://(?:[a-f0-9]{32}\.r2\.cloudflarestorage\.com|s3\.us-east-1\.amazonaws\.com|storage\.googleapis\.com)/samith-test/samith-ai-probes/[a-f0-9-]+\.txt$#',$request->url());
            $this->assertStringStartsWith('AWS4-HMAC-SHA256 Credential=', $request->header('Authorization')[0]);
            // Verify the signature against the actual outgoing PSR-7 request, including
            // the header value Guzzle will send. A duplicate Content-Type fails this.
            $wire=$request->toPsrRequest();
            if ($request->method()==='PUT') $this->assertSame(['text/plain'],$wire->getHeader('Content-Type'));
            $this->assertMatchesRegularExpression('/^AWS4-HMAC-SHA256 Credential=demo_access\/([^,]+), SignedHeaders=([^,]+), Signature=[a-f0-9]{64}$/',$wire->getHeaderLine('Authorization'));
            preg_match('/Credential=demo_access\/([^,]+), SignedHeaders=([^,]+), Signature=([a-f0-9]{64})/',$wire->getHeaderLine('Authorization'),$parts);
            $canonicalHeaders='';
            foreach (explode(';',$parts[2]) as $name) $canonicalHeaders.=$name.':'.$wire->getHeaderLine($name)."\n";
            $payload=hash('sha256',$request->body());
            $this->assertSame($payload,$wire->getHeaderLine('x-amz-content-sha256'));
            $canonical=$request->method()."\n".$wire->getUri()->getPath()."\n\n".$canonicalHeaders."\n".$parts[2]."\n".$payload;
            $toSign="AWS4-HMAC-SHA256\n".$wire->getHeaderLine('x-amz-date')."\n".$parts[1]."\n".hash('sha256',$canonical);
            $signingKey='AWS4'.$secret;
            foreach(explode('/',$parts[1]) as $segment) $signingKey=hash_hmac('sha256',$segment,$signingKey,true);
            $this->assertSame($parts[3],hash_hmac('sha256',$toSign,$signingKey));
            if ($request->method()==='PUT') {
                $body=$request->body();
                $this->assertStringStartsWith('Samith AI storage probe ',$body);
                return Http::response('',200);
            }
            return $request->method()==='GET'?Http::response($body,200):Http::response('',204);
        });
        foreach (['r2','s3','gcs'] as $slot) {
            $form=['bucket'=>'samith-test','storage_access_key'=>'demo_access','storage_secret'=>$secret];
            $form += $slot==='r2'?['account_id'=>str_repeat('a',32)]:['region'=>'us-east-1'];
            $this->put('/dashboard/settings/storage/'.$slot,$form)->assertRedirect()->assertSessionHasNoErrors();
            $row=DB::table('site_integration_settings')->where('slot',$slot)->first();
            $this->assertNotNull($row->credential);
            $this->assertStringNotContainsString($secret,$row->credential);
            $this->assertSame($secret,app(SiteIntegrations::class)->credentials($slot)['secret_key']);
            $this->get('/dashboard/settings/storage')->assertOk()->assertDontSee($secret)->assertDontSee('demo_access')->assertSee('data-storage-provider="'.$slot.'"',false);
            $this->get('/dashboard/settings/storage?configure='.$slot)->assertOk()->assertDontSee('name="current_password"',false)->assertDontSee($secret)->assertDontSee('demo_access');
            $this->post('/dashboard/settings/storage/'.$slot.'/test')->assertRedirect()->assertSessionHasNoErrors();
            $this->assertTrue(app(SiteIntegrations::class)->read($slot)['test_result']['ok']);
            $this->get('/dashboard/settings/storage')->assertOk()->assertSee('data-storage-state="connected"',false)->assertSee('Connection verified');
            // Preserve saved credentials when password inputs are blank.
            unset($form['storage_access_key'],$form['storage_secret']);
            $this->put('/dashboard/settings/storage/'.$slot,$form)->assertRedirect()->assertSessionHasNoErrors();
            $this->assertSame($secret,app(SiteIntegrations::class)->credentials($slot)['secret_key']);
            $this->assertTrue(app(SiteIntegrations::class)->read($slot)['test_result']['ok']);
        }
        Http::assertSentCount(9);
    }


    public function test_storage_failures_are_sanitized_and_never_claim_connectivity(): void
    {
        $this->actingAs($this->admin());
        $settings=app(SiteIntegrations::class);
        $form=['bucket'=>'samith-test','account_id'=>str_repeat('a',32),'storage_access_key'=>'demo_access','storage_secret'=>'secret-demo'];
        $this->put('/dashboard/settings/storage/r2',$form)->assertRedirect()->assertSessionHasNoErrors();
        $snapshot=$settings->storageSnapshot('r2');
        Http::fakeSequence()->push('<Error><Code>SignatureDoesNotMatch</Code><Message>SECRET_PROVIDER_BODY</Message></Error>',403)->push('',204);
        $this->post('/dashboard/settings/storage/r2/test')->assertRedirect()->assertSessionHasErrors('storage');
        $test=$settings->read('r2')['test_result'];
        $this->assertFalse($test['ok']);
        $this->assertSame('upload',$test['stage']);
        $this->assertSame('signature',$test['reason']);
        $this->assertSame(403,$test['http_status']);
        $this->assertTrue($test['cleanup_confirmed']);
        $this->get('/dashboard/settings/storage')->assertOk()->assertSee('data-storage-state="failed"',false)->assertSee(__('site.storage_error_signature'))->assertDontSee('SECRET_PROVIDER_BODY')->assertDontSee('secret-demo');
        $this->assertFalse($settings->recordStorageTest('r2',$snapshot['version'],['ok'=>true]));
        $this->put('/dashboard/settings/storage/r2',['bucket'=>'changed-bucket','account_id'=>str_repeat('a',32)])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertArrayNotHasKey('test_result',$settings->read('r2'));
        $this->assertSame('secret-demo',$settings->credentials('r2')['secret_key']);
        $this->put('/dashboard/settings/storage/r2',['bucket'=>'changed-bucket','account_id'=>str_repeat('a',32),'clear_key'=>1])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertFalse($settings->read('r2')['configured']);
        Http::assertSentCount(2);
    }

    public function test_storage_cleanup_failure_is_not_a_successful_connection(): void
    {
        $this->actingAs($this->admin());
        $settings=app(SiteIntegrations::class);
        $settings->save('r2',['bucket'=>'samith-test','account_id'=>str_repeat('a',32),'region'=>'auto'],['access_key'=>'fake','secret_key'=>'secret']);
        $body='';
        Http::fake(function(Request $request)use(&$body){
            if($request->method()==='PUT') { $body=$request->body(); return Http::response('',200); }
            if($request->method()==='GET') return Http::response($body,206);
            return Http::response('<Error><Code>AccessDenied</Code></Error>',403);
        });
        $this->post('/dashboard/settings/storage/r2/test')->assertRedirect()->assertSessionHasErrors('storage');
        $test=$settings->read('r2')['test_result'];
        $this->assertFalse($test['ok']);
        $this->assertSame('cleanup',$test['stage']);
        $this->assertFalse($test['cleanup_confirmed']);
        $this->get('/dashboard/settings/storage')->assertSee('Test-object cleanup could not be confirmed');
    }

    public function test_captcha_requires_valid_challenge_before_activation_and_fails_closed(): void
    {
        $admin=$this->admin();
        $this->actingAs($admin);
        $form=['site_key'=>'site-demo','captcha_secret'=>'secret-demo'];
        $this->put('/dashboard/settings/captcha/turnstile',$form)->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/dashboard/settings/captcha')->assertOk()->assertDontSee('secret-demo')->assertSee('data-captcha-provider="turnstile"',false);
        $this->get('/dashboard/settings/captcha?configure=turnstile')->assertOk()->assertDontSee('name="current_password"',false)->assertDontSee('secret-demo');
        $params=['provider'=>'turnstile'];
        $this->put('/dashboard/settings/captcha/policy',$params)->assertSessionHasErrors('captcha');
        Http::fake(['https://challenges.cloudflare.com/turnstile/v0/siteverify'=>Http::sequence()
            ->push(['success'=>true,'hostname'=>'other.example','action'=>'auth'])
            ->push(['success'=>true,'hostname'=>'samithai.com','action'=>'auth'])
            ->push(['success'=>true,'hostname'=>'samithai.com','action'=>'auth'])
            ->push(['success'=>false])]);
        $params['cf-turnstile-response']='test-token';
        $this->put('/dashboard/settings/captcha/policy',$params)->assertSessionHasErrors('captcha');
        $this->assertSame([],app(SiteIntegrations::class)->activeCaptcha());
        $this->put('/dashboard/settings/captcha/policy',[...$params,'intent'=>'test'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame([],app(SiteIntegrations::class)->activeCaptcha());
        $this->assertTrue(app(SiteIntegrations::class)->read('turnstile')['test_result']['ok']);
        $this->put('/dashboard/settings/captcha/policy',$params)->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('turnstile',app(SiteIntegrations::class)->activeCaptcha()['provider']);
        $this->put('/dashboard/settings/captcha/turnstile',['site_key'=>'different'])->assertSessionHasErrors('captcha');
        $this->post('/logout')->assertRedirect();
        $this->get('/login')->assertOk()->assertSee('cf-turnstile',false);
        $this->post('/login',['email'=>$admin->email,'password'=>'test-password-for-settings'])->assertSessionHasErrors('captcha');
        $this->post('/login',['email'=>$admin->email,'password'=>'test-password-for-settings','cf-turnstile-response'=>'test-token'])->assertSessionHasErrors('captcha');
        $this->assertGuest();
        $this->assertNull(session()->getOldInput('cf-turnstile-response'));
        $this->actingAs($admin)->put('/dashboard/settings/captcha/policy',['provider'=>'none','confirm_disable'=>1])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame([],app(SiteIntegrations::class)->activeCaptcha());
    }
    public function test_google_recaptcha_is_verified_on_login_and_secrets_are_not_flashed(): void
    {
        $admin=$this->admin();
        $this->actingAs($admin);
        $this->put('/dashboard/settings/captcha/recaptcha',['site_key'=>'invalid site key','captcha_secret'=>'sensitive-demo'])->assertSessionHasErrors('site_key');
        $this->assertNull(session()->getOldInput('captcha_secret'));
        $this->put('/dashboard/settings/captcha/recaptcha',['site_key'=>'site-test','captcha_secret'=>'sensitive-demo'])->assertRedirect()->assertSessionHasNoErrors();
        Http::fake(['https://www.google.com/recaptcha/api/siteverify'=>Http::sequence()
            ->push(['success'=>true,'hostname'=>'samithai.com'])
            ->push(['success'=>true,'hostname'=>'samithai.com'])]);
        $this->get('/dashboard/settings/captcha/recaptcha/activate')->assertOk()->assertSee('g-recaptcha',false)->assertDontSee('sensitive-demo')->assertDontSee('name="current_password"',false);
        $this->put('/dashboard/settings/captcha/policy',['provider'=>'recaptcha','g-recaptcha-response'=>'test-token'])->assertRedirect()->assertSessionHasNoErrors();
        $this->post('/logout')->assertRedirect();
        $this->get('/login')->assertOk()->assertSee('g-recaptcha',false);
        $this->post('/login',['email'=>$admin->email,'password'=>'test-password-for-settings','g-recaptcha-response'=>'test-token'])->assertRedirect();
        $this->assertAuthenticatedAs($admin);
    }

}
