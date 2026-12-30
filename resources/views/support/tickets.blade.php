@extends('layouts.panel')
@section('title',__('ui.tickets'))
@section('width','panel-wide')
@section('content')
@if($admin)<div class="panel-card"><a class="ai-secondary panel-link" href="{{ route('dashboard.contact.index') }}"><x-nav-icon name="mail"/> {{ __('public_site.contact_inbox') }}</a></div>@endif
@if(!$admin)<section class="panel-card"><form class="panel-form" method="post" action="{{ route('support.store') }}">@csrf
<label for="subject">{{ __('ui.subject') }}</label><input id="subject" name="subject" maxlength="160" required value="{{ old('subject') }}">
<label for="body">{{ __('ui.message') }}</label><textarea id="body" name="body" minlength="10" maxlength="10000" rows="4" required>{{ old('body') }}</textarea>
<button class="ai-send" type="submit">{{ __('ui.submit') }}</button></form></section>@endif
<div class="panel-card panel-table"><table><thead><tr><th>{{ __('ui.subject') }}</th><th>{{ __('site.status') }}</th><th>{{ __('ui.message') }}</th>@if($admin)<th>{{ __('ui.name') }}</th>@endif<th>{{ __('console.actions') }}</th></tr></thead><tbody>
@forelse($tickets as $ticket)
<tr><td><a href="{{ route('support.show',$ticket) }}">{{ $ticket->subject }}</a></td><td>{{ __('ui.'.$ticket->status) }}</td><td>{{ $ticket->messages_count }}</td>@if($admin)<td>{{ $ticket->user->name }}</td>@endif
<td><x-row-actions><a href="{{ route('support.show',$ticket) }}">{{ __('console.open') }}</a>
@if($ticket->status==='open'||$admin)<form method="post" action="{{ route('support.status',$ticket) }}" data-confirm="{{ __('console.status_confirm') }}">@csrf<input type="hidden" name="status" value="{{ $ticket->status==='open'?'closed':'open' }}"><button type="submit" class="ai-secondary">{{ __($ticket->status==='open'?'ui.close':'ui.reopen') }}</button></form>@endif
</x-row-actions></td></tr>
@empty<tr><td colspan="{{ $admin?5:4 }}">{{ __('ui.no_tickets') }}</td></tr>@endforelse
</tbody></table></div>{{ $tickets->links('pagination.ai') }}
@endsection
