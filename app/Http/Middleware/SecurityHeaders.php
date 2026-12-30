<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response=$next($request);

        $response->headers->set('X-Content-Type-Options','nosniff');
        $response->headers->set('X-Frame-Options','SAMEORIGIN');
        $response->headers->set('Referrer-Policy','strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy','camera=(), microphone=(), geolocation=()');

        if ($request->secure()) {
            $response->headers->set('Strict-Transport-Security','max-age=31536000');
        }
        if ($request->routeIs('locale.conversation','ai.workspace') || ($request->routeIs('home','locale.home') && $request->user() && config('ai_workspace.enabled') === true) || $request->is('dashboard/settings/*', 'auth/social/*', 'developer', 'developer/*', 'api/v1', 'api/v1/*')) {
            $response->headers->set('Referrer-Policy', 'no-referrer');
            $response->headers->set('Cache-Control', 'private, no-store');
        }
        // User-specific HTML and password reset forms must not be cached by shared proxies.
        if ($request->is('account','account/*','dashboard','dashboard/*',
                'login','register','forgot-password','reset-password','reset-password/*',
                'email/verify','email/verify/*','auth/social/*','support/tickets/*','contact','*/pages/contact')) {
            $response->headers->set('Cache-Control','private, no-store');
        }

        return $response;
    }
}
