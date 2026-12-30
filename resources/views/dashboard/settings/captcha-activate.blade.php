@extends('layouts.panel')
@section('title',\App\Services\SiteIntegrations::CAPTCHA[$slot])
@section('content')
<a href="{{ route('dashboard.settings.captcha',['configure'=>$slot]) }}">{{ __('site.captcha') }}</a>
<section class="panel-card">
    <p>{{ __($intent==='test'?'site.captcha_test_hint':'site.activation_test') }}</p>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.captcha.policy') }}">@csrf @method('PUT')
        <input type="hidden" name="provider" value="{{ $slot }}">
        <input type="hidden" name="intent" value="{{ $intent }}">
        @include('components.auth-captcha',['challenge'=>['provider'=>$slot,...$setting]])
        <button class="ai-send" type="submit">{{ __($intent==='test'?'site.captcha_test':'site.enable') }}</button>
    </form>
</section>
@endsection
