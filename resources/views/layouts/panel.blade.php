<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale()==='ar'?'rtl':'ltr' }}" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>@yield('title') — Samith AI</title>
<link rel="icon" href="{{ \App\Services\SiteMedia::brandUrl('favicon') }}">
<link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-panel.css') }}?v={{ filemtime(public_path('assets/ai-panel.css')) }}">
<script defer src="{{ asset('assets/ai-panel.js') }}?v={{ filemtime(public_path('assets/ai-panel.js')) }}"></script><link rel="stylesheet" href="{{ asset('assets/platform-toasts.css') }}?v={{ filemtime(public_path('assets/platform-toasts.css')) }}">
<script defer src="{{ asset('assets/platform-toasts.js') }}?v={{ filemtime(public_path('assets/platform-toasts.js')) }}"></script>
<script defer src="{{ asset('assets/console.js') }}?v={{ filemtime(public_path('assets/console.js')) }}"></script>
<link rel="stylesheet" href="{{ asset('assets/console.css') }}?v={{ filemtime(public_path('assets/console.css')) }}">
<x-appearance-assets/>
</head>
<body class="ai-body panel-body" @auth data-settings-until="{{ \App\Support\RecentAuthorization::until(request()) }}" @endauth>
@php
    $panelContext = request()->routeIs('dashboard', 'dashboard.*') || (request()->routeIs('support.show') && auth()->user()?->isAdmin())
        ? 'admin' : (request()->routeIs('developer', 'developer.*') ? 'developer' : 'account');
