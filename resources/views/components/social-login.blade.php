@php($providers=\App\Services\PlatformSettings::auth('public_login')?\App\Services\SocialOAuth::available():[])
@if($providers)
<div class="auth-social"><p>{{ __('platform.social_continue') }}</p>
<form class="panel-form" method="post" action="{{ route('social.start') }}">@csrf
@include('components.auth-captcha',['challenge'=>app(\App\Services\SiteIntegrations::class)->activeCaptcha()])
@foreach($providers as $provider=>$label)<button name="provider" value="{{ $provider }}" class="ai-secondary" type="submit">{{ __('platform.continue_with',['provider'=>$label]) }}</button>@endforeach
</form></div>
@endif
