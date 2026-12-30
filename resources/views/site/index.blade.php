@extends('site.layout')
@section('title',$kind==='policies'?__('site.manager_policies'):__('site.public_'.$kind))
@section('content')
<h1>{{ $kind==='policies'?__('site.manager_policies'):__('site.public_'.$kind) }}</h1>
@if($kind==='policies')
<form class="panel-form site-policy-search" method="get" action="{{ url()->current() }}">
<label for="policy-query">{{ __('platform.search_policies') }}</label><input id="policy-query" name="q" maxlength="100" value="{{ is_string(request('q'))?request('q'):'' }}">
<label for="policy-filter">{{ __('site.category') }}</label><select id="policy-filter" name="category"><option value="">{{ __('platform.all_categories') }}</option>@foreach(\App\Models\SiteContent::CATEGORIES as $category)<option value="{{ $category }}" @selected(request('category')===$category)>{{ __('site.category_'.$category) }}</option>@endforeach</select>
<button class="ai-send" type="submit">{{ __('platform.search_policies') }}</button></form>
@endif
<div class="panel-list site-index-list">
@forelse($items as $item)
    <a class="panel-card" href="{{ $item->publicUrl() }}">@if($item->kind==='posts' && $item->featured_media)<img class="site-index-thumbnail" src="{{ route('site.media',$item->id) }}" width="1920" height="1080" alt="" loading="lazy">@endif<strong>{{ $item->title }}</strong><span>{{ $item->summary }}</span>@if($item->kind==='policies' && $item->category)<span class="panel-hint">{{ __('site.category_'.$item->category) }} @if($item->effective_date) · {{ __('site.effective_date') }} {{ $item->effective_date->toDateString() }} @endif</span>@endif<span class="panel-hint">{{ $item->published_at->format('Y-m-d') }}</span></a>
@empty<p>{{ __('site.empty_live') }}</p>@endforelse
</div>
{{ $items->links('pagination::simple-bootstrap-5') }}
@endsection
