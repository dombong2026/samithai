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

    /** Read the settings and encrypted credential from the same database row. */
    public function storageSnapshot(string $slot): array
    {
        $row = DB::table('site_integration_settings')->where('slot',$slot)->first();
        return [
            'settings'=>$row ? [...json_decode($row->settings,true,512,JSON_THROW_ON_ERROR),'configured'=>$row->credential!==null] : ['configured'=>false],
            'credentials'=>$row?->credential ? json_decode(Crypt::decryptString($row->credential),true,512,JSON_THROW_ON_ERROR) : [],
            'version'=>$this->storageVersion($row),
        ];
    }

    private function storageVersion(?object $row): string
    {
        return hash('sha256',($row?->settings??'')."\0".($row?->credential??''));
    }

    public function recordStorageTest(string $slot,string $version,array $result): bool
    {
        return DB::transaction(function () use ($slot,$version,$result) {
            $row = DB::table('site_integration_settings')->where('slot',$slot)->lockForUpdate()->first();
            if (!$row || !hash_equals($version,$this->storageVersion($row))) return false;
            $settings = json_decode($row->settings,true,512,JSON_THROW_ON_ERROR);
            $settings['test_result'] = [...$result,'checked_at'=>now('UTC')->toIso8601String()];
            DB::table('site_integration_settings')->where('slot',$slot)->update([
                'settings'=>json_encode($settings,JSON_THROW_ON_ERROR),'updated_at'=>now(),
            ]);
            return true;
        });
    }

    public function save(string $slot,array $settings,?array $credentials): void
    {
        DB::transaction(function () use ($slot,$settings,$credentials) {
            $row = DB::table('site_integration_settings')->where('slot',$slot)->lockForUpdate()->first();
            $encrypted = $credentials===null ? $row?->credential : ($credentials===[] ? null : Crypt::encryptString(json_encode($credentials,JSON_THROW_ON_ERROR)));
            // An unchanged save with blank key fields keeps the verified result.
            // Any credential replacement or endpoint change invalidates it.
            if ((isset(self::STORAGE[$slot]) || isset(self::CAPTCHA[$slot])) && $row && $credentials===null) {
                $prior=json_decode($row->settings,true,512,JSON_THROW_ON_ERROR);
                $test=$prior['test_result']??null;
                unset($prior['test_result']);
                if ($test!==null && $prior==$settings) $settings['test_result']=$test;
            }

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
