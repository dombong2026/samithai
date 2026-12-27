<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'ar' ? 'rtl' : 'ltr' }}" data-theme="light">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="index,follow">
    <meta name="description" content="{{ __('webui.intro') }}">
    <link rel="icon" type="image/svg+xml" href="{{ asset('favicon.svg') }}">
    <title>{{ __('webui.page_title') }} — Samith AI</title>
    <link rel="stylesheet" href="{{ asset('assets/ai-v2.css') }}?v={{ filemtime(public_path('assets/ai-v2.css')) }}">
    <script defer src="{{ asset('assets/ai-entry.js') }}?v={{ filemtime(public_path('assets/ai-entry.js')) }}"></script>
</head>
<body class="ai-body" data-ai-entry>
    @php($tools = ['assistant'=>'spark','writer'=>'edit','developer'=>'pages','translator'=>'language'])
    <div class="ai-shell" data-shell>
        <aside id="ai-sidebar" class="ai-sidebar" aria-label="{{ __('ai.navigation') }}">
            <a class="ai-brand" href="{{ route('home') }}"><span class="ai-mark"><x-nav-icon name="spark"/></span><span>Samith AI</span></a>
            <button type="button" class="ai-new-chat" id="ai-new-chat"><x-nav-icon name="plus"/> {{ __('ai.new_chat') }}</button>
            <nav class="ai-nav" aria-label="{{ __('webui.ai_tools') }}">
                @foreach($tools as $tool => $icon)
                    <button type="button" class="ai-tool-link" data-entry-tool="{{ $tool }}" aria-pressed="{{ $tool === 'assistant' ? 'true' : 'false' }}" data-title="{{ $tool === 'assistant' ? __('ai.greeting') : __('ai.tasks.'.$tool.'.label') }}" data-description="{{ __('webui.tools.'.$tool) }}" data-placeholder="{{ $tool === 'assistant' ? __('ai.prompt_placeholder') : __('ai.tasks.'.$tool.'.placeholder') }}"><x-nav-icon :name="$icon"/> {{ __('ai.tasks.'.($tool === 'assistant' ? $tool : $tool.'.label')) }}</button>
                @endforeach
            </nav>
            <section class="ai-history" aria-labelledby="entry-history-heading">
                <div class="ai-history-heading"><h2 id="entry-history-heading">{{ __('ai.history') }}</h2></div>
                <p class="ai-history-status">@auth{{ __('webui.history_paused') }}@else{{ __('webui.history_signin') }}@endauth</p>
            </section>
            <div class="ai-sidebar-bottom">
                @auth
                    <a class="ai-account" href="{{ route('account.settings') }}"><x-nav-icon name="system"/><span>{{ __('ai.account') }}</span></a>
                    <a class="ai-account" href="{{ route('account') }}"><x-nav-icon name="account"/><span>{{ __('webui.account_records') }}</span></a>
                    @if(auth()->user()->isAdmin())<a class="ai-account" href="{{ route('dashboard') }}"><x-nav-icon name="dashboard"/><span>{{ __('ai.admin') }}</span></a>@endif
                    <div class="ai-account"><x-nav-icon name="account"/><span>{{ auth()->user()->name }}</span></div>
                    <form action="{{ route('logout') }}" method="post">@csrf<button class="ai-logout" type="submit"><x-nav-icon name="logout"/> {{ __('ai.sign_out') }}</button></form>
                @else
                    <a class="ai-logout" href="{{ route('login') }}"><x-nav-icon name="account"/> {{ __('ui.login') }}</a>
                    @if(\App\Support\FrontendPageAvailability::enabled('register'))<a class="ai-logout" href="{{ route('register') }}"><x-nav-icon name="plus"/> {{ __('ui.register') }}</a>@endif
                @endauth
                @if(\App\Support\FrontendPageAvailability::enabled('support'))<a class="ai-account" href="{{ route('support.center') }}"><x-nav-icon name="support"/><span>{{ __('ui.support') }}</span></a>@endif
                <a class="ai-account" href="{{ route('policies.index') }}"><x-nav-icon name="policies"/><span>{{ __('ui.policies') }}</span></a>
                <details class="ai-entry-locales"><summary><x-nav-icon name="language"/> {{ config('samith.locales.'.app()->getLocale(), 'English') }}</summary>
                    <div>@foreach(config('samith.locales') as $code => $name)<a href="{{ route('language.switch',$code) }}" lang="{{ $code }}" @if(app()->getLocale()===$code) aria-current="true" @endif>{{ $name }}</a>@endforeach</div>
                </details>
                <small class="ai-entry-version">v0.0.1 · <a href="https://tonsamith.com" rel="noopener">Ton Samith</a></small>
            </div>
        </aside>
        <main class="ai-main">
            <header class="ai-header">
                <button type="button" class="ai-icon-button" id="ai-menu" aria-label="{{ __('ai.toggle_sidebar') }}" aria-controls="ai-sidebar" aria-expanded="true"><x-nav-icon name="sidebar"/></button>
                <span class="ai-header-title">Samith AI</span>
                <div class="ai-header-end">
                    <span class="ai-entry-mode"><x-nav-icon name="clock"/> {{ config('ai_workspace.enabled') ? __('webui.signin_required') : __('webui.engine_offline') }}</span>
                    <div class="ai-languages" aria-label="{{ __('ui.language') }}">
                        <a href="{{ route('locale.home','en') }}" lang="en" @if(app()->getLocale()==='en') aria-current="true" @endif>EN</a>
                        <a href="{{ route('locale.home','km') }}" lang="km" @if(app()->getLocale()==='km') aria-current="true" @endif>ខ្មែរ</a>
                    </div>
                    <button class="ai-icon-button" id="ai-theme" type="button" aria-label="{{ __('ai.toggle_theme') }}" aria-pressed="false"><span class="ai-moon"><x-nav-icon name="moon"/></span><span class="ai-sun"><x-nav-icon name="sun"/></span></button>
                    @guest<a class="ai-send ai-entry-top-login" href="{{ route('login') }}">{{ __('ui.login') }}</a>@endguest
                </div>
            </header>
            <section id="ai-tools" class="ai-chat ai-entry-chat" aria-label="{{ __('ai.workspace') }}">
                <div class="ai-model-bar"><label for="ai-model">{{ __('ai.model') }}</label><select id="ai-model" disabled><option>{{ __('ai.choose_model') }}</option></select></div>
                <div class="ai-content">
                    <section class="ai-welcome" aria-labelledby="entry-heading">
                        <div class="ai-hero-mark"><x-nav-icon name="spark"/></div>
                        <h1 id="entry-heading">{{ __('ai.greeting') }}</h1>
                        <p id="entry-description">{{ __('webui.tools.assistant') }}</p>
                        <div class="ai-starters">
                            @foreach($tools as $tool => $icon)
                                <button class="ai-starter" type="button" data-entry-card="{{ $tool }}" aria-pressed="{{ $tool === 'assistant' ? 'true' : 'false' }}"><x-nav-icon :name="$icon"/><span>{{ __('ai.tasks.'.($tool === 'assistant' ? $tool : $tool.'.label')) }}</span></button>
                            @endforeach
                        </div>
                        <div class="ai-entry-notice" role="status">
                            @if(!config('ai_workspace.enabled'))
                                <strong>{{ __('webui.engine_pending') }}</strong><p>{{ __('webui.pending_detail') }}</p>
                            @else
                                <strong>{{ __('webui.signin_required') }}</strong><p>{{ __('webui.history_signin') }}</p>
                            @endif
                            @guest<div class="ai-entry-login-buttons"><a class="ai-send" href="{{ route('login') }}">{{ __('ui.login') }}</a>@if(\App\Support\FrontendPageAvailability::enabled('register'))<a class="ai-secondary" href="{{ route('register') }}">{{ __('ui.register') }}</a>@endif</div>@endguest
                        </div>
                    </section>
                </div>
                <div class="ai-composer-wrap">
                    <div class="ai-composer" aria-disabled="true">
                        <label for="ai-prompt" class="ai-sr-only">{{ __('ai.prompt_label') }}</label>
                        <textarea id="ai-prompt" rows="3" disabled placeholder="{{ __('ai.prompt_placeholder') }}"></textarea>
                        <div class="ai-composer-bottom"><span class="ai-composer-mode">{{ __('ai.hosted') }}</span><button type="button" class="ai-send" id="ai-send" disabled aria-label="{{ __('ai.send') }}">{{ __('ai.send') }} <span aria-hidden="true">↑</span></button></div>
                    </div>
                    <p class="ai-privacy">{{ __('webui.privacy') }}</p>
                </div>
            </section>
        </main>
    </div>
</body>
</html>
