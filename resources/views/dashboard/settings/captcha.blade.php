@extends('layouts.panel')
@section('title',__('site.captcha'))
@section('width','panel-wide')
@section('content')
<p>{{ __('site.captcha_intro') }}</p>
<section class="panel-card">
    <h2>{{ __('site.active_captcha') }}: {{ \App\Services\SiteIntegrations::CAPTCHA[$active] ?? __('site.disabled') }}</h2>
    @if($active!=='none')
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.captcha.policy') }}">@csrf @method('PUT')
            <input type="hidden" name="provider" value="none">
            <label for="captcha-disable-password">{{ __('ui.current_password') }}</label>
            <input id="captcha-disable-password" name="current_password" type="password" required autocomplete="current-password">
            <button class="ai-secondary" type="submit">{{ __('site.disable') }}</button>
        </form>
    @endif
</section>
@foreach(\App\Services\SiteIntegrations::CAPTCHA as $slot=>$label)
@php($setting=$slots[$slot])
<section class="panel-card">
    <h2>{{ $label }} · {{ $setting['configured'] ? __('site.configured') : __('site.not_configured') }}</h2>
    @if($active===$slot)
        <p>{{ __('site.disable_first') }}</p>
    @else
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.captcha.save',$slot) }}">@csrf @method('PUT')
            <label for="{{ $slot }}-site-key">{{ __('site.site_key') }}</label>
            <input id="{{ $slot }}-site-key" name="site_key" required maxlength="256" value="{{ $setting['site_key']??'' }}">
            <label for="{{ $slot }}-secret">{{ __('site.secret_key') }}</label>
            <input id="{{ $slot }}-secret" name="captcha_secret" type="password" autocomplete="new-password" maxlength="1024" placeholder="{{ __('site.keep_credentials') }}">
            <label class="panel-check"><input name="clear_key" type="checkbox" value="1"> {{ __('site.clear_credentials') }}</label>
            <label for="{{ $slot }}-password">{{ __('ui.current_password') }}</label>
            <input id="{{ $slot }}-password" name="current_password" type="password" required autocomplete="current-password">
            <button class="ai-send" type="submit">{{ __('site.save') }}</button>
        </form>
        @if($setting['configured'])
            <a class="ai-send panel-link" href="{{ route('dashboard.settings.captcha.activate',$slot) }}">{{ __('site.activation_test') }}</a>
        @endif
    @endif
</section>
@endforeach
@endsection
