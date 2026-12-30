<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class RecentAuthorization
{
    public const TTL = 900;

    public static function until(Request $request): int
    {
        $confirmation=$request->session()->get('settings_authorization', []);
        if (!is_array($confirmation) || ($confirmation['user']??null)!==($request->user()?->getAuthIdentifier())) return 0;
        $at=$confirmation['at']??0;
        return is_int($at) && $at<=now()->timestamp ? $at+self::TTL : 0;
    }

    public static function remember(Request $request): int
    {
        $request->session()->put('settings_authorization',['user'=>$request->user()->getAuthIdentifier(),'at'=>now()->timestamp]);
        return self::until($request);
    }

    public static function require(Request $request): void
    {
        // Explicit legacy confirmation is always verified, even during a recent session.
        if ($request->has('current_password')) {
            $request->validate(['current_password'=>['required','current_password']]);
            self::remember($request);
            return;
        }
        if (self::until($request)<=now()->timestamp) {
            throw ValidationException::withMessages(['current_password'=>__('console.reconfirm')]);
        }
    }
}
