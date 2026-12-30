<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\SiteIntegrations;
use App\Services\SmtpSettings;
use App\Services\SmtpTransportFactory;
use App\Support\MailDelivery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Mockery;
use RuntimeException;
use Symfony\Component\Mailer\Envelope;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Symfony\Component\Mime\Email;
use Tests\TestCase;

final class SmtpSettingsTest extends TestCase
{
    use RefreshDatabase;

    private const PATH='/dashboard/settings/smtp-email';
    private const PASSWORD='AdminTestPassword123!';
    private const SMTP_PASSWORD='fixture-secret-123 ';

    private function admin(): User
    {
        return User::factory()->create(['role'=>'admin','password'=>Hash::make(self::PASSWORD)]);
    }

    private function payload(array $overrides=[]): array
    {
        return array_replace([
            'smtp_host'=>'smtp.mail-provider.test','smtp_port'=>587,'smtp_encryption'=>'starttls',
            'smtp_username'=>'private-login@provider.test','smtp_password'=>self::SMTP_PASSWORD,
            'smtp_from_address'=>'sender@samithai.test','smtp_from_name'=>'Samith AI',
            'current_password'=>self::PASSWORD,
        ],$overrides);
    }

    private function password(): array { return ['current_password'=>self::PASSWORD]; }

    private function saveDraft(): void
    {
        $this->put(self::PATH,$this->payload())->assertRedirect(self::PATH)->assertSessionHasNoErrors();
    }

    private function acceptTest(User $admin): void
    {
        $transport=Mockery::mock(TransportInterface::class);
        $transport->shouldReceive('send')->once()->andReturnUsing(function (Email $email) use ($admin) {
            $this->assertSame($admin->email,$email->getTo()[0]->getAddress());
            $this->assertSame('sender@samithai.test',$email->getFrom()[0]->getAddress());
            $this->assertSame('Samith AI SMTP test',$email->getSubject());
            return new SentMessage($email,Envelope::create($email));
        });
        $this->mock(SmtpTransportFactory::class,function ($mock) use ($transport) {
            $mock->shouldReceive('build')->once()->withArgs(function (array $snapshot) {
                $this->assertSame(self::SMTP_PASSWORD,$snapshot['credentials']['password']);
                return true;
            })->andReturn($transport);
        });
        $this->post(self::PATH.'/test',$this->password())->assertRedirect(self::PATH)->assertSessionHasNoErrors();
    }

