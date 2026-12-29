<?php

namespace App\Services;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class AiProviderSettings
{
    public const TABLE = 'ai_provider_settings';
    public const POLICY = 'policy';

    public function catalog(): array
    {
        return config('ai_providers.slots', []);
    }

    private function row(string $slot): ?object
    {
        if (!Schema::hasTable(self::TABLE)) {
            return null;
        }
        return DB::table(self::TABLE)->where('slot', $slot)->first();
    }

    public function routingEnabled(): bool
    {
        $policy = $this->row(self::POLICY);
        return $policy === null ? config('services.free_ai_router_enabled') === true : (bool) $policy->enabled;
    }

    public function paidEnabled(): bool
    {
        $policy = $this->row(self::POLICY);
        return $policy !== null && (bool) $policy->enabled && (bool) $policy->paid_enabled
            && (int) $policy->daily_paid_limit > 0;
    }

    public function paidAvailable(): bool
    {
        $policy = $this->row(self::POLICY);
        return $policy !== null && (bool) $policy->enabled && (bool) $policy->paid_enabled
            && (int) $policy->daily_paid_limit > 0
            && ($policy->budget_date !== now('UTC')->toDateString() || (int) $policy->budget_used < (int) $policy->daily_paid_limit);
    }

    private function decrypted(?string $ciphertext): ?string
    {
        if (!$ciphertext) {
            return null;
        }
        try {
            return Crypt::decryptString($ciphertext);
        } catch (DecryptException) {
            return null;
        }
    }

    /** Only this internal inference method returns decrypted credentials. */
    public function providers(): array
    {
        $legacy = config('services.free_ai_providers', []);
        $rows = Schema::hasTable(self::TABLE) ? DB::table(self::TABLE)->where('slot', '!=', self::POLICY)->get()->keyBy('slot') : collect();
        $providers = [];
        foreach ($this->catalog() as $name => $spec) {
            $record = $rows->get($name);
            if ($record === null) {
                if ($spec['tier'] === 'free' && isset($legacy[$name])) {
                    $providers[$name] = $legacy[$name] + ['tier' => 'free'];
                }
                continue;
            }
            $url = $spec['url'];
            if (!empty($spec['account']) && preg_match('/^[a-f0-9]{32}$/iD', (string) $record->account_id)) {
                $url = 'https://api.cloudflare.com/client/v4/accounts/'.$record->account_id.'/ai/v1/chat/completions';
            }
            $providers[$name] = [
                'url' => $url, 'key' => $record->enabled ? $this->decrypted($record->credential) : null,
                'model' => $record->model, 'label' => $spec['label'], 'tier' => $spec['tier'],
                'free_verified' => (bool) $record->verified && $spec['tier'] === 'free',
                'billing_verified' => (bool) $record->verified && $spec['tier'] === 'paid',
            ];
        }
        if (isset($legacy['private_server'])) {
            // Keep the established local fallback behavior, ahead of paid slots.
            $local = ['private_server' => $legacy['private_server'] + ['tier' => 'local']];
            $free = array_filter($providers, static fn ($p) => $p['tier'] === 'free');
            $paid = array_filter($providers, static fn ($p) => $p['tier'] === 'paid');
            return $free + $local + $paid;
        }
        return $providers;
    }

    /** Dashboard receives only safe metadata; no ciphertext, decrypted key or key prefix. */
    public function dashboard(): array
    {
        $policy = $this->row(self::POLICY);
        $rows = Schema::hasTable(self::TABLE) ? DB::table(self::TABLE)->where('slot', '!=', self::POLICY)->get()->keyBy('slot') : collect();
        $legacy = config('services.free_ai_providers', []);
        $slots = [];
        foreach ($this->catalog() as $name => $spec) {
            $row = $rows->get($name);
            $env = $spec['tier'] === 'free' ? ($legacy[$name] ?? []) : [];
            $model = $row?->model ?? $env['model'] ?? $spec['models'][0];
            $account = $row?->account_id;
            if ($row === null && !empty($spec['account']) && preg_match('~/accounts/([a-f0-9]{32})/ai/v1/chat/completions$~iD', (string) ($env['url'] ?? ''), $m)) {
                $account = $m[1];
            }
            $slots[$name] = $spec + [
                'model' => $model, 'account_id' => $account,
                'enabled' => $row === null ? !empty($env['key']) && ($env['free_verified'] ?? false) === true : (bool) $row->enabled,
                'verified' => $row === null ? ($env['free_verified'] ?? false) === true : (bool) $row->verified,
                'has_key' => $row === null ? !empty($env['key']) : !empty($row->credential),
                'environment_key' => $row === null && !empty($env['key']),
            ];
        }
        return ['slots' => $slots, 'routing_enabled' => $this->routingEnabled(), 'paid_enabled' => $this->paidEnabled(),
            'daily_limit' => (int) ($policy?->daily_paid_limit ?? 0),
            'billing_ack' => (bool) ($policy?->verified ?? false),
            'used_today' => $policy?->budget_date === now('UTC')->toDateString() ? (int) $policy->budget_used : 0];
    }

