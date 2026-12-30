<?php

namespace App\Http\Middleware;

use App\Services\CaptchaVerifier;
use Closure;
use Illuminate\Http\Request;

final class VerifySiteCaptcha
{
    public function handle(Request $request, Closure $next, string $action = 'auth')
    {
        app(CaptchaVerifier::class)->verify($request,null,$action);
        return $next($request);
    }
}
