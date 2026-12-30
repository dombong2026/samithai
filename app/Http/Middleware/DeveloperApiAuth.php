<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\Response;

final class DeveloperApiAuth
{
    private function error(int $status, string $message): Response
    {
        $response = response()->json(['message' => $message], $status);
        $response->headers->set('Cache-Control', 'private, no-store');
        if ($status === 401) {
            $response->headers->set('WWW-Authenticate', 'Bearer');
        }

        return $response;
    }

    public function handle(Request $request, Closure $next): Response
    {
        if (config('developer_api.enabled') !== true || config('ai_workspace.enabled') !== true) {
            return $this->error(503, 'Developer API is disabled.');
        }
        // No cookie authentication, token in URL, arbitrary upstream, or remote fallback.
        $header = $request->header('Authorization', '');
        if (! is_string($header) || ! preg_match('/\ABearer (sai_[a-f0-9]{64})\z/iD', $header, $match)) {
            return $this->error(401, 'Invalid API credential.');
        }
        $key = DB::table('developer_api_tokens as t')
            ->join('developer_accounts as d', 'd.user_id', '=', 't.user_id')
            ->join('users as u', 'u.id', '=', 't.user_id')
            ->where('t.token_hash', hash('sha256', $match[1]))
            ->whereNull('t.revoked_at')->where('t.expires_at', '>', now())
            ->where('d.status', 'approved')
            ->first(['t.id', 't.user_id', 'u.email_verified_at']);
        unset($header, $match);
        if ($key === null || (\App\Services\PlatformSettings::emailVerification() && $key->email_verified_at === null)) {
            return $this->error(401, 'Invalid API credential.');
        }

        // Per-account limit, not per token; issuing multiple keys cannot multiply capacity.
        $chat = $request->routeIs('developer.api.chat');
        $bucket = 'samith-developer:'.$key->user_id.':'.($chat ? 'chat' : 'models');
        if (! RateLimiter::attempt($bucket, $chat ? 2 : 10, static fn () => true, 60)) {
            return $this->error(429, 'Developer API rate limit exceeded.');
        }

        // Only record aggregate request metadata. Do not log tokens, prompts or replies.
        $updated = DB::table('developer_api_tokens')->where('id', $key->id)
            ->whereNull('revoked_at')->where('expires_at', '>', now())
            ->whereExists(static function ($query): void {
                $query->selectRaw('1')->from('developer_accounts')
                    ->whereColumn('developer_accounts.user_id', 'developer_api_tokens.user_id')
                    ->where('status', 'approved');
            })->increment('request_count', 1, ['last_used_at' => now(), 'updated_at' => now()]);
        if ($updated !== 1) {
            return $this->error(401, 'Invalid API credential.');
        }

        // Trusted request attribute, set only after bearer/account checks.
        $request->attributes->set('samith_developer_user_id', (int) $key->user_id);
        $response = $next($request);
        $response->headers->set('Cache-Control', 'private, no-store');

        return $response;
    }
}
