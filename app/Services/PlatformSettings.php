<?php

namespace App\Services;

use Illuminate\Support\Facades\Schema;

final class PlatformSettings
{
    public const AUTH = ['public_login'=>true,'registration'=>true,'recovery'=>true,'reset'=>true];
    public const SECURITY = ['password_min'=>10,'idle_minutes'=>0,'verify_email'=>false];

    public static function read(string $slot,array $defaults=[]): array
    {
        if (!Schema::hasTable('site_integration_settings')) return $defaults;
        return array_replace($defaults,app(SiteIntegrations::class)->read($slot));
    }

    public static function auth(string $flag): bool
    {
        return (bool)(self::read('auth_policy',self::AUTH)[$flag]??false);
    }

    public static function recovery(): bool
    {
        return self::auth('recovery') && self::auth('reset');
    }

    public static function passwordMin(int $baseline=10): int
    {
        return max($baseline,min(64,(int)self::read('security_policy',self::SECURITY)['password_min']));
    }

    public static function emailVerification(): bool
    {
        return config('samith.require_verified_email') || (bool)self::read('security_policy',self::SECURITY)['verify_email'];
    }
}
