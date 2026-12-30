@extends('layouts.panel')
@section('title',__('site.captcha'))
@section('width','panel-wide')
@section('content')
<p class="storage-intro">{{ __('site.captcha_intro') }}</p>
<section class="panel-card">
    <h2>{{ __('site.active_captcha') }}: {{ \App\Services\SiteIntegrations::CAPTCHA[$active] ?? __('site.disabled') }}</h2>
</section>
<div class="storage-grid">
    @foreach(\App\Services\SiteIntegrations::CAPTCHA as $slot=>$label)
    @php
        $setting=$slots[$slot];
        $test=$setting['test_result']??null;
        $state=$active===$slot?'connected':(!$setting['configured']?'unconfigured':($test?'connected':'untested'));
    @endphp
    <section class="panel-card storage-card" data-captcha-provider="{{ $slot }}" data-captcha-active="{{ $active===$slot?'true':'false' }}">
        <div class="storage-card-top">
            <span class="storage-provider-icon storage-provider-{{ $slot==='turnstile'?'r2':'gcs' }}"><x-nav-icon name="policies"/></span>
            <a class="ai-icon-button storage-gear" href="{{ route('dashboard.settings.captcha',['configure'=>$slot]) }}#captcha-config" aria-label="{{ __('site.configure_provider',['provider'=>$label]) }}" title="{{ __('site.configure_provider',['provider'=>$label]) }}" @if($selected===$slot) aria-current="page" @endif><x-nav-icon name="gear"/></a>
        </div>
        <h2>{{ $label }}</h2>
        <span class="storage-state storage-state-{{ $state }}"><span aria-hidden="true"></span>{{ __($active===$slot?'site.captcha_active':($state==='connected'?'site.captcha_verified':'site.storage_state_'.$state)) }}</span>
        <dl class="storage-meta">
            <div><dt>{{ __('site.status') }}</dt><dd>{{ $setting['configured']?__('site.configured'):__('site.not_configured') }}</dd></div>
            @if(isset($test['checked_at']))
            <div><dt>{{ __('site.last_test') }} (UTC)</dt><dd>{{ \Illuminate\Support\Carbon::parse($test['checked_at'])->utc()->format('Y-m-d H:i') }}</dd></div>
            @endif
        </dl>
        @if($setting['configured'])
        <div class="storage-config-actions">
            <a class="ai-secondary" href="{{ route('dashboard.settings.captcha.activate',[$slot,'intent'=>'test']) }}"><x-nav-icon name="refresh"/> {{ __('site.captcha_test') }}</a>
            @if($active!==$slot)
            <a class="ai-send panel-link" href="{{ route('dashboard.settings.captcha.activate',$slot) }}">{{ __('site.enable') }}</a>
            @endif
        </div>
        @endif
    </section>
    @endforeach
</div>
@if($selected)
@php($setting=$slots[$selected])
<section class="panel-card storage-config" id="captcha-config" role="dialog" aria-modal="true" tabindex="-1" data-panel-dialog aria-labelledby="captcha-config-title">
    <div class="storage-config-heading">
        <div><a class="storage-back" href="{{ route('dashboard.settings.captcha') }}">{{ __('site.captcha') }}</a>
        <h2 id="captcha-config-title">{{ __('site.configure_provider',['provider'=>\App\Services\SiteIntegrations::CAPTCHA[$selected]]) }}</h2></div>
        <a class="ai-icon-button" href="{{ route('dashboard.settings.captcha') }}" data-dialog-close aria-label="{{ __('site.dismiss') }}"><x-nav-icon name="close"/></a>
    </div>
    @if($active===$selected)
        <p>{{ __('site.disable_first') }}</p>
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.captcha.policy') }}">@csrf @method('PUT')
            <input type="hidden" name="provider" value="none">
            <label class="panel-check"><input type="checkbox" name="confirm_disable" value="1" required> {{ __('site.captcha_confirm_disable') }}</label>
            <button class="ai-secondary" type="submit">{{ __('site.disable') }}</button>
        </form>
    @else
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.captcha.save',$selected) }}" autocomplete="off">@csrf @method('PUT')
            <label for="{{ $selected }}-site-key">{{ __('site.site_key') }}</label>
            <input id="{{ $selected }}-site-key" name="site_key" required maxlength="256" autocomplete="off" value="{{ $setting['site_key']??'' }}">
            <label for="{{ $selected }}-secret">{{ __('site.secret_key') }}</label>
            <input id="{{ $selected }}-secret" name="captcha_secret" type="password" autocomplete="new-password" maxlength="1024" placeholder="{{ __('site.keep_credentials') }}">
            @if($setting['configured'])<label class="panel-check"><input name="clear_key" type="checkbox" value="1"> {{ __('site.clear_credentials') }}</label>@endif
            <div class="storage-config-actions"><button class="ai-send" type="submit">{{ __('site.save') }}</button><a class="ai-secondary" href="{{ route('dashboard.settings.captcha') }}">{{ __('site.cancel') }}</a></div>
        </form>
    @endif
</section>
@endif
@endsection
