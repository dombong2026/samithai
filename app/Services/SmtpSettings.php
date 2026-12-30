<?php

namespace App\Services;

use App\Support\MailDelivery;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Throwable;

final class SmtpSettings
{
    public const SLOT='smtp_email';

    public function read(): array
    {
        return app(SiteIntegrations::class)->read(self::SLOT);
    }

    private function settings(?object $row): array
    {
        return $row?json_decode($row->settings,true,512,JSON_THROW_ON_ERROR):[];
    }

    private function lockRow(): ?object
    {
        return DB::table('site_integration_settings')->where('slot',self::SLOT)->lockForUpdate()->first();
    }

    public function activeSnapshot(): ?array
    {
        if (!Schema::hasTable('site_integration_settings')) return null;
        $row=DB::table('site_integration_settings')->where('slot',self::SLOT)->first();
        $settings=$this->settings($row);
        if (empty($settings['enabled'])) return null;
        if (!$row?->credential || empty($settings['test_result']['ok'])) {
            throw new \RuntimeException('SMTP configuration is not ready.');
        }
        return ['settings'=>$settings,'credentials'=>json_decode(Crypt::decryptString($row->credential),true,512,JSON_THROW_ON_ERROR)];
    }

    public function saveDraft(array $values,#[\SensitiveParameter] ?array $credentials): void
    {
        DB::transaction(function () use ($values,$credentials) {
            $row=$this->lockRow();
            $prior=$this->settings($row);
            if (!empty($prior['enabled'])) throw ValidationException::withMessages(['smtp'=>__('smtp.disable_first')]);
            if (!SmtpTransportFactory::validEndpoint($values['host'],$values['port'],$values['encryption'])) {
                throw ValidationException::withMessages(['smtp_host'=>__('smtp.endpoint_invalid')]);
            }
            if ($credentials===null) {
                if (!$row?->credential) throw ValidationException::withMessages(['smtp_username'=>__('smtp.credentials_required')]);
                // Never silently transmit saved credentials to a changed endpoint.
                foreach (['host','port','encryption'] as $key) {
                    if (($prior[$key]??null)!==$values[$key]) throw ValidationException::withMessages(['smtp_username'=>__('smtp.new_credentials')]);
                }
            }
            $encrypted=$credentials===null?$row->credential:Crypt::encryptString(json_encode($credentials,JSON_THROW_ON_ERROR));
            DB::table('site_integration_settings')->updateOrInsert(['slot'=>self::SLOT],[
                'settings'=>json_encode([...$values,'enabled'=>false],JSON_THROW_ON_ERROR),
                'credential'=>$encrypted,'created_at'=>$row?->created_at??now(),'updated_at'=>now(),
            ]);
        });
    }

    /** Returns a sanitized result; successful SMTP acceptance is not proof of inbox delivery. */
    public function test(int $adminId,string $recipient,SmtpTransportFactory $factory): bool
    {
        $service=app(SiteIntegrations::class);
        try {
            $snapshot=$service->storageSnapshot(self::SLOT);
            if (empty($snapshot['settings']['configured']) || !empty($snapshot['settings']['enabled'])) return false;
            $s=$snapshot['settings'];
            $email=(new Email())->from(new Address($s['from_address'],$s['from_name']))
                ->to(new Address($recipient))->subject('Samith AI SMTP test')
                ->text('This is a test message from your Samith AI SMTP Email settings. If you received it, return to Settings to confirm receipt and enable delivery.');
            $ok=$factory->build($snapshot)->send($email)!==null;
        } catch (Throwable) {
            $ok=false;
        }
        if (!isset($snapshot['version'])) return false;
        // A stale network test must never authorize a different configuration.
        return $service->recordStorageTest(self::SLOT,$snapshot['version'],['ok'=>$ok,'tested_by'=>$adminId]) && $ok;
    }

    public function canActivate(array $settings,int $adminId): bool
    {
        $test=$settings['test_result']??[];
        if (empty($test['ok']) || (int)($test['tested_by']??0)!==$adminId || !is_string($test['checked_at']??null)) return false;
        try {
            $checked=\Illuminate\Support\Carbon::parse($test['checked_at']);
            return $checked->lte(now()) && $checked->gte(now()->subDay());
        } catch (Throwable) { return false; }
    }

    public function activate(int $adminId): void
    {
        DB::transaction(function () use ($adminId) {
            $row=$this->lockRow();
            $settings=$this->settings($row);
            if (!$row?->credential || !empty($settings['enabled']) || !$this->canActivate($settings,$adminId)) {
                throw ValidationException::withMessages(['smtp'=>__('smtp.test_required')]);
            }
            $settings['enabled']=true;
            DB::table('site_integration_settings')->where('slot',self::SLOT)->update(['settings'=>json_encode($settings,JSON_THROW_ON_ERROR),'updated_at'=>now()]);
        });
    }

    public function disable(): void
    {
        DB::transaction(function () {
            $row=$this->lockRow();
            $settings=$this->settings($row);
            if (empty($settings['enabled'])) return;
            if (PlatformSettings::emailVerification() && !MailDelivery::serverPermitted()) {
                throw ValidationException::withMessages(['smtp'=>__('smtp.verification_lock')]);
            }
            $settings['enabled']=false;
            unset($settings['test_result']);
            DB::table('site_integration_settings')->where('slot',self::SLOT)->update(['settings'=>json_encode($settings,JSON_THROW_ON_ERROR),'updated_at'=>now()]);
        });
    }

    public function clear(): void
    {
        DB::transaction(function () {
            $row=$this->lockRow();
            if (!empty($this->settings($row)['enabled'])) throw ValidationException::withMessages(['smtp'=>__('smtp.disable_first')]);
            // Only the dedicated SMTP row may be removed; all other integrations are untouched.
            DB::table('site_integration_settings')->where('slot',self::SLOT)->delete();
        });
    }
}