    /** Reserve an attempt, not a successful reply. UTC daily cap is never reset by editing settings. */
    public function reservePaid(string $slot, string $key, string $model): bool
    {
        return DB::transaction(function () use ($slot, $key, $model): bool {
            $policy = DB::table(self::TABLE)->where('slot', self::POLICY)->lockForUpdate()->first();
            if (!$policy || !$policy->enabled || !$policy->paid_enabled || (int) $policy->daily_paid_limit < 1) {
                return false;
            }
            $record = DB::table(self::TABLE)->where('slot', $slot)->lockForUpdate()->first();
            if (!$record || !$record->enabled || !$record->verified || !$record->credential || $record->model !== $model
                || !hash_equals($key, $this->decrypted($record->credential) ?? '')) {
                return false;
            }
            $today = now('UTC')->toDateString();
            $used = $policy->budget_date === $today ? (int) $policy->budget_used : 0;
            if ($used >= (int) $policy->daily_paid_limit) {
                return false;
            }
            DB::table(self::TABLE)->where('slot', self::POLICY)->update(['budget_date' => $today, 'budget_used' => $used + 1, 'updated_at' => now()]);
            return true;
        });
    }

    /**
     * Serialize all policy/credential writes with paid reservations using the
     * same policy row. The caller already confirmed their current password.
     */
    public function savePolicy(bool $enabled, bool $paid, int $limit, bool $billingAck): void
    {
        DB::transaction(function () use ($enabled, $paid, $limit, $billingAck): void {
            $this->ensurePolicy();
            DB::table(self::TABLE)->where('slot', self::POLICY)->lockForUpdate()->first();
            DB::table(self::TABLE)->where('slot', self::POLICY)->update([
                'enabled' => $enabled, 'paid_enabled' => $enabled && $paid && $billingAck && $limit > 0,
                'verified' => $billingAck,
                'daily_paid_limit' => $limit, 'updated_at' => now(),
            ]);
        });
    }

    private function ensurePolicy(): void
    {
        DB::table(self::TABLE)->insertOrIgnore(['slot' => self::POLICY, 'enabled' => config('services.free_ai_router_enabled') === true,
            'created_at' => now(), 'updated_at' => now()]);
    }

    public function saveProvider(string $slot, array $data): void
    {
        DB::transaction(function () use ($slot, $data): void {
            $this->ensurePolicy();
            DB::table(self::TABLE)->where('slot', self::POLICY)->lockForUpdate()->first();
            $old = DB::table(self::TABLE)->where('slot', $slot)->lockForUpdate()->first();
            $legacy = config('services.free_ai_providers', []);
            $ciphertext = $old?->credential;
            if ($old === null && !empty($legacy[$slot]['key'])) {
                $ciphertext = Crypt::encryptString($legacy[$slot]['key']);
            }
            if ($data['clear_key'] ?? false) {
                $ciphertext = null;
            } elseif (isset($data['api_key'])) {
                $key = trim($data['api_key']);
                $ciphertext = Crypt::encryptString($key);
            }
            if ($ciphertext) {
                $paired = str_ends_with($slot, '_paid') ? substr($slot, 0, -5) : $slot.'_paid';
                $other = DB::table(self::TABLE)->where('slot', $paired)->first();
                $otherKey = $other === null ? ($legacy[$paired]['key'] ?? null) : $this->decrypted($other->credential);
                $candidate = $this->decrypted($ciphertext);
                if ($otherKey !== null && $candidate !== null && hash_equals($otherKey, $candidate)) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['api_key' => __('providers.distinct_keys')]);
                }
            }
            if (($data['enabled'] ?? false) && (!$ciphertext || !$this->decrypted($ciphertext) || !($data['verified'] ?? false))) {
                throw \Illuminate\Validation\ValidationException::withMessages(['enabled' => __('providers.verify_before_enable')]);
            }
            $values = ['enabled' => (bool) ($data['enabled'] ?? false), 'verified' => (bool) ($data['verified'] ?? false),
                'credential' => $ciphertext, 'model' => $data['model'], 'account_id' => $data['account_id'] ?? null, 'updated_at' => now()];
            if ($old === null) {
                DB::table(self::TABLE)->insert(['slot' => $slot, 'created_at' => now(), ...$values]);
            } else {
                DB::table(self::TABLE)->where('slot', $slot)->update($values);
            }
        });
    }
}
