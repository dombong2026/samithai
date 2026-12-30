<?php

namespace App\Http\Controllers;

use App\Support\AuditTrail;
use App\Support\MailDelivery;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Rule;
use Illuminate\Support\Str;
use Illuminate\View\View;

class AccountController extends Controller
{
    public function settings(): View
    {
        return view('account.settings');
    }

    public function saveSettings(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (is_string($request->input('email'))) $request->merge(['email'=>strtolower(trim($request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
        ]);
        if ($user->email !== strtolower(trim($data['email']))) {
            $user->email_verified_at = null;
        }
        $user->name = $data['name'];
        $user->email = strtolower(trim($data['email']));
        $user->save();
        AuditTrail::record($request,'account.profile.update',$user);
        if ($user->email_verified_at === null && MailDelivery::permitted()) {
            MailDelivery::send(fn()=>$user->sendEmailVerificationNotification());
        }

        return back()->with('success', 'Account details saved.');
    }

    public function changePassword(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(\App\Services\PlatformSettings::passwordMin())->letters()->numbers()],
        ]);
        if (! Hash::check($data['current_password'], $request->user()->password)) {
            return back()->withErrors(['current_password' => 'The current password is incorrect.']);
        }
        $request->user()->forceFill(['password' => $data['password'], 'remember_token' => Str::random(60)])->save();
        $request->session()->forget('settings_authorization');
        AuditTrail::record($request,'account.password.update',$request->user());

        return back()->with('success', 'Password changed successfully.');
    }
}
