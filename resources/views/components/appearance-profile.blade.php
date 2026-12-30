@props(['panel'=>false])
<details class="ai-dropdown ai-profile-menu" id="ai-profile-menu">
    <summary class="ai-profile-trigger" aria-label="{{ __('ai.profile_menu') }}" title="{{ __('ai.profile_menu') }}">
        <span class="ai-profile-avatar"><x-nav-icon name="account"/></span>
        <span class="ai-profile-name">{{ auth()->user()?->name ?? __('appearance.guest') }}</span><x-nav-icon name="chevron"/>
    </summary>
    <div class="ai-popup ai-profile-popup">
        @auth
        <nav class="ai-nav ai-account-nav" aria-label="{{ __('ai.nav_account') }}">
            <a href="{{ route('account.settings') }}"><x-nav-icon name="account"/> {{ __('ai.account') }}</a>
            @if(auth()->user()->isAdmin())<a href="{{ route('dashboard') }}"><x-nav-icon name="dashboard"/> {{ __('ai.admin') }}</a>@endif
            @if(\Illuminate\Support\Facades\Route::has('developer'))<a href="{{ route('developer') }}"><x-nav-icon name="key"/> {{ __('developer.title') }}</a>@endif
        </nav>
        @unless($panel)
        <form method="post" action="{{ route('logout') }}">@csrf<button type="submit" class="ai-logout"><x-nav-icon name="logout"/> {{ __('ai.sign_out') }}</button></form>
        @endunless
        @else
        <a class="ai-account" href="{{ route('login') }}"><x-nav-icon name="account"/> {{ __('ui.login') }}</a>
        @if(\App\Services\PlatformSettings::auth('registration') && \App\Services\PlatformSettings::auth('public_login'))<a class="ai-account" href="{{ route('register') }}"><x-nav-icon name="plus"/> {{ __('ui.register') }}</a>@endif
        @endauth
    </div>
</details>
