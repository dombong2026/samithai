@extends('layouts.panel')
@section('title',__('platform.'.$section))
@section('width','panel-wide')
@section('content')
@php
$selected=is_string(request('configure'))?request('configure'):null;
$cards=match($section){
    'basic'=>['logo'=>'spark','favicon'=>'spark'],
    'auth'=>['public_login'=>'account','registration'=>'plus','recovery'=>'key','reset'=>'refresh'],
    'security'=>['password'=>'key','session'=>'clock','verification'=>'account','captcha'=>'policies','headers'=>'policies','audit'=>'pages'],
    'social-auth'=>array_fill_keys(array_keys(\App\Services\SocialOAuth::PROVIDERS),'account'),
};
@endphp
<p class="storage-intro">{{ __('platform.'.$section.'_intro') }}</p>
<div class="storage-grid">
@foreach($cards as $key=>$icon)
<section class="panel-card storage-card">
<div class="storage-card-top">
<div class="storage-provider-icon">@if($section==='basic')<img width="42" height="42" alt="" src="{{ \App\Services\SiteMedia::brandUrl($key) }}">@else<x-nav-icon :name="$icon"/>@endif</div>
<div class="platform-card-title"><h2>{{ $section==='social-auth'?\App\Services\SocialOAuth::PROVIDERS[$key]:__('platform.'.$key) }}</h2></div>
<a class="ai-icon-button storage-gear" href="{{ route('dashboard.settings.platform',[$section,'configure'=>$key]) }}" aria-label="{{ __('site.configure_provider',['provider'=>$section==='social-auth'?\App\Services\SocialOAuth::PROVIDERS[$key]:__('platform.'.$key)]) }}" @if($selected===$key) aria-current="page" @endif><x-nav-icon name="gear"/></a>
</div>
<p class="panel-hint">
@if($section==='basic'){{ empty($settings[$key]['path'])?__('platform.brand_default'):__('platform.brand_custom') }}
@elseif($section==='auth'){{ $settings[$key]?__('platform.enabled'):__('site.disabled') }}
@elseif($section==='social-auth'){{ !empty($settings[$key]['enabled'])?__('platform.enabled'):__('site.disabled') }} · {{ !empty($settings[$key]['configured'])?__('site.configured'):__('site.not_configured') }}
@elseif($key==='password'){{ $settings['password_min'] }}+ {{ __('platform.characters') }}
@elseif($key==='session'){{ $settings['idle_minutes']? $settings['idle_minutes'].' '.__('platform.minutes'):__('platform.server_default') }}
@elseif($key==='verification'){{ \App\Services\PlatformSettings::emailVerification()?__('platform.enabled'):__('site.disabled') }}
@elseif($key==='captcha'){{ \App\Services\SiteIntegrations::CAPTCHA[app(\App\Services\SiteIntegrations::class)->activeCaptcha()['provider']??'']??__('site.disabled') }}
@else{{ __('platform.security_existing') }}@endif
</p>
</section>
@endforeach
</div>

