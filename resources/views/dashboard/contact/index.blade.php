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
<div class="panel-list">
@forelse($messages as $message)
    <a class="panel-card" href="{{ route('dashboard.contact.show',$message) }}"><strong>{{ $message->subject }}</strong><span>{{ $message->name }} · {{ __('public_site.contact_'.$message->status) }} · {{ $message->created_at->format('Y-m-d H:i') }}</span></a>
@empty<p>{{ __('public_site.contact_empty') }}</p>@endforelse
</div>
{{ $messages->links('pagination.ai') }}
@endsection
