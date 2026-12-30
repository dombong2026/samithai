<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale()==='ar'?'rtl':'ltr' }}" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>@yield('title') — Samith AI</title>
<link rel="icon" href="{{ \App\Services\SiteMedia::brandUrl('favicon') }}">
<link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-panel.css') }}?v={{ filemtime(public_path('assets/ai-panel.css')) }}">
<script defer src="{{ asset('assets/ai-panel.js') }}?v={{ filemtime(public_path('assets/ai-panel.js')) }}"></script>
</head>
<body class="ai-body panel-body site-public">
<header class="panel-header">
<a class="ai-brand" href="{{ route('locale.home',app()->getLocale()) }}"><span class="ai-mark"><img alt="" width="40" height="40" src="{{ \App\Services\SiteMedia::brandUrl('logo') }}"></span>Samith AI</a>
<nav class="panel-nav" aria-label="{{ __('ai.navigation') }}">
@foreach(['policies','pages','posts'] as $kind)<a href="{{ route($kind.'.index') }}">{{ __('site.public_'.$kind) }}</a>@endforeach
<details class="ai-entry-locales"><summary>{{ config('samith.locales.'.app()->getLocale(),'English') }}</summary><div>@foreach(config('samith.locales') as $code=>$name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}">{{ $name }}</a>@endforeach</div></details>
<button type="button" class="ai-icon-button" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
</nav></header>
<main class="panel-main panel-narrow @yield('public-width')">@yield('content')</main>
<footer class="panel-footer"><a href="{{ route('privacy') }}">{{ __('ui.privacy') }}</a> · Samith AI</footer>
</body></html>
