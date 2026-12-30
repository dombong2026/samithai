<?php

namespace App\Http\Controllers;

use App\Support\RecentAuthorization;
use Illuminate\Http\Request;

final class SettingsAuthorizationController extends Controller
{
    public function confirm(Request $request)
    {
        $request->validate(['current_password'=>['required','current_password']]);
        $until=RecentAuthorization::remember($request);
        if ($request->expectsJson()) return response()->json(['until'=>$until])->header('Cache-Control','private, no-store');
        return redirect()->route($request->user()->isAdmin()?'dashboard':'account.settings')->with('success',__('console.confirmed'));
    }
}
