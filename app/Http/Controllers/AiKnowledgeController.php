<?php

namespace App\Http\Controllers;

use App\Support\AiDocumentPrompt;
use App\Support\AiKnowledgeStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AiKnowledgeController extends Controller
{
    private function user(Request $request): int
    {
        abort_unless(config('ai_workspace.enabled') === true, 404);
        return (int) $request->user()->getAuthIdentifier();
    }

    private function answer(array $data, int $status = 200): JsonResponse
    {
        return response()->json($data,$status)->header('Cache-Control','private, no-store');
    }

    private function input(Request $request, array $keys): array
    {
        abort_unless($request->isJson(), 415);
        $data = $request->json()->all();
        $actual = array_keys($data);
        sort($actual);
        sort($keys);
        abort_unless($actual === $keys, 422);
        return $data;
    }

    private function title(mixed $title): string
    {
        abort_unless(is_string($title) && mb_check_encoding($title,'UTF-8') && trim($title) !== '' &&
            mb_strlen($title) <= 100 && !preg_match('/[\x00-\x1f\x7f]/', $title), 422);
        return trim($title);
    }

    private function body(mixed $body): string
    {
        abort_unless(is_string($body) && strlen($body) <= 12000 &&
            !preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$body),422);
        return implode("\n",AiDocumentPrompt::lines($body));
    }

    private function revision(mixed $revision): int
    {
        abort_unless(is_int($revision) && $revision >= 0 && $revision <= AiKnowledgeStore::MAX_REVISION,422);
        return $revision;
    }

    public function index(Request $request, AiKnowledgeStore $store): JsonResponse
    {
        return $this->answer(['sources'=>$store->list($this->user($request))]);
    }

    public function search(Request $request, AiKnowledgeStore $store): JsonResponse
    {
        $user = $this->user($request);
        $data = $this->input($request,['query']);
        return $this->answer(['sources'=>$store->list($user,$this->title($data['query']))]);
    }

    public function show(Request $request, AiKnowledgeStore $store, string $source): JsonResponse
    {
        return $this->answer(['source'=>$store->detail($store->find($this->user($request),$source))]);
    }

    public function create(Request $request, AiKnowledgeStore $store): JsonResponse
    {
        $user = $this->user($request);
        $data = $this->input($request,['title','body']);
        $source = $store->create($user,$this->title($data['title']),$this->body($data['body']));
        return $source ? $this->answer(['source'=>$store->detail($source)],201) : $this->answer(['code'=>'limit'],422);
    }

    public function update(Request $request, AiKnowledgeStore $store, string $source): JsonResponse
    {
        $item = $store->find($this->user($request),$source);
        $data = $this->input($request,['title','body','revision']);
        $updated = $store->update($item,$this->revision($data['revision']),$this->title($data['title']),$this->body($data['body']));
        return $updated ? $this->answer(['source'=>$store->detail($updated)]) : $this->answer(['code'=>'conflict'],409);
    }

    public function destroy(Request $request, AiKnowledgeStore $store, string $source): JsonResponse
    {
        $item = $store->find($this->user($request),$source);
        $data = $this->input($request,['revision']);
        return $store->delete($item,$this->revision($data['revision']))
            ? $this->answer(['deleted'=>true]) : $this->answer(['code'=>'conflict'],409);
    }
}
