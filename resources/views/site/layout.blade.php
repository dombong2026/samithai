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
</head>
<body class="ai-body panel-body site-public">
<header class="panel-header site-header">
    <a class="ai-brand" href="{{ route('locale.home',app()->getLocale()) }}"><span class="ai-mark"><img alt="" width="32" height="32" src="{{ \App\Services\SiteMedia::brandUrl('logo') }}"></span>Samith AI</a>
    <nav class="panel-nav" aria-label="{{ __('ai.navigation') }}">
        <a href="{{ route('policies.index') }}">{{ __('site.manager_policies') }}</a>
        <a href="{{ route('posts.index') }}">{{ __('site.public_posts') }}</a>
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
<footer class="panel-footer site-footer">
    <div class="site-footer-inner">
        <p class="site-copyright">{{ __('public_site.copyright') }}</p>
        <nav class="site-footer-links" aria-label="{{ __('public_site.footer_navigation') }}">
            @foreach(\App\Models\SiteContent::footerPages(app()->getLocale()) as $page)
                <a href="{{ $page->publicUrl() }}" lang="{{ $page->locale }}" @if(url()->current() === $page->publicUrl()) aria-current="page" @endif>{{ $page->title }}</a>
            @endforeach
            <a href="{{ route('contact.show') }}">{{ __('public_site.contact') }}</a>
            <a href="{{ route('privacy') }}">{{ __('ui.privacy') }}</a>
        </nav>
        <nav class="site-social-links" aria-label="{{ __('public_site.social_links') }}">
            @foreach(config('public_site.social_links',[]) as $network=>$social)
                @if(is_string($social['url']) && filter_var($social['url'],FILTER_VALIDATE_URL) && parse_url($social['url'],PHP_URL_SCHEME)==='https')
                <a href="{{ $social['url'] }}" aria-label="{{ $social['name'] }}" title="{{ $social['name'] }}" target="_blank" rel="noopener noreferrer"><x-public-social-icon :name="$network"/></a>
                @endif
            @endforeach
        </nav>
    </div>
</footer>
@include('components.platform-toasts')
</body></html>
