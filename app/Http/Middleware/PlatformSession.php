<?php

namespace App\Http\Middleware;

use App\Services\PlatformSettings;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

final class PlatformSession
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->user() && $request->hasSession()) {
            $minutes=(int)PlatformSettings::read('security_policy',PlatformSettings::SECURITY)['idle_minutes'];
            $last=$request->session()->get('platform_last_activity');
            if ($minutes>=15 && is_int($last) && time()-$last>=$minutes*60) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
                if ($request->expectsJson()) abort(401);
                return redirect()->route('login')->withErrors(['session'=>__('platform.session_expired')]);
            }
            $request->session()->put('platform_last_activity',time());
        }
        return $next($request);
    }
}
