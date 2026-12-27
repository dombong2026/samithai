<?php

namespace App\Http\Controllers;

use App\Models\Prompt;
use App\Models\SupportTicket;
use App\Support\WorkspaceActivity;
use App\Support\WorkspaceLaunchpad;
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
    public function index(Request $request): View
    {
        $user = $request->user();

        if (!\App\Support\LegacyMarketplace::enabled()) {
            return view('account.ai-home', [
                'personalTaskCount' => \App\Models\WorkspaceTask::ownedBy($user->getKey())->where('status', '!=', 'done')->count(),
                'personalTaskOverdue' => \App\Models\WorkspaceTask::ownedBy($user->getKey())->where('status', '!=', 'done')->whereDate('due_on', '<', today())->count(),
                'personalNextTasks' => \App\Models\WorkspaceTask::ownedBy($user->getKey())->where('status', '!=', 'done')->orderByRaw('CASE WHEN due_on IS NULL THEN 1 ELSE 0 END')->orderBy('due_on')->orderByDesc('id')->limit(4)->get(),
                'workspaceLaunchpad' => WorkspaceLaunchpad::data($user, 'account'),
                'workspaceEvents' => WorkspaceActivity::forUser($user->getKey()),
                'openTicketsCount' => SupportTicket::where('user_id', $user->getKey())->where('status', 'open')->count(),
            ]);
        }

        return view('account.index', [
            'personalTaskCount' => \App\Models\WorkspaceTask::ownedBy($user->getKey())->where('status', '!=', 'done')->count(),
            'personalTaskOverdue' => \App\Models\WorkspaceTask::ownedBy($user->getKey())->where('status', '!=', 'done')->whereDate('due_on', '<', today())->count(),
            'personalNextTasks' => \App\Models\WorkspaceTask::ownedBy($user->getKey())
                ->where('status', '!=', 'done')->orderByRaw('CASE WHEN due_on IS NULL THEN 1 ELSE 0 END')
                ->orderBy('due_on')->orderByDesc('id')->limit(4)->get(),
            'workspaceLaunchpad' => WorkspaceLaunchpad::data($user, 'account'),
            'workspaceEvents' => WorkspaceActivity::forUser($user->getKey()),
            'openTicketsCount' => SupportTicket::where('user_id', $user->getKey())->where('status', 'open')->count(),
            'pendingPromptsCount' => $user->isCreator()
                ? $user->prompts()->where('status', 'pending')->count() : 0,
            'recentSavesCount' => \Illuminate\Support\Facades\DB::table('prompt_saves')
                ->where('user_id', $user->getKey())->where('created_at', '>=', now()->subDays(7))->count(),
            'libraryCount' => $user->entitlements()->count(),
            'cartCount' => $user->cartItems()->count(),
            'savedCount' => $user->savedPrompts()->where('status', 'published')->count(),
            'ordersCount' => $user->isAdmin() ? 0 : \App\Models\Order::where('user_id', $user->id)->count(),
            'promptsCount' => $user->prompts()->count(),
        ]);
    }

    public function library(Request $request): View
    {
        $data = $request->validate(['q' => ['nullable', 'string', 'max:100']]);
        $query = $request->user()->entitlements()->with('prompt.category');
        if (filled($data['q'] ?? null)) {
            $query->whereHas('prompt', fn ($builder) => $builder->where('title', 'like', '%'.$data['q'].'%'));
        }

        return view('account.library', [
            'entitlements' => $query->latest()->paginate(10)->withQueryString(),
        ]);
    }

    public function purchasedPrompt(Request $request, Prompt $prompt): View
    {
        $allowed = $request->user()->isAdmin()
            || $prompt->user_id === $request->user()->id
            || $request->user()->entitlements()->where('prompt_id', $prompt->id)->exists();

        abort_unless($allowed, 403);

        $entitlement = $request->user()->entitlements()->where('prompt_id',$prompt->id)->first();
        $content = ($request->user()->isAdmin() || $prompt->user_id === $request->user()->id)
            ? $prompt->content
            : ($entitlement?->content_snapshot ?? $prompt->content);

        return view('account.prompt', [
            'prompt' => $prompt,
            'content' => $content,
            'license' => $entitlement?->license_type ?? $prompt->license_type,
        ]);
    }

    public function settings(): View
    {
        return view('account.settings');
    }

    public function saveSettings(Request $request): RedirectResponse
    {
        $user = $request->user();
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
            $user->sendEmailVerificationNotification();
        }

        return back()->with('success', 'Account details saved.');
    }

    public function changePassword(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(10)->letters()->numbers()],
        ]);
        if (! Hash::check($data['current_password'], $request->user()->password)) {
            return back()->withErrors(['current_password' => 'The current password is incorrect.']);
        }
        $request->user()->update(['password' => $data['password'], 'remember_token' => Str::random(60)]);
        AuditTrail::record($request,'account.password.update',$request->user());

        return back()->with('success', 'Password changed successfully.');
    }

    public function becomeCreator(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user->role === 'customer') {
            $user->role = 'creator';
            $user->save();
        }

        return redirect()->route('account.prompts')->with('success', 'Creator workspace enabled.');
    }
}
