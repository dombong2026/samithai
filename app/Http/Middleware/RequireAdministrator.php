<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

final class RequireAdministrator
{
    public function handle(Request $request, Closure $next)
    {
        abort_unless($request->user()?->isAdmin(), 403);
        abort_if(\App\Services\PlatformSettings::emailVerification() && !$request->user()->hasVerifiedEmail(), 403);
        return $next($request);
    }
}
