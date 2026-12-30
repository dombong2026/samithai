<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale()==='ar'?'rtl':'ltr' }}" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>@yield('title') — Samith AI</title>
<link rel="icon" href="{{ \App\Services\SiteMedia::brandUrl('favicon') }}">
<link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ai-panel.css') }}?v={{ filemtime(public_path('assets/ai-panel.css')) }}">
<script defer src="{{ asset('assets/ai-panel.js') }}?v={{ filemtime(public_path('assets/ai-panel.js')) }}"></script></head>
<body class="ai-body auth-page">
<header class="auth-page-header">
<a href="{{ route('home') }}" class="ai-brand"><span class="ai-mark"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" alt="" width="40" height="40"></span>Samith AI</a>
<div class="panel-nav"><details class="ai-entry-locales"><summary><x-nav-icon name="language"/> {{ config('samith.locales.'.app()->getLocale(),'English') }}</summary><div>@foreach(config('samith.locales') as $code=>$name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}">{{ $name }}</a>@endforeach</div></details><button type="button" class="ai-icon-button" id="panel-theme" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button></div>
</header>
<main class="auth-stage">
<div class="auth-dialog">
<aside class="auth-aside">
<div class="auth-aside-mark"><img src="{{ \App\Services\SiteMedia::brandUrl('logo') }}" alt="" width="60" height="60"></div>
<h2>Samith AI</h2>
<p>{{ __('webui.intro') }}</p>
<div class="auth-aside-links"><a href="{{ route('home') }}"><x-nav-icon name="sidebar"/> {{ __('ui.home') }}</a><a href="{{ route('support.center') }}"><x-nav-icon name="support"/> {{ __('ui.support') }}</a><a href="{{ route('policies.index') }}"><x-nav-icon name="policies"/> {{ __('site.manager_policies') }}</a></div>
</aside>
<section class="auth-form-panel" aria-labelledby="auth-title">
<header class="auth-form-header"><h1 id="auth-title">@yield('title')</h1><a class="ai-icon-button" href="{{ route('home') }}" aria-label="{{ __('site.dismiss') }}"><x-nav-icon name="close"/></a></header>
@if(session('success'))<p class="panel-notice" role="status">{{ session('success') }}</p>@endif
@if($errors->any())<div class="panel-notice panel-error" role="alert"><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif
@yield('content')
<footer class="auth-form-footer"><a href="{{ route('privacy') }}">{{ __('ui.privacy') }}</a><a href="{{ route('policies.index') }}">{{ __('site.manager_policies') }}</a></footer>
</section></div>
</main>
<footer class="auth-page-footer">Samith AI · <a href="{{ route('support.center') }}">{{ __('ui.support') }}</a></footer>
</body></html>
