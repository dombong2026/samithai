@extends('layouts.panel')
@section('title', __('providers.title'))
@section('width','panel-wide')
@section('content')
<div class="developer-portal">
<p>{{ __('providers.intro') }}</p>
<section class="panel-card">
    <h2>{{ __('providers.routing') }}</h2>
    <p class="panel-hint">{{ __('providers.cap_notice') }}</p>
    <p>{{ __('providers.used_today', ['used' => $used_today, 'limit' => $daily_limit]) }}</p>
    <form class="panel-form" action="{{ route('dashboard.ai-providers.policy') }}" method="post">
        @csrf @method('PUT')
        <label for="routing-enabled">{{ __('providers.routing') }}</label>
        <select id="routing-enabled" name="routing_enabled"><option value="0" @selected(!$routing_enabled)>{{ __('providers.off') }}</option><option value="1" @selected($routing_enabled)>{{ __('providers.on') }}</option></select>
        <label for="paid-enabled">{{ __('providers.paid') }}</label>
        <select id="paid-enabled" name="paid_enabled"><option value="0" @selected(!$paid_enabled)>{{ __('providers.free_only') }}</option><option value="1" @selected($paid_enabled)>{{ __('providers.mixed_auto') }}</option></select>
        <label for="daily-paid-limit">{{ __('providers.daily_limit') }}</label>
        <input id="daily-paid-limit" name="daily_paid_limit" type="number" min="0" max="500" value="{{ $daily_limit }}" required>
        <label class="panel-check"><input type="checkbox" name="billing_ack" value="1" @checked($billing_ack)>{{ __('providers.billing_ack') }}</label>
        <label for="policy-password">{{ __('ui.current_password') }}</label>
        <input id="policy-password" name="current_password" type="password" autocomplete="current-password" required>
        <button type="submit" class="ai-send">{{ __('providers.save') }}</button>
    </form>
</section>
@foreach(['free','paid'] as $tier)
<section aria-label="{{ __('providers.'.$tier) }}">
    <h2>{{ __('providers.'.$tier) }}</h2>
    <p class="panel-hint">{{ __('providers.'.$tier.'_notice') }}</p>
    <div class="panel-grid">
    @foreach($slots as $slot => $spec)
    @continue($spec['tier'] !== $tier)
    <details class="panel-card">
        <summary><strong>{{ $spec['label'] }}</strong> · {{ $spec['enabled'] ? __('providers.on') : __('providers.off') }} · {{ $spec['has_key'] ? __('providers.key_saved') : __('providers.no_key') }}</summary>
        <form class="panel-form" action="{{ route('dashboard.ai-providers.update', $slot) }}" method="post" autocomplete="off">
            @csrf @method('PUT')
            <label for="{{ $slot }}-key">{{ __('providers.api_key') }}</label>
            <input id="{{ $slot }}-key" name="api_key" type="password" autocomplete="new-password" spellcheck="false" maxlength="4096" placeholder="{{ __('providers.keep_key') }}">
            @if($spec['environment_key'])<span class="panel-hint">{{ __('providers.env_key') }}</span>@endif
            <label class="panel-check"><input type="checkbox" name="clear_key" value="1">{{ __('providers.clear_key') }}</label>
            <label for="{{ $slot }}-model">{{ __('providers.model') }}</label>
            <select id="{{ $slot }}-model" name="model" required>
                @foreach($spec['models'] as $model)<option value="{{ $model }}" @selected($spec['model'] === $model)>{{ $model }}</option>@endforeach
            </select>
            @if(!empty($spec['account']))
            <label for="{{ $slot }}-account">{{ __('providers.account_id') }}</label>
            <input id="{{ $slot }}-account" name="account_id" pattern="[a-fA-F0-9]{32}" maxlength="32" value="{{ $spec['account_id'] }}" required>
            @endif
            <label for="{{ $slot }}-verified">{{ __('providers.verified') }}</label>
            <select id="{{ $slot }}-verified" name="verified"><option value="0" @selected(!$spec['verified'])>{{ __('providers.no') }}</option><option value="1" @selected($spec['verified'])>{{ __('providers.yes') }}</option></select>
            <label for="{{ $slot }}-enabled">{{ __('providers.status') }}</label>
            <select id="{{ $slot }}-enabled" name="enabled"><option value="0" @selected(!$spec['enabled'])>{{ __('providers.off') }}</option><option value="1" @selected($spec['enabled'])>{{ __('providers.on') }}</option></select>
            <label for="{{ $slot }}-password">{{ __('ui.current_password') }}</label>
            <input id="{{ $slot }}-password" name="current_password" type="password" autocomplete="current-password" required>
            <button type="submit" class="ai-send">{{ __('providers.save') }}</button>
        </form>
    </details>
    @endforeach
    </div>
</section>
@endforeach
</div>
@endsection
