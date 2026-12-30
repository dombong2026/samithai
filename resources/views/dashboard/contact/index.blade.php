@extends('layouts.panel')
@section('title',__('public_site.contact_inbox'))
@section('width','panel-wide')
@section('content')
<a href="{{ route('dashboard.support') }}" class="panel-link">{{ __('ui.tickets') }}</a>
<form class="panel-form" method="get" action="{{ route('dashboard.contact.index') }}">
    <label for="contact-status">{{ __('public_site.contact_status') }}</label>
    <div class="panel-form-row"><select id="contact-status" name="status"><option value="">{{ __('public_site.contact_all') }}</option>
        @foreach(['new','handled'] as $status)<option value="{{ $status }}" @selected(request('status')===$status)>{{ __('public_site.contact_'.$status) }}</option>@endforeach
    </select><button class="ai-secondary" type="submit">{{ __('public_site.filter') }}</button></div>
</form>
<div class="panel-card panel-table"><table><thead><tr><th>{{ __('ui.subject') }}</th><th>{{ __('ui.name') }}</th><th>{{ __('public_site.contact_status') }}</th><th>{{ __('site.updated') }}</th><th>{{ __('console.actions') }}</th></tr></thead><tbody>
@forelse($messages as $message)
<tr><td><a href="{{ route('dashboard.contact.show',$message) }}">{{ $message->subject }}</a></td><td>{{ $message->name }}</td><td>{{ __('public_site.contact_'.$message->status) }}</td><td>{{ $message->created_at->format('Y-m-d H:i') }}</td><td><x-row-actions>
<a href="{{ route('dashboard.contact.show',$message) }}">{{ __('console.open') }}</a>
<form method="post" action="{{ route('dashboard.contact.status',$message) }}" data-confirm="{{ __('console.status_confirm') }}">@csrf @method('PUT')
<button class="ai-secondary" type="submit" name="status" value="{{ $message->status==='new'?'handled':'new' }}">{{ $message->status==='new'?__('public_site.contact_mark_handled'):__('public_site.contact_mark_new') }}</button>
</form></x-row-actions></td></tr>
@empty<tr><td colspan="5">{{ __('public_site.contact_empty') }}</td></tr>@endforelse
</tbody></table></div>
{{ $messages->links('pagination.ai') }}
@endsection
