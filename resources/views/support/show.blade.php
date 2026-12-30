@extends('layouts.panel')
@section('title',__('ui.tickets'))
@section('width','panel-wide')
@section('content')
<h2>{{ $ticket->subject }}</h2>
<p>{{ __('ui.'.$ticket->status) }}</p>
@foreach($ticket->messages as $message)<article class="panel-card"><strong>{{ $message->user->name }}</strong><p class="panel-message">{{ $message->body }}</p></article>@endforeach
@if($ticket->status==='open')<form class="panel-form" method="post" action="{{ route('support.reply',$ticket) }}">@csrf<label for="body">{{ __('ui.reply') }}</label><textarea id="body" name="body" required minlength="2" maxlength="10000" rows="4">{{ old('body') }}</textarea><button class="ai-send">{{ __('ui.reply') }}</button></form>@endif
@if($ticket->status==='open'||auth()->user()->isAdmin())<form method="post" action="{{ route('support.status',$ticket) }}" data-confirm="{{ __('console.status_confirm') }}">@csrf<input type="hidden" name="status" value="{{ $ticket->status==='open'?'closed':'open' }}"><button class="ai-secondary">{{ __($ticket->status==='open'?'ui.close':'ui.reopen') }}</button></form>@endif
@endsection
