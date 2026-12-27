<?php

namespace App\Support;

/** Retired product surface; compatibility mode is for isolated regression tests only. */
final class LegacyMarketplace
{
    public static function enabled(): bool
    {
        return app()->environment(['testing', 'ci-legacy']) && config('samith.legacy_marketplace_test_mode', false);
    }

    public static function retiredPage(string $key): bool
    {
        return !self::enabled() && in_array($key, ['shell', 'home', 'catalog', 'category', 'prompt', 'cart'], true);
    }
}
