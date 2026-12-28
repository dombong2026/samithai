@extends('layouts.panel')
@section('title',__('ui.settings'))
@section('width','panel-wide')
@section('content')
<div class="panel-stack"><section class="panel-card" id="account-profile">
<h2>{{ __('ui.profile_details') }}</h2>
<form class="panel-form" method="post" action="{{ route('account.settings.update') }}">@csrf @method('PUT')
<label for="name">{{ __('ui.name') }}</label><input id="name" name="name" required maxlength="100" value="{{ old('name',auth()->user()->name) }}" autocomplete="name">
<label for="email">{{ __('ui.email') }}</label><input id="email" name="email" type="email" required value="{{ old('email',auth()->user()->email) }}" autocomplete="email">
<button class="ai-send" type="submit">{{ __('ui.save') }}</button></form>
<a href="{{ route('verification.notice') }}">{{ __('ui.verify') }}</a>
</section><section class="panel-card" id="account-security"><h2>{{ __('ui.change_password') }}</h2>
<form class="panel-form" method="post" action="{{ route('account.password.update') }}">@csrf @method('PUT')
<label for="current_password">{{ __('ui.current_password') }}</label><input id="current_password" name="current_password" type="password" required autocomplete="current-password">
<label for="password">{{ __('ui.new_password') }}</label><input id="password" name="password" type="password" required minlength="10" autocomplete="new-password">
<label for="password_confirmation">{{ __('ui.confirm_password') }}</label><input id="password_confirmation" name="password_confirmation" type="password" required minlength="10" autocomplete="new-password">
<button class="ai-send" type="submit">{{ __('ui.change_password') }}</button></form></section></div>
@endsection
