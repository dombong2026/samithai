@extends('site.layout')
@section('title',$item->title)
@section('content')
@if($item->kind==='policies')<a href="{{ route('policies.index') }}">{{ __('site.public_policies') }}</a>@endif
<h1>{{ $item->title }}</h1>
@if($item->summary)<p class="site-lede">{{ $item->summary }}</p>@endif
<p class="panel-hint">{{ __('site.published_on') }} {{ $item->published_at->format('Y-m-d') }} @if($item->kind==='policies') · {{ __('site.revision') }} {{ $item->revision }} @endif</p>
@if($item->effective_date)<p>{{ __('site.effective_date') }}: {{ $item->effective_date->format('Y-m-d') }}</p>@endif
@if($item->jurisdiction)<p>{{ __('site.jurisdiction') }}: {{ $item->jurisdiction }}</p>@endif
<article class="site-article">{!! $html !!}</article>
@endsection
