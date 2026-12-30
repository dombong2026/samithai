@extends('layouts.auth')
@section('title',__('ui.register'))
@section('content')
<form class="panel-form" method="post" action="{{ route('register.submit') }}">@csrf
    <x-auth-field id="name" icon="account" :label="__('ui.name')" :value="old('name')" required maxlength="100" autocomplete="name"/>
    <x-auth-field id="email" type="email" icon="mail" :label="__('ui.email')" :value="old('email')" required maxlength="190" autocomplete="email"/>
    <x-auth-field id="password" type="password" icon="lock" :label="__('ui.password')" required :minlength="\App\Services\PlatformSettings::passwordMin()" autocomplete="new-password" describedby="auth-password-rule"/>
    <x-auth-field id="password_confirmation" type="password" icon="lock" :label="__('ui.confirm_password')" required :minlength="\App\Services\PlatformSettings::passwordMin()" autocomplete="new-password"/>
    <p id="auth-password-rule" class="auth-field-help">{{ __('public_site.password_rule',['min'=>\App\Services\PlatformSettings::passwordMin()]) }}</p>
    @include('components.auth-captcha')
    <button class="ai-send" type="submit">{{ __('ui.register') }}</button>
</form>
<p class="auth-alternate">{{ __('ui.already_account') }} <a href="{{ route('login') }}">{{ __('ui.login') }}</a></p>
@include('components.social-login')
@endsection
