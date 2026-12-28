<?php

namespace App\Http\Controllers;

use App\Support\AiConversationStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AiConversationController extends Controller
{
    private function enabled(): void
    {
        abort_unless(config('ai_workspace.enabled') === true, 404);
    }

    private function user(Request $request): int
    {
        $this->enabled();
        return (int) $request->user()->getAuthIdentifier();
    }

    private function conflict(): JsonResponse
    {
        return response()->json(['code' => 'conflict'], 409);
    }

    public function index(Request $request, AiConversationStore $store): JsonResponse
    {
        return response()->json(['conversations' => $store->list($this->user($request))]);
    }

    public function search(Request $request, AiConversationStore $store): JsonResponse
    {
        $user = $this->user($request);
        abort_unless($request->isJson(), 415);
        $data = $request->json()->all();
        // Only accept a literal, short search phrase. No query-string terms,
        // regex, database LIKE search, external inference or request echoing.
        abort_unless(array_keys($data) === ['query'] && is_string($data['query']), 422);
        $query = $data['query'];
        abort_unless(mb_check_encoding($query, 'UTF-8') && mb_strlen($query, 'UTF-8') <= 100
            && trim($query) !== '' && ! preg_match('/[\x00-\x1f\x7f]/', $query), 422);
        return response()->json(['conversations' => $store->search($user, trim($query))])
            ->header('Cache-Control', 'private, no-store');
    }

    public function show(Request $request, string $conversation, AiConversationStore $store): JsonResponse
    {
        return response()->json(['conversation' => $store->detail($store->find($this->user($request), $conversation))]);
    }

    public function create(Request $request, AiConversationStore $store): JsonResponse
    {
        $user = $this->user($request);
        abort_unless($request->isJson(), 415);
        $data = $request->validate(['title' => ['required', 'string', 'max:100']]);
        $title = trim($data['title']);
        abort_if($title === '', 422);
        $chat = $store->create($user, $title);
        return $chat ? response()->json(['conversation' => $store->detail($chat)], 201)
            : response()->json(['code' => 'limit'], 422);
    }

    public function rename(Request $request, string $conversation, AiConversationStore $store): JsonResponse
    {
        $chat = $store->find($this->user($request), $conversation);
        abort_unless($request->isJson(), 415);
        $data = $request->validate(['title' => ['required', 'string', 'max:100'], 'revision' => ['required', 'integer', 'min:0', 'max:1000000']]);
        $title = trim($data['title']);
        abort_if($title === '', 422);
        $saved = $store->rename($chat, (int) $data['revision'], $title);
        return $saved ? response()->json(['conversation' => $store->detail($saved)]) : $this->conflict();
    }

    public function destroy(Request $request, string $conversation, AiConversationStore $store): JsonResponse
    {
        $chat = $store->find($this->user($request), $conversation);
        abort_unless($request->isJson(), 415);
        $data = $request->validate(['revision' => ['required', 'integer', 'min:0', 'max:1000000']]);
        return $store->delete($chat, (int) $data['revision']) ? response()->json(['deleted' => true]) : $this->conflict();
    }
}
