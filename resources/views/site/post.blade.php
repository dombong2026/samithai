@extends('site.layout')
@section('title',$item->title)
@section('public-width','site-post-width')
@section('content')
<div class="site-post-layout">
<div class="site-post-main">
<a class="site-back" href="{{ route('site.index',[$item->locale,'posts']) }}">{{ __('site.public_posts') }}</a>
@if($item->featured_media)<img class="site-featured" src="{{ route('site.media',$item->id) }}" width="1920" height="1080" alt="{{ $item->title }}" decoding="async">@endif
@if($item->post_category)<a class="site-category" href="{{ route('site.index',[$item->locale,'posts','category'=>$item->post_category]) }}">{{ $item->post_category }}</a>@endif
<h1>{{ $item->title }}</h1>
<div class="site-post-meta">@if($item->author_name)<span>{{ $item->author_name }}</span>@endif<span>{{ __('site.published_on') }} <time datetime="{{ $item->published_at->toDateString() }}">{{ $item->published_at->format('M j, Y') }}</time></span></div>
@if($item->summary)<p class="site-lede">{{ $item->summary }}</p>@endif
<article class="site-article">{!! $html !!}</article>
<section class="panel-card site-feedback">
<h2>{{ __('platform.feedback') }}</h2>
@if(session('success'))<p role="status">{{ session('success') }}</p>@endif
@if($errors->any())<div class="panel-error" role="alert">@foreach($errors->all() as $error)<p>{{ $error }}</p>@endforeach</div>@endif
@auth
<form class="panel-form" method="post" action="{{ route('post.feedback',$item->id) }}">@csrf
<label for="feedback-helpful">{{ __('platform.helpful') }}</label><select id="feedback-helpful" name="helpful"><option value="1" @selected(!$feedback || $feedback->helpful)>{{ __('platform.yes') }}</option><option value="0" @selected($feedback && !$feedback->helpful)>{{ __('platform.no') }}</option></select>
<label for="feedback-note">{{ __('platform.feedback_note') }}</label><textarea id="feedback-note" name="note" rows="3" maxlength="1000">{{ old('note',$feedback?->note) }}</textarea>
<button class="ai-send" type="submit">{{ __('platform.send_feedback') }}</button></form>
@else<p><a href="{{ route('login') }}">{{ __('ui.login') }}</a> · {{ __('platform.feedback_signin') }}</p>@endauth
</section>
</div>
<aside class="site-post-aside">
<section class="panel-card"><h2>{{ __('platform.related_posts') }}</h2><ol class="site-ranked">@forelse($related as $post)<li><a href="{{ $post->publicUrl() }}">{{ $post->title }}</a></li>@empty<li>{{ __('site.empty_live') }}</li>@endforelse</ol></section>
<section class="panel-card"><h2>{{ __('platform.post_categories') }}</h2><ol class="site-ranked">@forelse($categories as $category)<li><a href="{{ route('site.index',[$item->locale,'posts','category'=>$category]) }}">{{ $category }}</a></li>@empty<li>{{ __('site.empty_live') }}</li>@endforelse</ol></section>
</aside>
</div>
@endsection
