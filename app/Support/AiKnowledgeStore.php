<?php

namespace App\Support;

use App\Models\AiKnowledgeSource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Private, bounded excerpt storage. No embedding, model, file or network access. */
final class AiKnowledgeStore
{
    public const MAX_SOURCES = 50;
    public const MAX_REVISION = 1000000;

    private function owned(int $user): Builder
    {
        return AiKnowledgeSource::query()->where('user_id', $user);
    }

    public function list(int $user, string $query = ''): array
    {
        $columns = ['id', 'title', 'revision', 'updated_at'];
        if ($query !== '') {
            $columns[] = 'body';
        }
        $sources = $this->owned($user)->orderByDesc('updated_at')->orderByDesc('id')
            ->limit(self::MAX_SOURCES)->get($columns);
        if ($query !== '') {
            $sources = $sources->filter(static fn (AiKnowledgeSource $source) =>
                mb_stripos($source->title, $query, 0, 'UTF-8') !== false ||
                mb_stripos($source->body, $query, 0, 'UTF-8') !== false);
        }
        return $sources->map(fn (AiKnowledgeSource $source) => $this->summary($source))->values()->all();
    }

    private function summary(AiKnowledgeSource $source): array
    {
        return ['id'=>$source->id, 'title'=>$source->title, 'revision'=>$source->revision,
            'updated_at'=>$source->updated_at->toIso8601String()];
    }

    public function detail(AiKnowledgeSource $source): array
    {
        return [...$this->summary($source), 'body'=>$source->body];
    }

    public function semanticCandidates(int $user): array
    {
        return $this->owned($user)->orderByDesc('updated_at')->orderByDesc('id')
            ->limit(AiSemanticRank::MAX_CANDIDATES)->get()
            ->map(fn (AiKnowledgeSource $source) => $this->detail($source))->all();
    }

    /** One owner-scoped read, ordered exactly as requested; never return a partial selection. */
    public function selection(int $user, array $picks): ?array
    {
        $sources = $this->owned($user)->whereIn('id', array_column($picks, 'id'))->get()->keyBy('id');
        if ($sources->count() !== count($picks)) {
            return null;
        }
        $result = [];
        foreach ($picks as $pick) {
            $source = $sources->get($pick['id']);
            if (!$source || $source->revision !== $pick['revision']) {
                return null;
            }
            $result[] = $this->detail($source);
        }
        return $result;
    }

    public function find(int $user, string $id): AiKnowledgeSource
    {
        return $this->owned($user)->whereKey($id)->firstOrFail();
    }

    public function create(int $user, string $title, string $body): ?AiKnowledgeSource
    {
        return DB::transaction(function () use ($user, $title, $body) {
            User::query()->whereKey($user)->lockForUpdate()->firstOrFail();
            if ($this->owned($user)->count() >= self::MAX_SOURCES) {
                return null;
            }
            $source = new AiKnowledgeSource;
            $source->forceFill(['id'=>(string) Str::uuid(), 'user_id'=>$user, 'title'=>$title,
                'body'=>$body, 'revision'=>0])->save();
            return $source;
        });
    }

    public function update(AiKnowledgeSource $source, int $revision, string $title, string $body): ?AiKnowledgeSource
    {
        if ($source->revision !== $revision || $revision >= self::MAX_REVISION) {
            return null;
        }
        $source->forceFill(['title'=>$title,'body'=>$body,'revision'=>$revision+1,'updated_at'=>now()]);
        $raw = array_intersect_key($source->getAttributes(), array_flip(['title','body','revision','updated_at']));
        return DB::transaction(function () use ($source,$revision,$raw) {
            $updated = $this->owned((int) $source->user_id)->whereKey($source->id)->where('revision',$revision)->update($raw);
            if ($updated !== 1) return null;
            DB::table('ai_knowledge_indexes')->where('source_id',$source->id)->delete();
            return $source;
        });
    }

    public function delete(AiKnowledgeSource $source, int $revision): bool
    {
        return $this->owned((int) $source->user_id)->whereKey($source->id)->where('revision',$revision)->delete() === 1;
    }
}
