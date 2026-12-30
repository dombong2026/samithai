@extends('layouts.panel')
@section('title',__('public_site.contact_inbox'))
@section('width','panel-wide')
@section('content')
<a href="{{ route('dashboard.contact.index') }}" class="panel-link">{{ __('public_site.contact_inbox') }}</a>
<section class="panel-card">
    <h2>{{ $message->subject }}</h2>
    <p>{{ __('ui.name') }}: {{ $message->name }}</p>
    <p>{{ __('ui.email') }}: <a href="mailto:{{ rawurlencode($message->email) }}">{{ $message->email }}</a></p>
    <p class="panel-hint">{{ $message->created_at->format('Y-m-d H:i') }} · {{ __('public_site.contact_'.$message->status) }}</p>
    <div class="panel-message">{{ $message->body }}</div>
    <form class="panel-form" action="{{ route('dashboard.contact.status',$message) }}" method="post" data-confirm="{{ __('console.status_confirm') }}">@csrf @method('PUT')
        <button class="ai-send" type="submit" name="status" value="{{ $message->status==='new'?'handled':'new' }}">{{ $message->status==='new'?__('public_site.contact_mark_handled'):__('public_site.contact_mark_new') }}</button>
    </form>
</section>
@endsection
