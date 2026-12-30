@extends('layouts.auth')
@section('title',__('ui.verify'))
@section('content')
@if(auth()->user()->hasVerifiedEmail())<p role="status">{{ __('ui.email_verified') }}</p>
@elseif(\App\Support\MailDelivery::permitted())
<p class="auth-alternate">{{ auth()->user()->email }}</p>
<form class="panel-form" method="post" action="{{ route('verification.send') }}">@csrf<button class="ai-send" type="submit">{{ __('ui.verification_sent') }}</button></form>
@else<p class="panel-notice" role="status">{{ __('ui.email_unavailable') }} <a href="{{ route('contact.show') }}">{{ __('public_site.contact') }}</a></p>@endif
<a class="auth-alternate" href="{{ route('account.settings') }}">{{ __('ui.settings') }}</a>
@endsection
