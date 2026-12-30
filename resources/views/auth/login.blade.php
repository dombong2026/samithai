@extends('layouts.auth')
@section('title',__('ui.login'))
@section('content')
@if(!\App\Services\PlatformSettings::auth('public_login'))<p role="status" class="panel-notice">{{ __('platform.admin_rescue') }}</p>@endif
<form class="panel-form" method="post" action="{{ route('login.submit') }}">@csrf
    <x-auth-field id="email" type="email" icon="mail" :label="__('ui.email')" :value="old('email')" required autocomplete="username"/>
    <x-auth-field id="password" type="password" icon="lock" :label="__('ui.password')" required autocomplete="current-password"/>
    <div class="panel-form-row auth-options"><label class="panel-check"><input name="remember" type="checkbox" value="1" @checked(old('remember'))> {{ __('ui.remember') }}</label>@if(\App\Services\PlatformSettings::recovery())<a href="{{ route('password.request') }}">{{ __('ui.forgot') }}</a>@endif</div>
    @include('components.auth-captcha')
    <button class="ai-send" type="submit">{{ __('ui.login') }}</button>
</form>
@if(\App\Services\PlatformSettings::auth('registration') && \App\Services\PlatformSettings::auth('public_login'))<p class="auth-alternate">{{ __('ui.no_account') }} <a href="{{ route('register') }}">{{ __('ui.register') }}</a></p>@endif
@include('components.social-login')
@endsection
