<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'ar' ? 'rtl' : 'ltr' }}" data-theme="light">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="csrf-token" content="{{ csrf_token() }}">
@include('partials.branding-head')
<title>@yield('title', 'AI prompt marketplace') — {{ \App\Models\SiteSetting::text('site_name','Samith AI') }}</title>
<style>:root{--primary:{{ \App\Models\SiteSetting::text('primary_color','#ED702B') }} !important;--secondary:{{ \App\Models\SiteSetting::text('secondary_color','#246BD0') }} !important}</style>
<link rel="stylesheet" href="{{ asset('assets/app.css') }}?v={{ filemtime(public_path('assets/app.css')) }}">
<script defer src="{{ asset('assets/app.js') }}?v={{ filemtime(public_path('assets/app.js')) }}"></script>
</head>
<body>
@php($shellCopy = \App\Support\FrontendPageCopy::values('shell'))
@php($availability = \App\Support\FrontendPageAvailability::class)
@if(config('samith.webui_enabled') && !request()->routeIs('prompts.*','categories.*','locale.prompts.*','locale.categories.*','cart.*'))
<header class="main-header"><div class="container">
@include('partials.brand', ['href' => route('home')])
<div class="main-nav">
<a class="btn" href="{{ route('home') }}"><x-nav-icon name="spark"/> {{ __('ai.workspace') }}</a>
<button type="button" class="icon-btn webui-theme" data-theme-toggle aria-label="{{ __('ai.toggle_theme') }}"><x-nav-icon name="moon"/></button>
@auth<a class="btn ghost" href="{{ route('account.settings') }}">{{ __('ui.settings') }}</a>@else<a class="btn ghost" href="{{ route('login') }}">{{ __('ui.login') }}</a>@endauth
</div></div></header>
<main>@yield('content')</main>
<footer class="footer"><div class="container" style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding-block:20px"><a href="{{ route('home') }}">Samith AI</a><a href="{{ route('policies.index') }}">{{ __('ui.policies') }}</a>@if($availability::enabled('support'))<a href="{{ route('support.center') }}">{{ __('ui.support') }}</a>@endif<a href="{{ route('language.switch','en') }}" lang="en">English</a><a href="{{ route('language.switch','km') }}" lang="km">ខ្មែរ</a><a href="https://tonsamith.com" rel="noopener">Ton Samith</a></div></footer>
@else
<div class="top-strip"><div class="container"><span>{{ __('ui.top') }}</span><span>{{ $shellCopy['top_strip'] }}</span></div></div>
<header class="main-header"><div class="container">
@include('partials.brand', ['href' => route('home')])
@if($availability::enabled('catalog'))<form class="search-bar" action="{{ route('prompts.index') }}" method="get" role="search">
<label class="sr-only" for="site-search">Search prompts</label>
<input id="site-search" name="q" placeholder="{{ $shellCopy['search_placeholder'] }}" value="{{ request('q') }}">
<button type="submit" aria-label="Search">⌕</button>
</form>@endif
<div class="main-nav">
@if(config('samith.webui_enabled'))
<button type="button" class="icon-btn webui-theme" data-theme-toggle aria-label="{{ __('ai.toggle_theme') }}" title="{{ __('ai.toggle_theme') }}"><x-nav-icon name="moon"/></button>
@endif
<a class="btn ghost" href="{{ route('cart.index') }}">{{ __('ui.cart') }}</a>
<details class="profile-menu"><summary class="icon-btn" aria-label="Account options"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-5 4-7 7.5-7s6.7 2 7.5 7"/></svg></summary>
<div class="dropdown">
@auth
@if(auth()->user()->isAdmin())<a href="{{ route('dashboard') }}">Admin dashboard</a>@endif
<a href="{{ route('account') }}">{{ __('ui.account') }}</a><a href="{{ route('account.library') }}">{{ __('ui.library') }}</a>
<a href="{{ route('account.saved') }}">Saved prompts</a>
<a href="{{ route('account.settings') }}">{{ __('ui.settings') }}</a>
@else
<a href="{{ route('login') }}">{{ __('ui.login') }}</a>@if($availability::enabled('register'))<a href="{{ route('register') }}">{{ __('ui.register') }}</a>@endif
@endauth
<button type="button" data-theme-toggle><span data-theme-name>Dark mode</span></button>
@auth<form method="post" action="{{ route('logout') }}">@csrf<button type="submit">{{ __('ui.logout') }}</button></form>@endauth
</div></details>
</div></div></header>
<nav class="sub-header" aria-label="Marketplace navigation"><div class="container">
<a href="{{ route('home') }}">{{ __('ui.home') }}</a>
@if(config('samith.webui_enabled'))
<a class="webui-ai-nav" href="{{ config('ai_workspace.enabled') ? route('ai.workspace') : route('home').'#ai-tools' }}"><x-nav-icon name="spark"/> {{ __('webui.ai_tools') }}</a>
@endif
@if($availability::enabled('catalog'))<a href="{{ route('prompts.index') }}">{{ __('ui.prompts') }}</a>@endif
@if($availability::enabled('blog'))<a href="{{ route('blog.index') }}">{{ __('ui.blog') }}</a>@endif
<a href="{{ route('policies.index') }}">{{ __('ui.policies') }}</a>
@if($availability::enabled('support'))<a href="{{ route('support.center') }}">{{ __('ui.support') }}</a>@endif
@if($availability::enabled('category'))
@foreach(\App\Models\Category::where('is_active', true)->orderBy('name')->limit(8)->get() as $navCategory)
<a href="{{ route('categories.show', $navCategory) }}">{{ $navCategory->name }}</a>
@endforeach
@endif
</div></nav>
<main>@yield('content')</main>
<footer class="footer">
<div class="container footer-grid">
<div class="footer-col">@include('partials.brand', ['href' => route('home')])<p>{{ \App\Models\SiteSetting::text('site_description','Discover and license practical AI prompts.') }}</p></div>
@foreach(\App\Models\FooterColumn::where('enabled', true)->with('links')->orderBy('position')->orderBy('id')->limit(5)->get() as $footerColumn)
<div class="footer-col"><h3>{{ $footerColumn->title }}</h3>
@foreach($footerColumn->links as $footerLink)
<a href="{{ str_starts_with($footerLink->url,'/') ? url($footerLink->url) : $footerLink->url }}" @if(!str_starts_with($footerLink->url,'/')) target="_blank" rel="noopener noreferrer" @endif>{{ $footerLink->label }}</a>
@endforeach
</div>
@endforeach
</div>
<div class="footer-bottom"><div class="container"><span>Copyright © {{ date('Y') }} | {{ \App\Models\SiteSetting::text('site_name','Samith AI') }}</span><div class="socials" style="align-items:center">
<details class="profile-menu"><summary class="btn small">{{ __('ui.language') }}: {{ config('samith.locales.'.app()->getLocale(), 'English') }}</summary>
<div class="dropdown" style="top:auto;bottom:calc(100% + 8px);max-height:350px;overflow:auto">
@foreach(config('samith.locales') as $code => $name)
<a lang="{{ $code }}" href="{{ route('language.switch',$code) }}">{{ $name }}</a>
@endforeach
</div></details><a href="https://tonsamith.com" rel="noopener">Ton Samith</a></div></div></div>
</footer>
@endif
@include('partials.feedback')
</body></html>