@endphp
@auth
<div class="panel-shell" data-panel-context="{{ $panelContext }}">
    <aside id="panel-sidebar" class="panel-sidebar" aria-label="{{ __('ai.navigation') }}">
        <a class="ai-brand" href="{{ route('home') }}"><span class="ai-mark"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" width="40" height="40" alt=""></span>Samith AI</a>
        <nav class="panel-sections" aria-label="{{ __('ui.nav_sections') }}">
            @if($panelContext === 'admin')
                <section class="panel-group">
                    <h2>{{ __('ai.admin') }}</h2>
                    <a class="panel-nav-link" href="{{ route('dashboard.overview') }}" @if(request()->routeIs('dashboard','dashboard.overview')) aria-current="page" @endif><x-nav-icon name="dashboard"/> {{ __('console.overview') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('ui.nav_people') }}</h2>
                    <a class="panel-nav-link" href="{{ route('dashboard.users') }}" @if(request()->routeIs('dashboard.users')) aria-current="page" @endif><x-nav-icon name="account"/> {{ __('ui.users') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('providers.title') }}</h2>
                    <a class="panel-nav-link" href="{{ route('dashboard.ai-providers') }}" @if(request()->routeIs('dashboard.ai-providers')) aria-current="page" @endif><x-nav-icon name="key"/> {{ __('providers.settings') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('site.settings') }}</h2>
                    @foreach(['basic'=>'system','security'=>'policies','auth'=>'account','social-auth'=>'key'] as $section=>$icon)
                    <a class="panel-nav-link" href="{{ route('dashboard.settings.platform',$section) }}" @if(request()->routeIs('dashboard.settings.platform') && request()->route('section')===$section) aria-current="page" @endif><x-nav-icon :name="$icon"/> {{ __('platform.'.$section) }}</a>
                    @endforeach
                    <a class="panel-nav-link" href="{{ route('dashboard.settings.smtp') }}" @if(request()->routeIs('dashboard.settings.smtp','dashboard.settings.smtp.*')) aria-current="page" @endif><x-nav-icon name="mail"/> {{ __('smtp.title') }}</a>
                    <a class="panel-nav-link" href="{{ route('dashboard.settings.storage') }}" @if(request()->routeIs('dashboard.settings.storage','dashboard.settings.files.*')) aria-current="page" @endif><x-nav-icon name="key"/> {{ __('site.storage') }}</a>
                    <a class="panel-nav-link" href="{{ route('dashboard.settings.captcha') }}" @if(request()->routeIs('dashboard.settings.captcha','dashboard.settings.captcha.activate')) aria-current="page" @endif><x-nav-icon name="policies"/> {{ __('site.captcha') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('appearance.title') }}</h2>
                    <a class="panel-nav-link" href="{{ route('dashboard.appearance.menu') }}" @if(request()->routeIs('dashboard.appearance.menu')) aria-current="page" @endif><x-nav-icon name="menu"/> {{ __('appearance.menu') }}</a>
                    <a class="panel-nav-link" href="{{ route('dashboard.appearance.footer') }}" @if(request()->routeIs('dashboard.appearance.footer')) aria-current="page" @endif><x-nav-icon name="pages"/> {{ __('appearance.footer') }}</a>
                </section>
                @foreach(\App\Models\SiteContent::KINDS as $kind)
                    <section class="panel-group">
                        <h2>{{ __('site.manager_'.$kind) }}</h2>
                        <a class="panel-nav-link" href="{{ route('dashboard.content.index',$kind) }}" @if(request()->routeIs('dashboard.content.index','dashboard.content.edit','dashboard.content.version') && request()->route('kind')===$kind) aria-current="page" @endif><x-nav-icon name="pages"/> {{ __('site.all_'.$kind) }}</a>
                        <a class="panel-nav-link" href="{{ route('dashboard.content.create',$kind) }}" @if(request()->routeIs('dashboard.content.create') && request()->route('kind')===$kind) aria-current="page" @endif><x-nav-icon name="plus"/> {{ __('site.create') }}</a>
                    </section>
                @endforeach
                @if(\Illuminate\Support\Facades\Route::has('dashboard.developers'))
                    <section class="panel-group">
                        <h2>{{ __('ui.nav_developers') }}</h2>
                        <a class="panel-nav-link" href="{{ route('dashboard.developers') }}" @if(request()->routeIs('dashboard.developers')) aria-current="page" @endif><x-nav-icon name="key"/> {{ __('developer.admin') }}</a>
                    </section>
                @endif
                <section class="panel-group">
                    <h2>{{ __('ui.nav_support') }}</h2>
                    <a class="panel-nav-link" href="{{ route('dashboard.contact.index') }}" @if(request()->routeIs('dashboard.contact.*')) aria-current="page" @endif><x-nav-icon name="mail"/> {{ __('public_site.contact_inbox') }}</a>
                    <a class="panel-nav-link" href="{{ route('dashboard.support') }}" @if(request()->routeIs('dashboard.support','support.show')) aria-current="page" @endif><x-nav-icon name="support"/> {{ __('ui.tickets') }}</a>
                </section>
            @elseif($panelContext === 'developer')
                <section class="panel-group">
                    <h2>{{ __('ui.nav_access') }}</h2>
                    <a class="panel-nav-link" href="{{ route('developer') }}#developer-access"><x-nav-icon name="account"/> {{ __('developer.access') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('ui.nav_keys') }}</h2>
                    <a class="panel-nav-link" href="{{ route('developer') }}#developer-keys"><x-nav-icon name="key"/> {{ __('developer.keys') }}</a>
                    <a class="panel-nav-link" href="{{ route('developer') }}#developer-create-key"><x-nav-icon name="plus"/> {{ __('developer.create') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('ui.nav_api') }}</h2>
                    <a class="panel-nav-link" href="{{ route('developer') }}#developer-quickstart"><x-nav-icon name="pages"/> {{ __('developer.quickstart') }}</a>
                    <a class="panel-nav-link" href="{{ route('developer') }}#developer-usage"><x-nav-icon name="dashboard"/> {{ __('developer.usage') }}</a>
                </section>
            @else
                <section class="panel-group">
                    <h2>{{ __('ui.nav_profile') }}</h2>
                    <a class="panel-nav-link" href="{{ route('account.settings') }}#account-profile"><x-nav-icon name="account"/> {{ __('ui.profile_details') }}</a>
                    <a class="panel-nav-link" href="{{ route('verification.notice') }}" @if(request()->routeIs('verification.notice')) aria-current="page" @endif><x-nav-icon name="policies"/> {{ __('ui.verify') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('ui.nav_security') }}</h2>
                    <a class="panel-nav-link" href="{{ route('account.settings') }}#account-security"><x-nav-icon name="key"/> {{ __('ui.change_password') }}</a>
                </section>
                <section class="panel-group">
                    <h2>{{ __('ui.nav_support') }}</h2>
                    <a class="panel-nav-link" href="{{ route('account.support') }}" @if(request()->routeIs('account.support','support.show')) aria-current="page" @endif><x-nav-icon name="support"/> {{ __('ui.tickets') }}</a>
                </section>
            @endif
        </nav>
        <nav class="panel-group panel-switch" aria-label="{{ __('ui.nav_switch') }}">
            <h2>{{ __('ui.nav_switch') }}</h2>
            <a class="panel-nav-link" href="{{ route('home') }}"><x-nav-icon name="spark"/> {{ __('ui.home') }}</a>
            @if($panelContext !== 'account')<a class="panel-nav-link" href="{{ route('account') }}"><x-nav-icon name="account"/> {{ __('ui.settings') }}</a>@endif
            @if($panelContext !== 'developer' && \Illuminate\Support\Facades\Route::has('developer'))<a class="panel-nav-link" href="{{ route('developer') }}"><x-nav-icon name="key"/> {{ __('developer.title') }}</a>@endif
            @if($panelContext !== 'admin' && auth()->user()->isAdmin())<a class="panel-nav-link" href="{{ route('dashboard') }}"><x-nav-icon name="dashboard"/> {{ __('ai.admin') }}</a>@endif
        </nav>
        <div class="appearance-panel-profile"><x-appearance-profile :panel="true"/></div>
    </aside>
    <div class="panel-workspace">
    <header class="panel-topbar">
        <button id="panel-menu" type="button" class="ai-icon-button" aria-controls="panel-sidebar" aria-expanded="true" aria-label="{{ __('ai.toggle_sidebar') }}"><x-nav-icon name="sidebar"/></button>
        <strong class="panel-context">{{ __('ui.'.$panelContext.'_area') }}</strong>
        <div class="panel-nav">
            <details class="ai-entry-locales"><summary><x-nav-icon name="language"/> {{ config('samith.locales.'.app()->getLocale(),'English') }}</summary><div>@foreach(config('samith.locales') as $code=>$name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}">{{ $name }}</a>@endforeach</div></details>