    public function test_admin_only_settings_and_non_cacheable_ui(): void
    {
        $this->get(self::PATH)->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create(['role'=>'customer']));
        $this->get(self::PATH)->assertForbidden();
        $this->put(self::PATH,$this->payload())->assertForbidden();
        $this->post(self::PATH.'/test',$this->password())->assertForbidden();
        $this->put(self::PATH.'/activate',$this->password()+['received'=>1])->assertForbidden();
        $this->put(self::PATH.'/disable',$this->password())->assertForbidden();
        $this->delete(self::PATH,$this->password()+['confirm_clear'=>1])->assertForbidden();
        $this->actingAs($this->admin())->get(self::PATH)->assertOk()
            ->assertHeader('Cache-Control','no-store, private')->assertSee('SMTP Email')
            ->assertSee('name="smtp_password"',false)->assertSee('name="_token"',false);
        $this->get('/dashboard/settings/basic')->assertOk()->assertSee(route('dashboard.settings.smtp'));
        $this->get('/language/km');
        $this->get(self::PATH)->assertOk()->assertSee('អ៊ីមែល SMTP');
    }

    public function test_save_is_encrypted_and_draft_preserves_existing_integrations(): void
    {
        $this->actingAs($this->admin());
        app(SiteIntegrations::class)->save('turnstile',['site_key'=>'existing'],['secret'=>'existing-secret']);
        $original=DB::table('site_integration_settings')->where('slot','turnstile')->first();
        $this->assertFalse(MailDelivery::permitted());
        $this->from(self::PATH)->put(self::PATH,$this->payload(['current_password'=>'wrong']))
            ->assertSessionHasErrors('current_password');
        $this->assertNull(session()->getOldInput('smtp_password'));
        $this->assertNull(session()->getOldInput('smtp_username'));
        $this->saveDraft();
        $row=DB::table('site_integration_settings')->where('slot',SmtpSettings::SLOT)->first();
        $this->assertNotNull($row);
        $this->assertStringNotContainsString(self::SMTP_PASSWORD,$row->credential);
        $this->assertStringNotContainsString('private-login@provider.test',$row->credential);
        $this->assertStringNotContainsString('private-login@provider.test',$row->settings);
        $this->assertSame(self::SMTP_PASSWORD,app(SiteIntegrations::class)->credentials(SmtpSettings::SLOT)['password']);
        $this->assertFalse(MailDelivery::permitted());
        $this->assertEquals($original,DB::table('site_integration_settings')->where('slot','turnstile')->first());
        $this->get(self::PATH)->assertOk()->assertDontSee(self::SMTP_PASSWORD)->assertDontSee('private-login@provider.test');
        $this->from(self::PATH)->put(self::PATH,$this->payload(['smtp_host'=>'127.0.0.1']))->assertSessionHasErrors('smtp_host');
        $this->from(self::PATH)->put(self::PATH,$this->payload(['smtp_port'=>465]))->assertSessionHasErrors('smtp_host');
        $this->from(self::PATH)->put(self::PATH,$this->payload(['smtp_password'=>'','smtp_username'=>'']))->assertSessionHasNoErrors();
        $this->assertSame($row->credential,DB::table('site_integration_settings')->where('slot',SmtpSettings::SLOT)->value('credential'));
        $this->from(self::PATH)->put(self::PATH,$this->payload(['smtp_host'=>'other.provider.test','smtp_password'=>'','smtp_username'=>'']))->assertSessionHasErrors('smtp_username');
    }

    public function test_failed_test_cannot_activate_and_diagnostics_are_sanitized(): void
    {
        $this->actingAs($this->admin());
        $this->saveDraft();
        $this->from(self::PATH)->put(self::PATH.'/activate',$this->password()+['received'=>1])->assertSessionHasErrors('smtp');
        $this->mock(SmtpTransportFactory::class,fn($mock)=>$mock->shouldReceive('build')->once()->andThrow(new RuntimeException('sensitive failure: '.self::SMTP_PASSWORD)));
        $this->post(self::PATH.'/test',$this->password())->assertSessionHasErrors('smtp');
        $this->get(self::PATH)->assertOk()->assertDontSee('sensitive failure')->assertDontSee(self::SMTP_PASSWORD);
        $this->assertFalse(app(SmtpSettings::class)->read()['test_result']['ok']);
        $this->from(self::PATH)->put(self::PATH.'/activate',$this->password()+['received'=>1])->assertSessionHasErrors('smtp');
        $this->assertFalse(MailDelivery::permitted());
    }

    public function test_test_receipt_and_activation_route_real_notifications_to_managed_mailer(): void
    {
        $admin=$this->admin();
        $this->actingAs($admin);
        $this->saveDraft();
        $this->acceptTest($admin);
        $this->assertFalse(MailDelivery::permitted());
        $this->from(self::PATH)->put(self::PATH.'/activate',$this->password())->assertSessionHasErrors('received');
        $this->put(self::PATH.'/activate',$this->password()+['received'=>1])->assertRedirect(self::PATH)->assertSessionHasNoErrors();
        $this->assertTrue(MailDelivery::permitted());
        $this->from(self::PATH)->put(self::PATH,$this->payload())->assertSessionHasErrors('smtp');
        $original=config('mail.default');
        $transport=Mockery::mock(TransportInterface::class);
        $transport->shouldReceive('send')->twice()->andReturnUsing(function (Email $email) use ($admin) {
            $this->assertSame($admin->email,$email->getTo()[0]->getAddress());
            $this->assertSame('sender@samithai.test',$email->getFrom()[0]->getAddress());
            $this->assertSame('Samith AI',$email->getFrom()[0]->getName());
            return new SentMessage($email,Envelope::create($email));
        });
        $this->mock(SmtpTransportFactory::class,fn($mock)=>$mock->shouldReceive('build')->twice()->andReturn($transport));
        $this->assertTrue(MailDelivery::send(fn()=>$admin->sendEmailVerificationNotification()));
        $this->assertSame($original,config('mail.default'));
        $this->assertTrue(MailDelivery::send(fn()=>$admin->sendPasswordResetNotification('synthetic-reset-token')));
        $this->assertSame($original,config('mail.default'));
        config(['samith.require_verified_email'=>true]);
        $this->from(self::PATH)->put(self::PATH.'/disable',$this->password())->assertSessionHasErrors('smtp');
        config(['samith.require_verified_email'=>false]);
        $this->put(self::PATH.'/disable',$this->password())->assertRedirect(self::PATH)->assertSessionHasNoErrors();
        $this->assertFalse(MailDelivery::permitted());
        $this->assertSame($original,config('mail.default'));
        $this->delete(self::PATH,$this->password()+['confirm_clear'=>1])->assertRedirect(self::PATH)->assertSessionHasNoErrors();
        $this->assertDatabaseMissing('site_integration_settings',['slot'=>SmtpSettings::SLOT]);
    }

    public function test_test_revision_and_admin_identity_gate_and_transport_restrictions(): void
    {
        $admin=$this->admin();
        $this->actingAs($admin);
        $this->saveDraft();
        $this->acceptTest($admin);
        $this->actingAs($this->admin())->from(self::PATH)->put(self::PATH.'/activate',$this->password()+['received'=>1])->assertSessionHasErrors('smtp');
        $this->actingAs($admin)->saveDraft();
        $this->from(self::PATH)->put(self::PATH.'/activate',$this->password()+['received'=>1])->assertSessionHasErrors('smtp');
        foreach (['127.0.0.1','10.0.0.1','172.16.0.1','192.168.1.1','169.254.169.254','100.64.0.1','0.0.0.0','::1','192.0.2.1'] as $ip) {
            $this->assertFalse(SmtpTransportFactory::publicAddress($ip),$ip);
        }
        $this->assertTrue(SmtpTransportFactory::publicAddress('8.8.8.8'));
        $this->assertFalse(SmtpTransportFactory::validEndpoint('localhost',587,'starttls'));
        $this->assertFalse(SmtpTransportFactory::validEndpoint('smtp.mail-provider.test',25,'starttls'));
        $this->assertTrue(SmtpTransportFactory::validEndpoint('smtp.mail-provider.test',465,'tls'));
        $factory=new class extends SmtpTransportFactory {
            protected function resolve(string $host): array { return ['8.8.8.8','10.0.0.1']; }
        };
        $this->expectException(RuntimeException::class);
        $factory->build(app(SiteIntegrations::class)->storageSnapshot(SmtpSettings::SLOT));
    }
}
