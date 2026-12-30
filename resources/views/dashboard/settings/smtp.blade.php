@extends('layouts.panel')
@section('title',__('smtp.title'))
@section('width','panel-wide')
@section('content')
@php
    $active=!empty($settings['enabled']);
    $configured=!empty($settings['configured']);
    $test=$settings['test_result']??null;
    $state=$active?'connected':(!$configured?'unconfigured':($test===null?'untested':(!empty($test['ok'])?'connected':'failed')));
    $oldString=static fn($field,$default)=>is_string(old($field))?old($field):$default;
@endphp
<p class="storage-intro">{{ __('smtp.intro') }}</p>
<section class="panel-card storage-card" id="smtp-status">
    <div class="storage-card-top">
        <span class="storage-provider-icon"><x-nav-icon name="mail"/></span>
        <h2>{{ __('smtp.status') }}</h2>
    </div>
    <span class="storage-state storage-state-{{ $state }}"><span aria-hidden="true"></span>{{ $active?__('smtp.active'):(!$configured?__('smtp.unconfigured'):(!$test?__('smtp.untested'):(!empty($test['ok'])?__('smtp.test_passed'):__('smtp.test_failed_status')))) }}</span>
    <dl class="storage-meta">
        <div><dt>{{ __('smtp.delivery') }}</dt><dd>{{ $active?__('smtp.dashboard_mail'):($serverPermitted?__('smtp.server_mail'):__('site.disabled')) }}</dd></div>
        @if($configured)
        <div><dt>{{ __('smtp.host') }}</dt><dd>{{ $settings['host']??'—' }}:{{ $settings['port']??'—' }}</dd></div>
        <div><dt>{{ __('smtp.sender') }}</dt><dd>{{ $settings['from_address']??'—' }}</dd></div>
        @endif
        @if(is_string($test['checked_at']??null))
        <div><dt>{{ __('site.last_test') }} (UTC)</dt><dd><time datetime="{{ $test['checked_at'] }}">{{ \Illuminate\Support\Carbon::parse($test['checked_at'])->utc()->format('Y-m-d H:i') }}</time></dd></div>
        @endif
    </dl>
</section>
@if(!$active)
<section class="panel-card storage-config" id="smtp-configuration" aria-labelledby="smtp-config-title">
    <h2 id="smtp-config-title">{{ __('smtp.configuration') }}</h2>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.smtp.save') }}" autocomplete="off">
        @csrf @method('PUT')
        <label for="smtp-host">{{ __('smtp.host') }}</label>
        <input id="smtp-host" name="smtp_host" maxlength="253" required placeholder="smtp.provider.com" value="{{ $oldString('smtp_host',$settings['host']??'') }}">
        <label for="smtp-encryption">{{ __('smtp.encryption') }}</label>
        <select id="smtp-encryption" name="smtp_encryption">
            <option value="starttls" @selected(old('smtp_encryption',$settings['encryption']??'starttls')==='starttls')>STARTTLS</option>
            <option value="tls" @selected(old('smtp_encryption',$settings['encryption']??'starttls')==='tls')>SSL/TLS</option>
        </select>
        <label for="smtp-port">{{ __('smtp.port') }}</label>
        <select id="smtp-port" name="smtp_port">
            <option value="587" @selected((int)old('smtp_port',$settings['port']??587)===587)>587 (STARTTLS)</option>
            <option value="465" @selected((int)old('smtp_port',$settings['port']??587)===465)>465 (SSL/TLS)</option>
            <option value="2525" @selected((int)old('smtp_port',$settings['port']??587)===2525)>2525 (STARTTLS)</option>
        </select>
        <label for="smtp-username">{{ __('smtp.username') }}</label>
        <input id="smtp-username" name="smtp_username" type="text" maxlength="320" autocomplete="off" @if(!$configured) required @endif placeholder="{{ $configured?__('site.keep_credentials'):__('smtp.username') }}">
        <label for="smtp-password">{{ __('smtp.password') }}</label>
        <input id="smtp-password" name="smtp_password" type="password" maxlength="2048" autocomplete="new-password" @if(!$configured) required @endif placeholder="{{ $configured?__('site.keep_credentials'):__('smtp.password') }}">
        <label for="smtp-from-address">{{ __('smtp.sender') }}</label>
        <input id="smtp-from-address" name="smtp_from_address" type="email" maxlength="190" required value="{{ $oldString('smtp_from_address',$settings['from_address']??'') }}">
        <label for="smtp-from-name">{{ __('smtp.sender_name') }}</label>
        <input id="smtp-from-name" name="smtp_from_name" maxlength="100" required value="{{ $oldString('smtp_from_name',$settings['from_name']??'Samith AI') }}">
        <p class="panel-hint">{{ __('smtp.secure_hint') }}</p>
        <label for="smtp-save-password">{{ __('ui.current_password') }}</label>
        <input id="smtp-save-password" name="current_password" type="password" required autocomplete="current-password">
        <button class="ai-send" type="submit">{{ __('smtp.save') }}</button>
    </form>
</section>
@if($configured)
<section class="panel-card storage-config" id="smtp-test">
    <h2>{{ __('smtp.test') }}</h2>
    <p class="panel-hint">{{ __('smtp.test_hint') }}</p>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.smtp.test') }}">@csrf
        <label for="smtp-test-password">{{ __('ui.current_password') }}</label>
        <input id="smtp-test-password" type="password" name="current_password" required autocomplete="current-password">
        <button class="ai-secondary" type="submit"><x-nav-icon name="send"/> {{ __('smtp.send_test') }}</button>
    </form>
</section>
@if($canActivate)
<section class="panel-card storage-config" id="smtp-activation">
    <h2>{{ __('smtp.activate') }}</h2>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.smtp.activate') }}">@csrf @method('PUT')
        <label class="panel-check"><input type="checkbox" name="received" value="1" required>{{ __('smtp.received') }}</label>
        <label for="smtp-activate-password">{{ __('ui.current_password') }}</label>
        <input id="smtp-activate-password" type="password" name="current_password" required autocomplete="current-password">
        <button class="ai-send" type="submit">{{ __('smtp.activate') }}</button>
    </form>
</section>
@endif
<section class="panel-card storage-config">
    <details><summary>{{ __('smtp.clear') }}</summary>
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.smtp.clear') }}">@csrf @method('DELETE')
            <label class="panel-check"><input type="checkbox" name="confirm_clear" value="1" required>{{ __('smtp.confirm_clear') }}</label>
            <label for="smtp-clear-password">{{ __('ui.current_password') }}</label>
            <input id="smtp-clear-password" type="password" name="current_password" required autocomplete="current-password">
            <button class="ai-secondary" type="submit">{{ __('smtp.clear') }}</button>
        </form>
    </details>
</section>
@endif
@else
<section class="panel-card storage-config">
    <h2>{{ __('smtp.disable') }}</h2>
    <p class="panel-hint">{{ __('smtp.disable_hint') }}</p>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.smtp.disable') }}">@csrf @method('PUT')
        <label for="smtp-disable-password">{{ __('ui.current_password') }}</label>
        <input id="smtp-disable-password" type="password" name="current_password" required autocomplete="current-password">
        <button class="ai-secondary" type="submit">{{ __('smtp.disable') }}</button>
    </form>
</section>
@endif
@endsection
