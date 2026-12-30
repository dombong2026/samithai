@extends('layouts.auth')
@section('title',__('ui.reset'))
@section('content')
<form class="panel-form" method="post" action="{{ route('password.update') }}">@csrf
<input type="hidden" name="token" value="{{ $token }}">
<label for="email">{{ __('ui.email') }}</label><input name="email" id="email" type="email" required value="{{ old('email',$email) }}" autocomplete="email">
<label for="password">{{ __('ui.new_password') }}</label><input name="password" id="password" type="password" required minlength="{{ \App\Services\PlatformSettings::passwordMin(12) }}" autocomplete="new-password">
<label for="password_confirmation">{{ __('ui.confirm_password') }}</label><input name="password_confirmation" id="password_confirmation" type="password" required minlength="{{ \App\Services\PlatformSettings::passwordMin(12) }}" autocomplete="new-password">
@include('components.auth-captcha')
<button class="ai-send" type="submit">{{ __('ui.reset') }}</button></form>
@endsection
