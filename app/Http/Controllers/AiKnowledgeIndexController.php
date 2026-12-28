<?php

namespace App\Http\Controllers;

use App\Support\AiKnowledgeIndex;
use App\Support\AiKnowledgeStore;
use App\Support\HostedOllama;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;
use Throwable;

/** Explicit per-source indexing; no durable query log, vectors never reach the client. */
final class AiKnowledgeIndexController extends Controller
{
    private function user(Request $request): int
    {
        abort_unless(config('ai_workspace.enabled') === true,404);
        return (int)$request->user()->getAuthIdentifier();
    }
    private function enabled(): void
    {
        abort_unless(config('ai_workspace.semantic_enabled') === true && config('ai_workspace.index_enabled') === true,404);
    }
    private function answer(array $data,int $status=200): JsonResponse
    {
        return response()->json($data,$status)->header('Cache-Control','private, no-store');
    }
    private function value(Request $r,string $key): mixed
    {
        abort_unless($r->isJson(),415);
        $data=$r->json()->all();
        abort_unless(array_keys($data)===[$key],422);
        return $data[$key];
    }
    private function revision(Request $r): int
    {
        $rev=$this->value($r,'revision');
        abort_unless(is_int($rev)&&$rev>=0&&$rev<=AiKnowledgeStore::MAX_REVISION,422);
        return $rev;
    }
    private function locked(callable $fn): JsonResponse
    {
        $lock=Cache::lock('samith-ai-v2:inference',75);
        if (!$lock->get()) return $this->answer(['code'=>'busy'],429);
        try { return $fn(); }
        catch (InvalidArgumentException) { return $this->answer(['code'=>'model'],422); }
        catch (Throwable) { return $this->answer(['code'=>'unavailable'],503); }
        finally { $lock->release(); }
    }

    public function state(Request $r,AiKnowledgeIndex $index): JsonResponse
    {
        // Metadata and deletion remain available when creation/search is disabled.
        return $this->answer(['indexed'=>$index->publicState($this->user($r))]);
    }
    public function build(Request $r,string $source,AiKnowledgeStore $store,AiKnowledgeIndex $index,HostedOllama $ollama): JsonResponse
    {
        $user=$this->user($r);$this->enabled();$revision=$this->revision($r);
        $item=$store->detail($store->find($user,$source));
        if ($item['revision']!==$revision) return $this->answer(['code'=>'conflict'],409);
        return $this->locked(function() use($user,$source,$revision,$item,$index,$ollama){
            $result=$ollama->indexEmbedding(AiKnowledgeIndex::chunks($item));
            return $index->save($user,$source,$revision,$result['digest'],$result['vectors'])
                ? $this->answer(['indexed'=>$index->publicState($user)]) : $this->answer(['code'=>'conflict'],409);
        });
    }
    public function remove(Request $r,string $source,AiKnowledgeIndex $index): JsonResponse
    {
        $user=$this->user($r);$revision=$this->revision($r);
        return $this->locked(fn()=> $index->remove($user,$source,$revision)
            ? $this->answer(['indexed'=>$index->publicState($user)]) : $this->answer(['code'=>'conflict'],409));
    }
    public function search(Request $r,AiKnowledgeIndex $index,AiKnowledgeStore $store,HostedOllama $ollama): JsonResponse
    {
        $user=$this->user($r);$this->enabled();
        $query=$this->value($r,'query');
        abort_unless(is_string($query)&&mb_check_encoding($query,'UTF-8')&&trim($query)!==''&&mb_strlen($query)<=100&&!preg_match('/[\x00-\x1f\x7f]/',$query),422);
        $query=trim($query);
        return $this->locked(function() use($user,$query,$index,$store,$ollama){
            $before=$index->state($user);
            if ($before===[]) return $this->answer(['sources'=>[],'examined'=>0,'stale'=>0]);
            $result=$ollama->indexEmbedding([$query]);
            $entries=$index->snapshot($user,$result['digest']);
            $ranks=AiKnowledgeIndex::rank($result['vectors'][0],$entries);
            $picks=array_map(static fn($e)=>['id'=>$e['id'],'revision'=>$e['revision']],$entries);
            $sources=$picks===[]?[]:$store->selection($user,$picks);
            if ($sources===null || $index->state($user)!==$before) return $this->answer(['code'=>'conflict'],409);
            $summaries=[];
            foreach($ranks as $rank){
                $s=$sources[$rank['index']];unset($s['body']);
                $summaries[]=$s+['part'=>$rank['part'],'parts'=>$rank['parts']];
            }
            return $this->answer(['sources'=>$summaries,'examined'=>count($entries),'stale'=>count($before)-count($entries)]);
        });
    }
}
