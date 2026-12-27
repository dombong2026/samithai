@extends('layouts.panel')
@section('title',__('ui.verify'))
@section('content')
@if(auth()->user()->hasVerifiedEmail())<p>{{ __('ui.email_verified') }}</p>
@elseif(\App\Support\MailDelivery::permitted())<p>{{ auth()->user()->email }}</p><form method="post" action="{{ route('verification.send') }}">@csrf<button class="ai-send" type="submit">{{ __('ui.verification_sent') }}</button></form>
@else<p>{{ __('ui.email_unavailable') }}</p>@endif
<a href="{{ route('account.settings') }}">{{ __('ui.settings') }}</a>
@endsection
