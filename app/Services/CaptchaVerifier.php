<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Throwable;

final class CaptchaVerifier
{
    public function __construct(private SiteIntegrations $settings) {}

    public function verify(Request $request, ?string $candidate = null, string $action = 'auth'): void
    {
        $config = $candidate ? ['provider'=>$candidate,...$this->settings->read($candidate)] : $this->settings->activeCaptcha();
        if (!$config) return;
        $provider = $config['provider'];
        $token = $request->input($provider==='turnstile'?'cf-turnstile-response':'g-recaptcha-response');
        if (!is_string($token) || $token==='' || strlen($token)>4096) $this->fail();
        try {
            $secret = $this->settings->credentials($provider)['secret']??'';
            if ($secret==='') $this->fail();
            $url = $provider==='turnstile'?'https://challenges.cloudflare.com/turnstile/v0/siteverify':'https://www.google.com/recaptcha/api/siteverify';
            $response = Http::asForm()->withOptions(['allow_redirects'=>false])->connectTimeout(4)->timeout(8)
                ->post($url,['secret'=>$secret,'response'=>$token]);
            $result = $response->json();
            $host = parse_url((string)config('app.url'),PHP_URL_HOST);
            if ($response->successful() && is_array($result) && ($result['success']??false)===true
                && is_string($host) && $host!=='' && strcasecmp((string)($result['hostname']??''),$host)===0
                && ($provider!=='turnstile' || ($result['action']??'')===$action)) return;
        } catch (Throwable) {
            // Never log the challenge token, credential or upstream body.
        }
        $this->fail();
    }

    private function fail(): never
    {
        throw ValidationException::withMessages(['captcha'=>__('site.captcha_failed')]);
    }
}
