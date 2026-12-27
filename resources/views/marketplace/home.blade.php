@extends('layouts.site')
@section('title', config('samith.webui_enabled') ? __('webui.page_title') : 'Discover AI prompts')
@section('content')
@php($pageCopy = \App\Support\FrontendPageCopy::values('home'))
@if(config('samith.webui_enabled'))
@include('partials.ai-portal')
@endif
<section class="hero{{ config('samith.webui_enabled') ? ' webui-marketplace-hero' : '' }}"><div class="container hero-inner"><div>
<div class="eyebrow">{{ $pageCopy['eyebrow'] }}</div>
@if(config('samith.webui_enabled'))<h2>{{ \App\Models\SiteSetting::text('hero_title','Find the right prompt. Make every idea count.') }}</h2>@else<h1>{{ \App\Models\SiteSetting::text('hero_title','Find the right prompt. Make every idea count.') }}</h1>@endif
<p>{{ \App\Models\SiteSetting::text('hero_subtitle','Explore practical AI prompts from creators across different fields.') }}</p>
<div class="flex wrap">@if(\App\Support\FrontendPageAvailability::enabled('catalog'))<a href="{{ route('prompts.index') }}" class="btn primary">{{ $pageCopy['primary_cta'] }}</a>@endif
@guest @if(\App\Support\FrontendPageAvailability::enabled('register'))<a href="{{ route('register') }}" class="btn">{{ $pageCopy['guest_cta'] }}</a>@endif @endguest
@auth<a href="{{ route('account') }}" class="btn">{{ $pageCopy['member_cta'] }}</a>@endauth</div>
</div>@if($pageCopy['show_hero_art'])<div class="hero-art" aria-hidden="true"><div class="hero-chip orange"><span class="eyebrow">Create</span><b>Prompt</b></div><div class="hero-chip blue"><span class="eyebrow">Discover</span><b>Explore</b></div><div class="hero-chip blue"><span class="eyebrow">Own</span><b>Library</b></div><div class="hero-chip orange"><span class="eyebrow">Work</span><b>Faster</b></div></div>@endif</div></section>
@if($pageCopy['show_categories'] && \App\Support\FrontendPageAvailability::enabled('category'))
<section class="section-tight"><div class="container">
<div class="flex between"><h2>{{ $pageCopy['categories_title'] }}</h2>@if(\App\Support\FrontendPageAvailability::enabled('catalog'))<a class="btn small" href="{{ route('prompts.index') }}">{{ $pageCopy['categories_cta'] }}</a>@endif</div>
<div class="category-grid">
@forelse($categories as $category)
<a class="category-tile" href="{{ route('categories.show', $category) }}"><span>{{ $category->name }}</span><span>↗</span></a>
@empty<div class="panel empty">{{ $pageCopy['categories_empty'] }}</div>
@endforelse
</div></div></section>
@endif
@if($pageCopy['show_recent'] && \App\Support\FrontendPageAvailability::enabled('prompt'))
<section class="section"><div class="container"><div class="flex between"><div><div class="eyebrow">{{ $pageCopy['recent_eyebrow'] }}</div><h2>{{ $pageCopy['recent_title'] }}</h2></div>@if(\App\Support\FrontendPageAvailability::enabled('catalog'))<a class="btn" href="{{ route('prompts.index') }}">{{ $pageCopy['recent_cta'] }}</a>@endif</div>
@if($prompts->isEmpty())<div class="panel empty"><h3>{{ $pageCopy['recent_empty_title'] }}</h3><p>{{ $pageCopy['recent_empty_message'] }}</p></div>
@else<div class="prompt-grid">@foreach($prompts as $prompt)<x-prompt-card :prompt="$prompt" />@endforeach</div>@endif
</div></section>
@endif
@endsection
