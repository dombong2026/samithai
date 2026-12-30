@extends('layouts.panel')
@section('title',__('site.revision').' '.$snapshot['revision'])
@section('content')
<a href="{{ route('dashboard.content.edit',[$kind,$item->id]) }}">{{ __('site.edit') }}</a>
<section class="panel-card">
<h2>{{ $snapshot['title'] }}</h2>
<p>{{ $snapshot['locale'] }} · {{ $snapshot['published_at'] }}</p>
@if(!empty($snapshot['effective_date']))<p>{{ __('site.effective_date') }}: {{ $snapshot['effective_date'] }}</p>@endif
@if(!empty($snapshot['jurisdiction']))<p>{{ __('site.jurisdiction') }}: {{ $snapshot['jurisdiction'] }}</p>@endif
<p>{{ $snapshot['summary']??'' }}</p>
<div class="panel-message">{{ $snapshot['body'] }}</div>
</section>
@endsection
