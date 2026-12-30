@extends('layouts.auth')
@section('title',__('ui.login'))
@section('content')
<p>{{ \App\Services\PlatformSettings::auth('public_login')?__('webui.login_intro'):__('platform.admin_rescue') }}</p>
<form class="panel-form" method="post" action="{{ route('login.submit') }}">@csrf
<label for="email">{{ __('ui.email') }}</label><input id="email" type="email" name="email" value="{{ old('email') }}" required autocomplete="username">
<label for="password">{{ __('ui.password') }}</label><input id="password" type="password" name="password" required autocomplete="current-password">
<div class="panel-form-row"><label class="panel-check"><input name="remember" type="checkbox" value="1"> {{ __('ui.remember') }}</label>@if(\App\Services\PlatformSettings::recovery())<a href="{{ route('password.request') }}">{{ __('ui.forgot') }}</a>@endif</div>
@include('components.auth-captcha')
<button class="ai-send" type="submit">{{ __('ui.login') }}</button></form>
@if(\App\Services\PlatformSettings::auth('registration') && \App\Services\PlatformSettings::auth('public_login'))<p>{{ __('ui.no_account') }} <a href="{{ route('register') }}">{{ __('ui.register') }}</a></p>@endif
@include('components.social-login')
@endsection
