@extends('layouts.auth')
@section('title',__('ui.reset'))
@section('content')
<form class="panel-form" method="post" action="{{ route('password.update') }}">@csrf
    <input type="hidden" name="token" value="{{ $token }}">
    <x-auth-field id="email" type="email" icon="mail" :label="__('ui.email')" :value="old('email',$email)" required maxlength="190" autocomplete="email"/>
    <x-auth-field id="password" type="password" icon="lock" :label="__('ui.new_password')" required :minlength="\App\Services\PlatformSettings::passwordMin(12)" autocomplete="new-password" describedby="auth-password-rule"/>
    <x-auth-field id="password_confirmation" type="password" icon="lock" :label="__('ui.confirm_password')" required :minlength="\App\Services\PlatformSettings::passwordMin(12)" autocomplete="new-password"/>
    <p id="auth-password-rule" class="auth-field-help">{{ __('public_site.password_rule',['min'=>\App\Services\PlatformSettings::passwordMin(12)]) }}</p>
    @include('components.auth-captcha')
    <button class="ai-send" type="submit">{{ __('ui.reset') }}</button>
</form>
@endsection
