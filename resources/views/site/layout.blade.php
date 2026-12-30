<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale()==='ar'?'rtl':'ltr' }}" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>@hasSection('title')@yield('title') — @endif Samith AI</title>
<link rel="icon" href="{{ \App\Services\SiteMedia::brandUrl('favicon') }}">
<link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-panel.css') }}?v={{ filemtime(public_path('assets/ai-panel.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-public.css') }}?v={{ filemtime(public_path('assets/ai-public.css')) }}">
<script defer src="{{ asset('assets/ai-panel.js') }}?v={{ filemtime(public_path('assets/ai-panel.js')) }}"></script>
<link rel="stylesheet" href="{{ asset('assets/platform-toasts.css') }}?v={{ filemtime(public_path('assets/platform-toasts.css')) }}">
<script defer src="{{ asset('assets/platform-toasts.js') }}?v={{ filemtime(public_path('assets/platform-toasts.js')) }}"></script>
<x-appearance-assets/>
</head>
<body class="ai-body panel-body site-public">
<header class="panel-header site-header">
    <a class="ai-brand" href="{{ route('locale.home',app()->getLocale()) }}"><span class="ai-mark"><img alt="" width="32" height="32" src="{{ \App\Services\SiteMedia::brandUrl('logo') }}"></span>Samith AI</a>
    <nav class="panel-nav" aria-label="{{ __('ai.navigation') }}">
        <span class="appearance-public-main"><x-appearance-links :menu-key="app(\App\Services\AppearanceSettings::class)->audience('main')"/></span>
        <details class="ai-entry-locales">
            <summary>
                <span class="site-locale-flag" aria-hidden="true">{{ config('samith.locale_flags.'.app()->getLocale()) }}</span>
                <span lang="{{ app()->getLocale() }}">{{ config('samith.locales.'.app()->getLocale(),'English') }}</span>
                <x-nav-icon name="chevron"/>
            </summary>
            <div>
                @foreach(config('samith.locales') as $code=>$name)
                <a href="{{ route('language.switch',$code) }}" lang="{{ $code }}" @if(app()->getLocale()===$code) aria-current="true" @endif>
                    <span class="site-locale-flag" aria-hidden="true">{{ config('samith.locale_flags.'.$code) }}</span>
                    <span>{{ $name }}</span>
                </a>
                @endforeach
            </div>
        </details>
        <button type="button" class="ai-icon-button site-theme" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
    </nav>
</header>
<main class="panel-main panel-narrow @yield('public-width')">@yield('content')</main>
<x-appearance-footer/>
@include('components.platform-toasts')
</body></html>
