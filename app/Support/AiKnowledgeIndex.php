<?php

namespace App\Support;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/** Explicitly built, revision-bound source indexes. No model or background work here. */
final class AiKnowledgeIndex
{
    public const ALGORITHM = 1;
    public const MAX_CHUNKS = 4;
    public const MAX_DIMENSIONS = 1024;

    public static function chunks(array $source): array
    {
        $text = AiSemanticRank::inputs('index', [$source])[1];
        // Use the already validated title/body, slicing by Unicode code points.
        $title = $source['title'];
        $body = substr($text, strlen($title)+1);
        $chunks = [];
        for ($offset = 0; $offset < mb_strlen($body); $offset += 720) {
            $chunks[] = $title."\n".mb_substr($body, $offset, 800);
            if ($offset + 800 >= mb_strlen($body)) break;
        }
        if (count($chunks) < 1 || count($chunks) > self::MAX_CHUNKS) throw new RuntimeException('Invalid chunks');
        return $chunks;
    }

    public static function digest(mixed $value): bool
    {
        return is_string($value) && preg_match('/^[a-f0-9]{64}$/D', $value) === 1;
    }

    public static function validate(mixed $vectors, int $count): array
    {
        if ($count < 1 || $count > self::MAX_CHUNKS || !is_array($vectors) || !array_is_list($vectors) || count($vectors) !== $count ||
            !is_array($vectors[0]) || count($vectors[0]) > self::MAX_DIMENSIONS) throw new RuntimeException('Invalid index vectors');
        // The existing rank validator also checks finite values, shape and nonzero norm.
        AiSemanticRank::order([$vectors[0], ...$vectors], $count);
        return $vectors;
    }

    /** Rank one result per source by its best chunk; stable ties in snapshot order. */
    public static function rank(array $query, array $entries): array
    {
        self::validate([$query], 1);
        if (count($entries) > AiKnowledgeStore::MAX_SOURCES) throw new RuntimeException('Invalid index size');
        $norm = static fn (array $v) => sqrt(array_sum(array_map(static fn ($x) => $x*$x, $v)));
        $qn = $norm($query);
        $rank = [];
        foreach ($entries as $i=>$entry) {
            $vectors = self::validate($entry['vectors'], count($entry['vectors']));
            $best = -2.0; $part = 0;
            foreach ($vectors as $j=>$v) {
                if (count($v) !== count($query)) throw new RuntimeException('Index dimensions changed');
                $vn = $norm($v); $score = 0.0;
                foreach ($v as $k=>$value) $score += ($value/$vn)*($query[$k]/$qn);
                if ($score > $best) { $best = $score; $part = $j+1; }
            }
            $rank[] = ['i'=>$i,'score'=>$best,'part'=>$part,'parts'=>count($vectors)];
        }
        usort($rank, static fn($a,$b)=>($b['score']<=>$a['score']) ?: ($a['i']<=>$b['i']));
        return array_map(static fn($r)=>['index'=>$r['i'],'part'=>$r['part'],'parts'=>$r['parts']], $rank);
    }

    private function owned(int $user)
    {
        return DB::table('ai_knowledge_indexes as i')->join('ai_knowledge_sources as s','i.source_id','=','s.id')
            ->where('s.user_id',$user)->whereColumn('i.revision','s.revision');
    }

    /** Internal metadata snapshot; never select vector ciphertext for status. */
    public function state(int $user): array
    {
        return $this->owned($user)->orderBy('i.source_id')->limit(AiKnowledgeStore::MAX_SOURCES)
            ->get(['i.source_id as id','i.revision','i.generation'])->map(static fn($r)=>['id'=>$r->id,'revision'=>(int)$r->revision,'generation'=>$r->generation])->all();
    }

    public function publicState(int $user): array
    {
        return array_map(static fn($r)=>['id'=>$r['id'],'revision'=>$r['revision']],$this->state($user));
    }

    public function save(int $user, string $id, int $revision, string $digest, array $vectors): bool
    {
        if (!self::digest($digest)) throw new RuntimeException('Invalid model digest');
        self::validate($vectors,count($vectors));
        return DB::transaction(function() use($user,$id,$revision,$digest,$vectors){
            $source = DB::table('ai_knowledge_sources')->where('user_id',$user)->where('id',$id)->lockForUpdate()->first();
            if (!$source || (int)$source->revision !== $revision) return false;
            DB::table('ai_knowledge_indexes')->updateOrInsert(['source_id'=>$id],[
                'revision'=>$revision,'generation'=>(string)Str::uuid(),'digest'=>$digest,'algorithm'=>self::ALGORITHM,
                'vectors'=>Crypt::encryptString(json_encode($vectors, JSON_THROW_ON_ERROR)),
            ]);
            return true;
        });
    }

    public function remove(int $user, string $id, int $revision): bool
    {
        return DB::transaction(function() use($user,$id,$revision){
            $s = DB::table('ai_knowledge_sources')->where('user_id',$user)->where('id',$id)->lockForUpdate()->first();
            if (!$s || (int)$s->revision !== $revision) return false;
            DB::table('ai_knowledge_indexes')->where('source_id',$id)->delete();
            return true;
        });
    }

    /** Read only current owner-scoped entries. Source titles are fetched separately. */
    public function snapshot(int $user, string $digest): array
    {
        $rows = $this->owned($user)->where('i.digest',$digest)->where('i.algorithm',self::ALGORITHM)->orderBy('i.source_id')->limit(AiKnowledgeStore::MAX_SOURCES)
            ->get(['i.source_id as id','i.revision','i.generation','i.vectors']);
        return $rows->map(static function($r){
            if (strlen($r->vectors)>250000) throw new RuntimeException('Index size limit');
            $vectors=json_decode(Crypt::decryptString($r->vectors),true,32,JSON_THROW_ON_ERROR);
            return ['id'=>$r->id,'revision'=>(int)$r->revision,'generation'=>$r->generation,'vectors'=>self::validate($vectors,is_array($vectors)?count($vectors):0)];
        })->all();
    }
}
