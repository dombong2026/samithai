<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale()==='ar'?'rtl':'ltr' }}" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>@yield('title') — Samith AI</title>
<link rel="icon" type="image/svg+xml" href="{{ asset('favicon.svg') }}">
<link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-panel.css') }}?v={{ filemtime(public_path('assets/ai-panel.css')) }}">
<script defer src="{{ asset('assets/ai-panel.js') }}?v={{ filemtime(public_path('assets/ai-panel.js')) }}"></script></head>
<body class="ai-body panel-body">
<header class="panel-header"><a class="ai-brand" href="{{ route('home') }}"><span class="ai-mark"><x-nav-icon name="spark"/></span>Samith AI</a>
<div class="panel-nav"><a href="{{ route('home') }}">{{ __('ui.home') }}</a>
<details class="ai-entry-locales"><summary><x-nav-icon name="language"/> {{ config('samith.locales.'.app()->getLocale(),'English') }}</summary><div>@foreach(config('samith.locales') as $code=>$name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}">{{ $name }}</a>@endforeach</div></details>
<button type="button" class="ai-icon-button" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><x-nav-icon name="moon"/></button>
@auth<form action="{{ route('logout') }}" method="post">@csrf<button type="submit" class="ai-secondary">{{ __('ui.logout') }}</button></form>@endauth</div></header>
<main class="panel-main @yield('width','panel-narrow')">
<h1>@yield('title')</h1>
@if(session('success'))<p class="panel-notice" role="status">{{ session('success') }}</p>@endif
@if($errors->any())<div class="panel-notice panel-error" role="alert"><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif
@yield('content')
</main><footer class="panel-footer">Samith AI v0.0.1 · <a href="https://tonsamith.com" rel="noopener">Ton Samith</a></footer>
</body></html>
