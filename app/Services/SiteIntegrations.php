<?php

namespace App\Services;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

final class SiteIntegrations
{
    public const STORAGE = ['r2'=>'Cloudflare R2','s3'=>'Amazon S3','gcs'=>'Google Cloud Storage'];
    public const CAPTCHA = ['turnstile'=>'Cloudflare Turnstile','recaptcha'=>'Google reCAPTCHA v2'];

    public function read(string $slot): array
    {
        $row = DB::table('site_integration_settings')->where('slot',$slot)->first();
        return $row ? [...json_decode($row->settings,true,512,JSON_THROW_ON_ERROR),'configured'=>$row->credential!==null] : ['configured'=>false];
    }

    public function credentials(string $slot): array
    {
        $encrypted = DB::table('site_integration_settings')->where('slot',$slot)->value('credential');
        return $encrypted ? json_decode(Crypt::decryptString($encrypted),true,512,JSON_THROW_ON_ERROR) : [];
    }

    public function save(string $slot,array $settings,?array $credentials): void
    {
        DB::transaction(function () use ($slot,$settings,$credentials) {
            $row = DB::table('site_integration_settings')->where('slot',$slot)->lockForUpdate()->first();
            $encrypted = $credentials===null ? $row?->credential : ($credentials===[] ? null : Crypt::encryptString(json_encode($credentials,JSON_THROW_ON_ERROR)));
            if (($settings['enabled']??false) && $encrypted===null) {
                throw ValidationException::withMessages(['credential'=>__('site.credentials_required')]);
            }
            DB::table('site_integration_settings')->updateOrInsert(['slot'=>$slot],[
                'settings'=>json_encode($settings,JSON_THROW_ON_ERROR),'credential'=>$encrypted,
                'created_at'=>$row?->created_at??now(),'updated_at'=>now(),
            ]);
        });
    }

    public function activeCaptcha(): array
    {
        // Fresh installation and older recovery snapshots have no configuration.
        if (!Schema::hasTable('site_integration_settings')) return [];
        $slot = $this->read('captcha_policy')['provider']??'none';
        if (!isset(self::CAPTCHA[$slot])) return [];
        return ['provider'=>$slot,...$this->read($slot)];
    }
}
