<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\AuditTrail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\Response;

final class DeveloperController extends Controller
{
    private function account(int $user)
    {
        return DB::table('developer_accounts')->where('user_id', $user)->first();
    }

    private function tokens(int $user)
    {
        // Deliberately never select the credential hash for any HTML view.
        return DB::table('developer_api_tokens')->where('user_id', $user)
            ->orderByDesc('id')->get(['id', 'label', 'prefix', 'created_at',
                'expires_at', 'revoked_at', 'last_used_at', 'request_count']);
    }

    private function enabled(): bool
    {
        return config('developer_api.enabled') === true && config('ai_workspace.enabled') === true;
    }

    private function portal(int $user, ?string $issued = null): Response
    {
        return response()->view('developer.portal', [
            'account' => $this->account($user),
            'tokens' => $this->tokens($user),
            'enabled' => $this->enabled(),
            'issued' => $issued,
        ])->header('Cache-Control', 'private, no-store')
            ->header('Referrer-Policy', 'no-referrer');
    }

    public function index(Request $request): Response
    {
        return $this->portal((int) $request->user()->id);
    }

    public function requestAccess(Request $request): RedirectResponse
    {
        $user = (int) $request->user()->id;
        // A duplicate request must not re-enable a disabled account.
        DB::table('developer_accounts')->insertOrIgnore([
            'user_id' => $user, 'status' => 'requested',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return redirect()->route('developer');
    }

    public function createToken(Request $request): Response
    {
        abort_unless($this->enabled(), 503);
        $data = $request->validate([
            'label' => ['required', 'string', 'max:80'],
            'expires' => ['required', 'integer', 'in:30,90'],
            'current_password' => ['required', 'current_password:web'],
        ]);
        $user = (int) $request->user()->id;
        $token = DB::transaction(function () use ($user, $data): string {
            // One account row serializes creation and administrative suspension.
            $account = DB::table('developer_accounts')->where('user_id', $user)->lockForUpdate()->first();
            abort_unless($account?->status === 'approved', 403);
            $query = DB::table('developer_api_tokens')->where('user_id', $user);
            if ((clone $query)->count() >= 50 ||
                (clone $query)->whereNull('revoked_at')->where('expires_at', '>', now())->count() >= 3) {
                throw ValidationException::withMessages(['label' => __('developer.key_limit')]);
            }
            $secret = 'sai_'.bin2hex(random_bytes(32));
            DB::table('developer_api_tokens')->insert([
                'user_id' => $user, 'label' => trim($data['label']),
                'prefix' => substr($secret, 0, 12),
                'token_hash' => hash('sha256', $secret),
                'expires_at' => now()->addDays((int) $data['expires']),
                'created_at' => now(), 'updated_at' => now(),
            ]);
            return $secret;
        });

        // Return once, never redirect or flash this secret to a session.
        return $this->portal($user, $token);
    }

    public function revokeToken(Request $request, string $token): RedirectResponse
    {
        $changed = DB::table('developer_api_tokens')
            ->where('user_id', $request->user()->id)->where('id', $token)
            ->whereNull('revoked_at')->update(['revoked_at' => now(), 'updated_at' => now()]);
        abort_unless($changed === 1, 404);

        return redirect()->route('developer');
    }

    public function adminIndex(Request $request): View
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $accounts = DB::table('developer_accounts as d')->join('users as u', 'u.id', '=', 'd.user_id')
            ->select('d.user_id', 'd.status', 'd.created_at', 'u.name', 'u.email')
            ->selectSub(DB::table('developer_api_tokens as t')->selectRaw('COALESCE(SUM(request_count), 0)')
                ->whereColumn('t.user_id', 'd.user_id'), 'requests')
            ->orderByDesc('d.created_at')->paginate(15);

        return view('developer.admin', ['accounts' => $accounts, 'enabled' => $this->enabled()]);
    }

    public function adminStatus(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $data = $request->validate(['status' => ['required', 'in:approved,disabled']]);
        DB::transaction(function () use ($user, $data): void {
            $account = DB::table('developer_accounts')->where('user_id', $user->id)->lockForUpdate()->first();
            abort_unless($account !== null, 404);
            DB::table('developer_accounts')->where('user_id', $user->id)
                ->update(['status' => $data['status'], 'updated_at' => now()]);
            if ($data['status'] === 'disabled') {
                DB::table('developer_api_tokens')->where('user_id', $user->id)->whereNull('revoked_at')
                    ->update(['revoked_at' => now(), 'updated_at' => now()]);
            }
        });
        AuditTrail::record($request, 'developer.access.update', $user, ['status' => $data['status']]);

        return redirect()->route('dashboard.developers');
    }
}
