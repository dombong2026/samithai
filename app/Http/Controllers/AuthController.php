<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\PlatformSettings;
use App\Support\AuditTrail;
use App\Support\MailDelivery;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View;

class AuthController extends Controller
{
    public function loginForm(): View
    {
        return view('auth.login');
    }

    public function registerForm(): View
    {
        abort_unless(PlatformSettings::auth('registration') && PlatformSettings::auth('public_login'),404);
        return view('auth.register');
    }

    public function login(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);
        $credentials=[
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
        ];
        // Keep a password-only administrator recovery path when public sign-in is disabled.
        if (!PlatformSettings::auth('public_login')) $credentials['role']='admin';
        if (!Auth::attempt($credentials, (bool) ($data['remember'] ?? false))) {
            return back()->withErrors(['email' => 'The email address or password is incorrect.'])->onlyInput('email');
        }

        $request->session()->regenerate();
        \App\Support\RecentAuthorization::remember($request);
        AuditTrail::record($request,'auth.login',$request->user());

        return redirect()->intended(route('home'))
            ->with('success', 'Signed in successfully.');
    }

    public function register(Request $request): RedirectResponse
    {
        abort_unless(PlatformSettings::auth('registration') && PlatformSettings::auth('public_login'),404);
        if (is_string($request->input('email'))) $request->merge(['email'=>strtolower(trim($request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(PlatformSettings::passwordMin())->letters()->numbers()],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
        ]);
        Auth::login($user);
        $request->session()->regenerate();
        \App\Support\RecentAuthorization::remember($request);
        AuditTrail::record($request,'auth.register',$user);
        if (MailDelivery::permitted()) {
            MailDelivery::send(fn()=>$user->sendEmailVerificationNotification());
        }

        return redirect()->route('home')->with('success', 'Your account was created.');
    }

    public function logout(Request $request): RedirectResponse
    {
        AuditTrail::record($request,'auth.logout',$request->user());
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home')->with('success', 'Signed out successfully.');
    }
}
