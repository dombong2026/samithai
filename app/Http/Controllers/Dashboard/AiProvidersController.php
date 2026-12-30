<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\AiProviderSettings;
use App\Support\AuditTrail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

final class AiProvidersController extends Controller
{
    private function admin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403);
        abort_if(\App\Services\PlatformSettings::emailVerification() && !$request->user()->hasVerifiedEmail(), 403);
    }

    public function index(Request $request, AiProviderSettings $settings): View
    {
        $this->admin($request);
        return view('dashboard.ai-providers', $settings->dashboard());
    }

    public function policy(Request $request, AiProviderSettings $settings): RedirectResponse
    {
        $this->admin($request);
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'routing_enabled' => ['required', 'boolean'],
            'paid_enabled' => ['required', 'boolean'],
            'daily_paid_limit' => ['required', 'integer', 'min:0', 'max:500'],
            'billing_ack' => ['sometimes', 'boolean'],
        ]);
        $paid = (bool) $data['paid_enabled'];
        $billingAck = (bool) ($data['billing_ack'] ?? false);
        if ($paid && (!(bool) $data['routing_enabled'] || $data['daily_paid_limit'] < 1 || !$billingAck)) {
            throw ValidationException::withMessages(['paid_enabled' => __('providers.paid_confirmation')]);
        }
        $settings->savePolicy((bool) $data['routing_enabled'], $paid, (int) $data['daily_paid_limit'], $billingAck);
        AuditTrail::record($request, 'ai.routing.policy.update', null, [
            'routing_enabled' => (bool) $data['routing_enabled'], 'paid_enabled' => $paid,
            'daily_paid_limit' => (int) $data['daily_paid_limit'], 'billing_ack' => $billingAck,
        ]);
        return back()->with('success', __('providers.saved'));
    }

    public function provider(Request $request, string $slot, AiProviderSettings $settings): RedirectResponse
    {
        $this->admin($request);
        $spec = $settings->catalog()[$slot] ?? null;
        abort_if($spec === null, 404);
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'enabled' => ['required', 'boolean'],
            'verified' => ['required', 'boolean'],
            'model' => ['required', 'string', Rule::in($spec['models'])],
            'account_id' => !empty($spec['account']) ? ['required', 'regex:/^[a-f0-9]{32}$/iD'] : ['prohibited'],
            'api_key' => ['nullable', 'string', 'min:8', 'max:4096', 'regex:/^[!-~]+$/D'],
            'clear_key' => ['sometimes', 'boolean'],
        ]);
        if (!empty($data['api_key']) && !empty($data['clear_key'])) {
            throw ValidationException::withMessages(['api_key' => __('providers.replace_or_clear')]);
        }
        $settings->saveProvider($slot, $data);
        Cache::forget('ai_provider_cooldown:'.$slot);
        AuditTrail::record($request, 'ai.provider.update', null, [
            'slot' => $slot, 'enabled' => (bool) $data['enabled'], 'verified' => (bool) $data['verified'],
            'model' => $data['model'], 'credential_changed' => !empty($data['api_key']) || !empty($data['clear_key']),
        ]);
        return back()->with('success', __('providers.saved'));
    }
}
