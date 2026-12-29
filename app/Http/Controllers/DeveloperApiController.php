<?php

namespace App\Http\Controllers;

use App\Services\FreeAiRouter;
use App\Support\HostedOllama;
use App\Support\AiTaskPrompt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class DeveloperApiController extends Controller
{
    public function models(Request $request, HostedOllama $ollama): JsonResponse
    {
        // Apply the same reviewed model allowlist as the WebUI.
        if ($request->query->count() !== 0) {
            return response()->json(['message' => 'Unexpected query parameters.'], 422);
        }
        return app(AiWorkspaceController::class)->models($ollama);
    }

    public function providers(Request $request, FreeAiRouter $router): JsonResponse
    {
        if ($request->query->count() !== 0) {
            return response()->json(['message' => 'Unexpected query parameters.'], 422);
        }
        return app(AiWorkspaceController::class)->providers($router);
    }

    /** Discover fixed text-only task choices without contacting any AI engine. */
    public function tasks(Request $request): JsonResponse
    {
        if ($request->query->count() !== 0) {
            return response()->json(['message' => 'Unexpected query parameters.'], 422);
        }

        return response()->json([
            'task_input_max_chars' => AiTaskPrompt::MAX_INPUT,
            'requires_single_user_message' => true,
            'tasks' => AiTaskPrompt::developerOptions(),
        ]);
    }

    /** Account-scoped admitted request totals; never return credentials or prompt history. */
    public function usage(Request $request): JsonResponse
    {
        if ($request->query->count() !== 0) {
            return response()->json(['message' => 'Unexpected query parameters.'], 422);
        }
        $user = $request->attributes->get('samith_developer_user_id');
        abort_unless(is_int($user) && $user > 0, 401);
        $query = DB::table('developer_api_tokens')->where('user_id', $user);
        $totals = (clone $query)->selectRaw('COUNT(*) AS records, COALESCE(SUM(request_count), 0) AS requests, MAX(last_used_at) AS last_used')->first();
        $active = (clone $query)->whereNull('revoked_at')->where('expires_at', '>', now())->count();

        return response()->json(['usage' => [
            'admitted_requests' => (int) $totals->requests,
            'active_keys' => (int) $active,
            'total_key_records' => (int) $totals->records,
            'last_used_at' => $totals->last_used,
        ]]);
    }

    public function chat(Request $request, HostedOllama $ollama): JsonResponse
    {
        if (! $request->isJson()) {
            return response()->json(['message' => 'Content-Type must be application/json.'], 415);
        }
        if (strlen($request->getContent()) > 65536) {
            return response()->json(['message' => 'Request body is too large.'], 413);
        }
        if ($request->query->count() !== 0 ||
            array_diff(array_keys($request->json()->all()), ['model', 'messages', 'provider', 'use_private_engine', 'allow_external', 'allow_paid', 'tool', 'task']) !== []) {
            return response()->json(['message' => 'Unexpected chat parameters.'], 422);
        }

        // Reuse the existing strict message limits, approved provider endpoints,
        // timeout and shared global inference lock; no API-history storage.
        return app(AiWorkspaceController::class)->chat($request, $ollama);
    }
}
