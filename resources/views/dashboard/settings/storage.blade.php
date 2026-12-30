@extends('layouts.panel')
@section('title',__('site.storage'))
@section('width','panel-wide')
@section('content')
<p>{{ __('site.storage_intro') }}</p>
@foreach(\App\Services\SiteIntegrations::STORAGE as $slot=>$label)
@php($setting=$slots[$slot])
<section class="panel-card">
    <h2>{{ $label }} · {{ $setting['configured'] ? __('site.configured') : __('site.not_configured') }}</h2>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.storage.save',$slot) }}">
        @csrf @method('PUT')
        <label for="{{ $slot }}-bucket">{{ __('site.bucket') }}</label>
        <input id="{{ $slot }}-bucket" name="bucket" required maxlength="63" value="{{ $setting['bucket']??'' }}">
        @if($slot==='r2')
            <label for="r2-account">{{ __('site.account_id') }}</label>
            <input id="r2-account" name="account_id" required maxlength="32" value="{{ $setting['account_id']??'' }}">
        @else
            <label for="{{ $slot }}-region">{{ __('site.region') }}</label>
            <input id="{{ $slot }}-region" name="region" required maxlength="32" value="{{ $setting['region']??($slot==='gcs'?'auto':'us-east-1') }}">
        @endif
        <label for="{{ $slot }}-access">{{ __('site.access_key') }}</label>
        <input id="{{ $slot }}-access" name="storage_access_key" type="password" autocomplete="new-password" maxlength="256" placeholder="{{ __('site.keep_credentials') }}">
        <label for="{{ $slot }}-secret">{{ __('site.secret_key') }}</label>
        <input id="{{ $slot }}-secret" name="storage_secret" type="password" autocomplete="new-password" maxlength="1024" placeholder="{{ __('site.keep_credentials') }}">
        <label class="panel-check"><input name="clear_key" type="checkbox" value="1"> {{ __('site.clear_credentials') }}</label>
        <label for="{{ $slot }}-password">{{ __('ui.current_password') }}</label>
        <input id="{{ $slot }}-password" name="current_password" type="password" required autocomplete="current-password">
        <button class="ai-send" type="submit">{{ __('site.save') }}</button>
    </form>
    @if($setting['configured'])
        <form class="panel-form" method="post" action="{{ route('dashboard.settings.storage.test',$slot) }}">@csrf
            <p class="panel-hint">{{ __('site.probe_notice') }}</p>
            <label for="{{ $slot }}-test-password">{{ __('ui.current_password') }}</label>
            <input id="{{ $slot }}-test-password" name="current_password" type="password" required autocomplete="current-password">
            <button class="ai-secondary" type="submit">{{ __('site.test_storage') }}</button>
        </form>
    @endif
</section>
@endforeach
@endsection
