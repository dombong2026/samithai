@extends('layouts.auth')
@section('title',__('ui.recover'))
@section('content')
@if(!\App\Support\MailDelivery::permitted())<p class="panel-notice" role="status">{{ __('ui.email_unavailable') }} <a href="{{ route('contact.show') }}">{{ __('public_site.contact') }}</a></p>@endif
<form class="panel-form" method="post" action="{{ route('password.email') }}">@csrf
    <x-auth-field id="email" type="email" icon="mail" :label="__('ui.email')" :value="old('email')" required maxlength="190" autocomplete="email"/>
    @include('components.auth-captcha')
    <button class="ai-send" type="submit">{{ __('ui.send_link') }}</button>
</form>
<a class="auth-alternate" href="{{ route('login') }}">{{ __('ui.login') }}</a>
@endsection
