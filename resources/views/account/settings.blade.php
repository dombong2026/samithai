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
<label for="password">{{ __('ui.new_password') }}</label><input id="password" name="password" type="password" required minlength="{{ \App\Services\PlatformSettings::passwordMin() }}" autocomplete="new-password">
<label for="password_confirmation">{{ __('ui.confirm_password') }}</label><input id="password_confirmation" name="password_confirmation" type="password" required minlength="{{ \App\Services\PlatformSettings::passwordMin() }}" autocomplete="new-password">
<button class="ai-send" type="submit">{{ __('ui.change_password') }}</button></form></section>
@php($linked=DB::table('social_identities')->where('user_id',auth()->id())->pluck('provider')->all())
@php($available=\App\Services\SocialOAuth::available())
@if($linked || $available)
<section class="panel-card" id="account-social"><h2>{{ __('platform.social-auth') }}</h2><p>{{ __('platform.social_link_hint') }}</p>
@foreach(\App\Services\SocialOAuth::PROVIDERS as $provider=>$label)
@if(in_array($provider,$linked,true) || isset($available[$provider]))
<form class="panel-form" method="post" action="{{ in_array($provider,$linked,true)?route('social.unlink',$provider):route('social.link') }}">@csrf
@if(in_array($provider,$linked,true))@method('DELETE')@else<input type="hidden" name="provider" value="{{ $provider }}">@endif
<label for="social-pw-{{ $provider }}">{{ $label }} · {{ __('ui.current_password') }}</label><input id="social-pw-{{ $provider }}" name="current_password" type="password" required autocomplete="current-password">
<button class="ai-secondary" type="submit">{{ in_array($provider,$linked,true)?__('platform.unlink_provider',['provider'=>$label]):__('platform.link_provider',['provider'=>$label]) }}</button>
</form>
@endif
@endforeach
</section>
@endif
</div>
@endsection
