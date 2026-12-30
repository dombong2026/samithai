@extends('layouts.panel')
@section('title',__('ui.recover'))
@section('content')
@if(!\App\Support\MailDelivery::permitted())<p>{{ __('ui.email_unavailable') }}</p>@endif
<form class="panel-form" method="post" action="{{ route('password.email') }}">@csrf
<label for="email">{{ __('ui.email') }}</label><input name="email" id="email" type="email" required value="{{ old('email') }}" autocomplete="email">
@include('components.auth-captcha')
<button class="ai-send" type="submit">{{ __('ui.send_link') }}</button></form>
<a href="{{ route('login') }}">{{ __('ui.login') }}</a>
@endsection
