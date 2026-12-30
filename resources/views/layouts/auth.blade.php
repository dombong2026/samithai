<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale()==='ar'?'rtl':'ltr' }}" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>@yield('title') — Samith AI</title>
<link rel="icon" href="{{ \App\Services\SiteMedia::brandUrl('favicon') }}">
<link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-panel.css') }}?v={{ filemtime(public_path('assets/ai-panel.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-auth.css') }}?v={{ filemtime(public_path('assets/ai-auth.css')) }}">
<script defer src="{{ asset('assets/ai-panel.js') }}?v={{ filemtime(public_path('assets/ai-panel.js')) }}"></script><link rel="stylesheet" href="{{ asset('assets/platform-toasts.css') }}?v={{ filemtime(public_path('assets/platform-toasts.css')) }}">
<script defer src="{{ asset('assets/platform-toasts.js') }}?v={{ filemtime(public_path('assets/platform-toasts.js')) }}"></script>
</head>
<body class="ai-body auth-page">
<main class="auth-stage">
    <section class="auth-dialog" aria-labelledby="auth-title">
        <div class="auth-form-panel">
            <div class="auth-form-header">
                <a class="auth-home-logo" href="{{ route('home') }}" aria-label="Samith AI"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" alt="Samith AI" width="64" height="64"></a>
                <h1 id="auth-title">@yield('title')</h1>
            </div>
            @yield('content')
            <div class="auth-utilities">
                <details class="ai-entry-locales">
                    <summary aria-label="{{ __('ui.language') }}"><x-nav-icon name="language"/> <span>{{ config('samith.locales.'.app()->getLocale(),'English') }}</span><x-nav-icon name="chevron"/></summary>
                    <div>@foreach(config('samith.locales') as $code=>$name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}" @if(app()->getLocale()===$code) aria-current="true" @endif><span aria-hidden="true">{{ config('samith.locale_flags.'.$code) }}</span> {{ $name }}</a>@endforeach</div>
                </details>
                <button type="button" class="ai-icon-button auth-theme" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
            </div>
        </div>
    </section>
</main>
@include('components.platform-toasts')
</body></html>
