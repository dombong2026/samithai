@php($challenge = $challenge ?? app(\App\Services\SiteIntegrations::class)->activeCaptcha())
@if(!empty($challenge['provider']))
    @if($challenge['provider']==='turnstile')
        @once<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>@endonce
        <div class="cf-turnstile" data-sitekey="{{ $challenge['site_key'] ?? '' }}" data-action="{{ $action ?? 'auth' }}" data-theme="auto"></div>
    @elseif($challenge['provider']==='recaptcha')
        @once<script src="https://www.google.com/recaptcha/api.js" async defer></script>@endonce
        <div class="g-recaptcha" data-sitekey="{{ $challenge['site_key'] ?? '' }}"></div>
    @endif
@endif
