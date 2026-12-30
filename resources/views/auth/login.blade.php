@extends('layouts.panel')
@section('title',__('ui.login'))
@section('content')
<p>{{ __('webui.login_intro') }}</p>
<form class="panel-form" method="post" action="{{ route('login.submit') }}">@csrf
<label for="email">{{ __('ui.email') }}</label><input id="email" type="email" name="email" value="{{ old('email') }}" required autocomplete="username">
<label for="password">{{ __('ui.password') }}</label><input id="password" type="password" name="password" required autocomplete="current-password">
<div class="panel-form-row"><label class="panel-check"><input name="remember" type="checkbox" value="1"> {{ __('ui.remember') }}</label><a href="{{ route('password.request') }}">{{ __('ui.forgot') }}</a></div>
@include('components.auth-captcha')
<button class="ai-send" type="submit">{{ __('ui.login') }}</button></form>
<p>{{ __('ui.no_account') }} <a href="{{ route('register') }}">{{ __('ui.register') }}</a></p>
@endsection
