@extends('site.layout')
@section('title',__('site.public_'.$kind))
@section('content')
<h1>{{ __('site.public_'.$kind) }}</h1>
<div class="panel-list">
@forelse($items as $item)
    <a class="panel-card" href="{{ route('site.show',[$item->locale,$item->kind,$item->slug]) }}"><strong>{{ $item->title }}</strong><span>{{ $item->summary }}</span><span class="panel-hint">{{ $item->published_at->format('Y-m-d') }}</span></a>
@empty<p>{{ __('site.empty_live') }}</p>@endforelse
</div>
{{ $items->links('pagination::simple-bootstrap-5') }}
@endsection
