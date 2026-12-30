<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        apiPrefix: 'api/v1',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trimStrings(except: ['smtp_password']);
        $middleware->api(append: [\App\Http\Middleware\SecurityHeaders::class]);
        $middleware->web(append: [\App\Http\Middleware\ApplyLocale::class, \App\Http\Middleware\SecurityHeaders::class, \App\Http\Middleware\PlatformSession::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash([
            'current_password', 'password', 'password_confirmation', 'api_key', 'storage_access_key', 'storage_secret', 'captcha_secret', 'social_client_secret', 'smtp_username', 'smtp_password', 'cf-turnstile-response', 'g-recaptcha-response', 'contact_name', 'contact_email', 'contact_subject', 'contact_message',
        ]);
        $exceptions->respond(function (\Symfony\Component\HttpFoundation\Response $response) {
            if (request()->is('api/v1', 'api/v1/*', 'developer', 'developer/*', 'dashboard/ai-providers', 'dashboard/ai-providers/*', 'dashboard/settings/*', 'auth/social/*', 'contact', '*/pages/contact', 'dashboard/contact-inbox', 'dashboard/contact-inbox/*') || request()->routeIs('locale.conversation')) {
                $response->headers->set('Cache-Control', 'private, no-store');
                $response->headers->set('Referrer-Policy', 'no-referrer');
            }
            return $response;
        });
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