@if(isset($cards[$selected??'']))
<section class="panel-card storage-config" id="platform-config" role="dialog" aria-modal="true" aria-labelledby="platform-config-title" tabindex="-1" data-panel-dialog>
<div class="storage-config-heading"><h2 id="platform-config-title">{{ $section==='social-auth'?\App\Services\SocialOAuth::PROVIDERS[$selected]:__('platform.'.$selected) }}</h2><a class="ai-icon-button" href="{{ route('dashboard.settings.platform',$section) }}" aria-label="{{ __('site.dismiss') }}" data-dialog-close><x-nav-icon name="close"/></a></div>
@if($section==='basic')
<form class="panel-form" method="post" enctype="multipart/form-data" action="{{ route('dashboard.settings.brand.save',$selected) }}">@csrf @method('PUT')
<img class="platform-brand-preview" src="{{ \App\Services\SiteMedia::brandUrl($selected) }}" alt="{{ __('platform.'.$selected) }}">
<label for="brand-image">{{ __('platform.choose_image') }}</label><input id="brand-image" name="image" type="file" accept="image/png,image/jpeg,image/webp">
<p class="panel-hint">{{ $selected==='logo'?'512 × 512':'64 × 64' }} px · PNG, JPEG, WebP · 1 MiB</p>
<button class="ai-send" type="submit">{{ __('site.save') }}</button>
@if(!empty($settings[$selected]['path']))<button class="ai-secondary" name="restore" value="1" type="submit">{{ __('platform.restore_brand') }}</button>@endif
</form>
@elseif($section==='auth')
<form class="panel-form" data-recent-auth method="post" autocomplete="off" action="{{ route('dashboard.settings.auth.save') }}">@csrf @method('PUT')
<input type="hidden" name="setting" value="{{ $selected }}">
@foreach(\App\Services\PlatformSettings::AUTH as $flag=>$default)
@continue($selected!==$flag)
<label for="auth-{{ $flag }}">{{ __('platform.'.$flag) }}</label>
<select id="auth-{{ $flag }}" name="{{ $flag }}"><option value="1" @selected($settings[$flag])>{{ __('platform.enabled') }}</option><option value="0" @selected(!$settings[$flag])>{{ __('site.disabled') }}</option></select>
@endforeach
<p class="panel-hint">{{ __('platform.admin_rescue') }}</p>
<button class="ai-send" type="submit">{{ __('site.save') }}</button>
</form>
@elseif($section==='security' && in_array($selected,['password','session','verification']))
<form class="panel-form" data-recent-auth method="post" autocomplete="off" action="{{ route('dashboard.settings.security.save') }}">@csrf @method('PUT')
<input type="hidden" name="setting" value="{{ ['password'=>'password_min','session'=>'idle_minutes','verification'=>'verify_email'][$selected] }}">
@if($selected==='password')<label for="password-min">{{ __('platform.password_min') }}</label><input id="password-min" type="number" name="password_min" min="10" max="64" required value="{{ $settings['password_min'] }}">
@elseif($selected==='session')<label for="idle-minutes">{{ __('platform.session') }}</label><select id="idle-minutes" name="idle_minutes">@foreach([0,15,30,60,120] as $minutes)<option value="{{ $minutes }}" @selected($settings['idle_minutes']===$minutes)>{{ $minutes?$minutes.' '.__('platform.minutes'):__('platform.server_default') }}</option>@endforeach</select>
@else<label for="verify-email">{{ __('platform.verification') }}</label><select id="verify-email" name="verify_email"><option value="0" @selected(!$settings['verify_email'])>{{ __('site.disabled') }}</option><option value="1" @selected($settings['verify_email'])>{{ __('platform.enabled') }}</option></select>
<p class="panel-hint">{{ __('platform.verify_mail_first') }} @if(config('samith.require_verified_email')){{ __('platform.server_verify_locked') }}@endif</p>@endif
<button class="ai-send" type="submit">{{ __('site.save') }}</button></form>
@elseif($section==='security' && $selected==='captcha')
<p class="panel-hint">{{ __('site.captcha') }} — {{ \App\Services\SiteIntegrations::CAPTCHA[app(\App\Services\SiteIntegrations::class)->activeCaptcha()['provider']??'']??__('site.disabled') }}</p>
<a class="ai-secondary panel-link" href="{{ route('dashboard.settings.captcha') }}">{{ __('site.captcha') }}</a>
@elseif($section==='security' && $selected==='headers')
<p>{{ __('platform.headers_detail') }}</p>
@elseif($section==='security' && $selected==='audit')
<div class="panel-table"><table><thead><tr><th>{{ __('platform.event') }}</th><th>{{ __('platform.feedback_user') }}</th><th>{{ __('site.updated') }}</th></tr></thead><tbody>@forelse($events as $event)<tr><td>{{ $event->action }}</td><td>{{ $event->user_id??'—' }}</td><td>{{ $event->created_at }}</td></tr>@empty<tr><td colspan="3">{{ __('site.empty') }}</td></tr>@endforelse</tbody></table></div>{{ $events->withQueryString()->links('pagination::simple-bootstrap-5') }}
@elseif($section==='social-auth')
@php($setting=$settings[$selected])
<form class="panel-form" data-recent-auth method="post" autocomplete="off" action="{{ route('dashboard.settings.social.save',$selected) }}">@csrf @method('PUT')
<label for="oauth-callback">{{ __('platform.callback_url') }}</label><input id="oauth-callback" readonly value="{{ \App\Services\SocialOAuth::callback($selected) }}">
<label for="oauth-client">{{ __('platform.client_id') }}</label><input id="oauth-client" name="client_id" required maxlength="255" value="{{ old('client_id',$setting['client_id']??'') }}" autocomplete="off">
<label for="oauth-secret">{{ __('platform.client_secret') }}</label><input id="oauth-secret" type="password" name="social_client_secret" maxlength="2048" autocomplete="new-password" placeholder="{{ __('site.keep_credentials') }}">
@if(!empty($setting['configured']))<label class="panel-check"><input type="checkbox" name="remove" value="1">{{ __('site.clear_credentials') }}</label>@endif
<label for="oauth-enabled">{{ __('site.status') }}</label><select id="oauth-enabled" name="enabled"><option value="0" @selected(empty($setting['enabled']))>{{ __('site.disabled') }}</option><option value="1" @selected(!empty($setting['enabled']))>{{ __('platform.enabled') }}</option></select>
<button class="ai-send" type="submit">{{ __('site.save') }}</button></form>
<p class="panel-hint">{{ __('platform.social_test_hint') }}</p>
@endif
</section>
@endif
@endsection
