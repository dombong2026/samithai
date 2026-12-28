<?php

namespace App\Http\Controllers;

use App\Support\AiDocumentPrompt;
use App\Support\AiKnowledgeStore;
use App\Support\HostedOllama;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;
use Throwable;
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

    public function semantic(Request $request, AiKnowledgeStore $store, HostedOllama $ollama): JsonResponse
    {
        $user = $this->user($request);
        abort_unless(config('ai_workspace.semantic_enabled') === true, 404);
        $query = $this->title($this->input($request, ['query'])['query']);
        $sources = $store->semanticCandidates($user);
        if ($sources === []) {
            return $this->answer(['sources'=>[],'examined'=>0]);
        }
        // Use the same global hosted inference lock as chat; no background indexing.
        $lock = Cache::lock('samith-ai-v2:inference', 60);
        if (!$lock->get()) {
            return $this->answer(['code'=>'busy'],429);
        }
        try {
            $order = $ollama->semanticOrder($query, $sources);
            $picks = array_map(static fn ($s) => ['id'=>$s['id'],'revision'=>$s['revision']], $sources);
            $latest = $store->selection($user, $picks);
            if ($latest === null || $latest !== $sources) {
                return $this->answer(['code'=>'conflict'],409);
            }
            $summaries = [];
            foreach ($order as $index) {
                $source = $sources[$index];
                unset($source['body']);
                $summaries[] = $source;
            }
            return $this->answer(['sources'=>$summaries,'examined'=>count($sources)]);
        } catch (InvalidArgumentException) {
            return $this->answer(['code'=>'model'],422);
        } catch (Throwable) {
            // Do not log upstream content, source body, query, vectors or errors.
            return $this->answer(['code'=>'unavailable'],503);
        } finally {
            $lock->release();
        }
    }

    public function selection(Request $request, AiKnowledgeStore $store): JsonResponse
    {
        $user = $this->user($request);
        $data = $this->input($request, ['sources']);
        $picks = $data['sources'];
        abort_unless(is_array($picks) && array_is_list($picks) && count($picks) >= 1 && count($picks) <= 3, 422);
        $seen = [];
        foreach ($picks as $pick) {
            abort_unless(is_array($pick) && count($pick) === 2 && array_key_exists('id', $pick) &&
                array_key_exists('revision', $pick) && is_string($pick['id']) &&
                preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/D', $pick['id']) &&
                !isset($seen[$pick['id']]), 422);
            $this->revision($pick['revision']);
            $seen[$pick['id']] = true;
        }
        $sources = $store->selection($user, $picks);
        // Missing, cross-account and stale selections all have the same response.
        return $sources === null ? $this->answer(['code'=>'conflict'],409) : $this->answer(['sources'=>$sources]);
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
