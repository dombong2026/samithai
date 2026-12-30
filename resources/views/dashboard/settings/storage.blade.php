@extends('layouts.panel')
@section('title',__('site.storage'))
@section('width','panel-wide')
@section('content')
<div class="storage-overview-heading">
    <p class="storage-intro">{{ __('site.storage_intro') }}</p>
    <a class="ai-secondary" href="{{ route('dashboard.settings.files.index') }}"><x-nav-icon name="pages"/> {{ __('site.files') }}</a>
</div>
<div class="storage-grid">
    @foreach(\App\Services\SiteIntegrations::STORAGE as $slot=>$label)
    @php
        $setting=$slots[$slot];
        $test=$setting['test_result']??null;
        $state=!$setting['configured']?'unconfigured':($test===null?'untested':(!empty($test['ok'])?'connected':'failed'));
    @endphp
    <section class="panel-card storage-card" data-storage-provider="{{ $slot }}" data-storage-state="{{ $state }}">
        <div class="storage-card-top">
            <span class="storage-provider-icon storage-provider-{{ $slot }}"><x-nav-icon name="cloud"/></span>
            <a class="ai-icon-button storage-gear" href="{{ route('dashboard.settings.storage',['configure'=>$slot]) }}#storage-config" aria-label="{{ __('site.configure_provider',['provider'=>$label]) }}" title="{{ __('site.configure_provider',['provider'=>$label]) }}" @if($selected===$slot) aria-current="page" @endif><x-nav-icon name="gear"/></a>
        </div>
        <h2>{{ $label }}</h2>
        <span class="storage-state storage-state-{{ $state }}"><span aria-hidden="true"></span>{{ __('site.storage_state_'.$state) }}</span>
        <dl class="storage-meta">
            <div><dt>{{ __('site.bucket') }}</dt><dd>{{ $setting['bucket']??'—' }}</dd></div>
            @if($test && isset($test['checked_at']))
                <div><dt>{{ __('site.last_test') }} (UTC)</dt><dd><time datetime="{{ $test['checked_at'] }}">{{ \Illuminate\Support\Carbon::parse($test['checked_at'])->utc()->format('Y-m-d H:i') }}</time></dd></div>
            @endif
        </dl>
        @if($state==='failed')
            <p class="storage-detail-error">{{ __('site.storage_error_'.($test['reason']??'unknown')) }} @if(($test['cleanup_confirmed']??null)===false) {{ __('site.storage_cleanup_warning') }} @endif</p>
        @endif
        @if($setting['configured'])
            <form method="post" action="{{ route('dashboard.settings.storage.test',$slot) }}" class="storage-test-form">@csrf
                <button class="ai-secondary" type="submit" aria-label="{{ __('site.test_provider',['provider'=>$label]) }}"><x-nav-icon name="refresh"/> {{ __('site.test_storage') }}</button>
            </form>
        @endif
    </section>
    @endforeach
</div>
<p class="panel-hint storage-probe-note">{{ __('site.probe_notice') }}</p>

@if($selected)
@php
    $setting=$slots[$selected];
    $oldString=static fn($field,$default)=>is_string(old($field))?old($field):$default;
@endphp
<section class="panel-card storage-config" id="storage-config" role="dialog" aria-modal="true" tabindex="-1" data-panel-dialog aria-labelledby="storage-config-title">
    <div class="storage-config-heading">
        <div>
            <a class="storage-back" href="{{ route('dashboard.settings.storage') }}">{{ __('site.all_storage') }}</a>
            <h2 id="storage-config-title">{{ __('site.configure_provider',['provider'=>\App\Services\SiteIntegrations::STORAGE[$selected]]) }}</h2>
        </div>
        <a class="ai-icon-button" href="{{ route('dashboard.settings.storage') }}" data-dialog-close aria-label="{{ __('site.dismiss') }}" title="{{ __('site.dismiss') }}"><x-nav-icon name="close"/></a>
    </div>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.storage.save',$selected) }}">
        @csrf @method('PUT')
        <label for="{{ $selected }}-bucket">{{ __('site.bucket') }}</label>
        <input id="{{ $selected }}-bucket" name="bucket" required maxlength="63" value="{{ $oldString('bucket',$setting['bucket']??'') }}">
        @if($selected==='r2')
            <label for="r2-account">{{ __('site.account_id') }}</label>
            <input id="r2-account" name="account_id" required maxlength="32" value="{{ $oldString('account_id',$setting['account_id']??'') }}">
        @else
            <label for="{{ $selected }}-region">{{ __('site.region') }}</label>
            <input id="{{ $selected }}-region" name="region" required maxlength="32" value="{{ $oldString('region',$setting['region']??($selected==='gcs'?'auto':'us-east-1')) }}">
        @endif
        <label for="{{ $selected }}-access">{{ __('site.access_key') }}</label>
        <input id="{{ $selected }}-access" name="storage_access_key" type="password" autocomplete="new-password" maxlength="256" placeholder="{{ __('site.keep_credentials') }}">
        <label for="{{ $selected }}-secret">{{ __('site.secret_key') }}</label>
        <input id="{{ $selected }}-secret" name="storage_secret" type="password" autocomplete="new-password" maxlength="1024" placeholder="{{ __('site.keep_credentials') }}">
        @if($setting['configured'])
            <label class="panel-check"><input name="clear_key" type="checkbox" value="1"> {{ __('site.clear_credentials') }}</label>
        @endif
        <div class="storage-config-actions">
            <button class="ai-send" type="submit">{{ __('site.save') }}</button>
            <a class="ai-secondary" href="{{ route('dashboard.settings.storage') }}">{{ __('site.cancel') }}</a>
        </div>
    </form>
</section>
@endif
@endsection
