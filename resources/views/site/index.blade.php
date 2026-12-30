@extends('site.layout')
@if($kind!=='pages') @section('title',$kind==='policies'?__('site.manager_policies'):__('site.public_'.$kind)) @endif
@if($kind==='posts') @section('public-width','site-posts-index') @endif
@section('content')
@if($kind==='posts')
<div class="site-posts-heading">
    <h1>{{ __('site.public_posts') }}</h1>
    @if($categories->isNotEmpty())
    <form class="site-post-filter" method="get" action="{{ url()->current() }}">
        <label for="post-filter">{{ __('site.category') }}</label>
        <select id="post-filter" name="category"><option value="">{{ __('platform.all_categories') }}</option>
            @foreach($categories as $category)<option value="{{ $category }}" @selected(request('category')===$category)>{{ $category }}</option>@endforeach
        </select>
        <button class="ai-secondary" type="submit">{{ __('public_site.filter') }}</button>
    </form>
    @endif
</div>
<div class="site-post-grid">
    @forelse($items as $item)
    <article class="site-post-card">
        <a class="site-post-card-link" href="{{ $item->publicUrl() }}">
            @if($item->featured_media)
            <img class="site-post-card-media" src="{{ route('site.media',$item->id) }}" width="1920" height="1080" alt="" loading="{{ $loop->first?'eager':'lazy' }}" decoding="async">
            @else
            <div class="site-post-card-media site-post-card-placeholder" aria-hidden="true"><x-nav-icon name="pages"/></div>
            @endif
            <div class="site-post-card-body">
                @if($item->post_category)<span class="site-post-card-category">{{ $item->post_category }}</span>@endif
                <h2>{{ $item->title }}</h2>
                @if($item->summary)<p>{{ $item->summary }}</p>@endif
                <div class="site-post-card-meta">
                    @if($item->author_name)<span>{{ $item->author_name }}</span>@endif
                    <time datetime="{{ $item->published_at->toDateString() }}">{{ $item->published_at->format('Y-m-d') }}</time>
                </div>
            </div>
        </a>
    </article>
    @empty<p class="site-post-empty">{{ __('site.empty_live') }}</p>@endforelse
</div>
@else
@if($kind==='policies')<h1>{{ __('site.manager_policies') }}</h1>@else<h1 class="ai-sr-only">Samith AI</h1>@endif
@if($kind==='policies')
<form class="panel-form site-policy-search" method="get" action="{{ url()->current() }}">
<label for="policy-query">{{ __('platform.search_policies') }}</label><input id="policy-query" name="q" maxlength="100" value="{{ is_string(request('q'))?request('q'):'' }}">
<label for="policy-filter">{{ __('site.category') }}</label><select id="policy-filter" name="category"><option value="">{{ __('platform.all_categories') }}</option>@foreach(\App\Models\SiteContent::CATEGORIES as $category)<option value="{{ $category }}" @selected(request('category')===$category)>{{ __('site.category_'.$category) }}</option>@endforeach</select>
<button class="ai-send" type="submit">{{ __('platform.search_policies') }}</button></form>
@endif
<div class="panel-list site-index-list">
@forelse($items as $item)
    <a class="panel-card" href="{{ $item->publicUrl() }}"><strong>{{ $item->title }}</strong><span>{{ $item->summary }}</span>@if($item->kind==='policies' && $item->category)<span class="panel-hint">{{ __('site.category_'.$item->category) }} @if($item->effective_date) · {{ __('site.effective_date') }} {{ $item->effective_date->toDateString() }} @endif</span>@endif<span class="panel-hint">{{ $item->published_at->format('Y-m-d') }}</span></a>
@empty<p>{{ __('site.empty_live') }}</p>@endforelse
</div>
@endif
{{ $items->links('pagination::simple-bootstrap-5') }}
@endsection
