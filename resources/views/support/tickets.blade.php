@extends('layouts.panel')
@section('title',__('ui.tickets'))
@section('width','panel-wide')
@section('content')
@if($admin)<div class="panel-card"><a class="ai-secondary panel-link" href="{{ route('dashboard.contact.index') }}"><x-nav-icon name="mail"/> {{ __('public_site.contact_inbox') }}</a></div>@endif
@if(!$admin)<section class="panel-card"><form class="panel-form" method="post" action="{{ route('support.store') }}">@csrf
<label for="subject">{{ __('ui.subject') }}</label><input id="subject" name="subject" maxlength="160" required value="{{ old('subject') }}">
<label for="body">{{ __('ui.message') }}</label><textarea id="body" name="body" minlength="10" maxlength="10000" rows="4" required>{{ old('body') }}</textarea>
<button class="ai-send" type="submit">{{ __('ui.submit') }}</button></form></section>@endif
<div class="panel-list">
@forelse($tickets as $ticket)<a href="{{ route('support.show',$ticket) }}" class="panel-card"><strong>{{ $ticket->subject }}</strong><span>{{ __('ui.'.$ticket->status) }} · {{ $ticket->messages_count }}</span>@if($admin)<span>{{ $ticket->user->name }}</span>@endif</a>
@empty<p>{{ __('ui.no_tickets') }}</p>@endforelse</div>{{ $tickets->links('pagination.ai') }}
@endsection
