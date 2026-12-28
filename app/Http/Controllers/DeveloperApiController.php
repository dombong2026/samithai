<?php

namespace App\Http\Controllers;

use App\Support\HostedOllama;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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

    public function chat(Request $request, HostedOllama $ollama): JsonResponse
    {
        if (! $request->isJson()) {
            return response()->json(['message' => 'Content-Type must be application/json.'], 415);
        }
        if (strlen($request->getContent()) > 65536) {
            return response()->json(['message' => 'Request body is too large.'], 413);
        }
        if ($request->query->count() !== 0 ||
            array_diff(array_keys($request->json()->all()), ['model', 'messages']) !== []) {
            return response()->json(['message' => 'Only model and messages are supported.'], 422);
        }

        // Reuse the existing strict message limits, fixed private Ollama endpoint,
        // timeout and shared global inference lock; no API-history storage.
        return app(AiWorkspaceController::class)->chat($request, $ollama);
    }
}
