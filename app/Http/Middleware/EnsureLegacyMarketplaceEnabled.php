<?php

namespace App\Http\Middleware;

use App\Support\LegacyMarketplace;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureLegacyMarketplaceEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(LegacyMarketplace::enabled(), 404);
        return $next($request);
    }
}
