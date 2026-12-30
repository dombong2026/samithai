@extends('layouts.panel')
@section('title',\App\Services\SiteIntegrations::CAPTCHA[$slot])
@section('content')
<a href="{{ route('dashboard.settings.captcha') }}">{{ __('site.captcha') }}</a>
<section class="panel-card">
    <p>{{ __('site.activation_test') }}</p>
    <form class="panel-form" method="post" action="{{ route('dashboard.settings.captcha.policy') }}">@csrf @method('PUT')
        <input type="hidden" name="provider" value="{{ $slot }}">
        @include('components.auth-captcha',['challenge'=>['provider'=>$slot,...$setting]])
        <label for="captcha-activate-password">{{ __('ui.current_password') }}</label>
        <input id="captcha-activate-password" name="current_password" type="password" required autocomplete="current-password">
        <button class="ai-send" type="submit">{{ __('site.enable') }}</button>
    </form>
</section>
@endsection