<button type="button" class="ai-icon-button" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
@auth<form action="{{ route('logout') }}" method="post">@csrf<button type="submit" class="ai-secondary">{{ __('ui.logout') }}</button></form>@endauth
        </div>
    </header>
@else
<header class="panel-header"><a class="ai-brand" href="{{ route('home') }}"><span class="ai-mark"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" width="40" height="40" alt=""></span>Samith AI</a>
<div class="panel-nav"><a href="{{ route('home') }}">{{ __('ui.home') }}</a>
<details class="ai-entry-locales"><summary><x-nav-icon name="language"/> {{ config('samith.locales.'.app()->getLocale(),'English') }}</summary><div>@foreach(config('samith.locales') as $code=>$name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}">{{ $name }}</a>@endforeach</div></details>
<button type="button" class="ai-icon-button" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
</div></header>
@endauth
<main class="panel-main @yield('width','panel-narrow')">
<h1>@yield('title')</h1>
@yield('content')
</main><footer class="panel-footer">Samith AI v0.0.1 · <a href="https://tonsamith.com" rel="noopener">Ton Samith</a></footer>

@auth
    </div>
</div>
@endauth
@include('components.platform-toasts')
@if(auth()->check() && request()->routeIs('dashboard.settings.platform','dashboard.settings.smtp','dashboard.ai-providers'))
<dialog class="panel-session-dialog" id="settings-confirm-dialog" aria-labelledby="settings-confirm-title">
    <form method="post" action="{{ route('account.confirm.settings') }}" class="panel-form" id="settings-confirm-form" data-failure="{{ __('console.confirm_failed') }}" data-expired="{{ __('console.session_expired') }}">
        @csrf
        <h2 id="settings-confirm-title">{{ __('console.confirm_identity') }}</h2>
        <p class="panel-hint">{{ __('console.reconfirm') }}</p>
        <label for="settings-confirm-password">{{ __('ui.current_password') }}</label><input type="password" name="current_password" id="settings-confirm-password" required autocomplete="current-password">
        <p role="alert" class="panel-hint" data-confirm-error hidden></p>
        <div class="panel-form-row"><button class="ai-send" type="submit">{{ __('console.confirm') }}</button><button class="ai-secondary" type="button" data-confirm-cancel>{{ __('console.cancel') }}</button></div>
    </form>
</dialog>
@endif
</body></html>
