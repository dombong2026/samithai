@extends('layouts.auth')
@section('title',__('ui.register'))
@section('content')
<p>{{ __('webui.register_intro') }}</p>
<form class="panel-form" method="post" action="{{ route('register.submit') }}">@csrf
<label for="name">{{ __('ui.name') }}</label><input name="name" id="name" required maxlength="100" value="{{ old('name') }}" autocomplete="name">
<label for="email">{{ __('ui.email') }}</label><input name="email" id="email" required type="email" maxlength="190" value="{{ old('email') }}" autocomplete="email">
<label for="password">{{ __('ui.password') }}</label><input name="password" id="password" required type="password" minlength="{{ \App\Services\PlatformSettings::passwordMin() }}" autocomplete="new-password">
<label for="password_confirmation">{{ __('ui.confirm_password') }}</label><input name="password_confirmation" id="password_confirmation" required type="password" minlength="{{ \App\Services\PlatformSettings::passwordMin() }}" autocomplete="new-password">
<p class="panel-hint">{{ __('ui.password_help') }}</p>@include('components.auth-captcha')
<button class="ai-send" type="submit">{{ __('ui.register') }}</button></form>
<p>{{ __('ui.already_account') }} <a href="{{ route('login') }}">{{ __('ui.login') }}</a></p>
@include('components.social-login')
@endsection
