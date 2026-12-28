<?php

namespace App\Support;

use App\Models\AiConversation;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

final class AiConversationStore
{
    public const MAX_CONVERSATIONS = 100;
    public const MAX_MESSAGES = 80;

    private function owned(int $user): Builder
    {
        return AiConversation::query()->where('user_id', $user);
    }

    public function list(int $user): array
    {
        return $this->owned($user)->orderByDesc('updated_at')->orderByDesc('id')
            ->limit(self::MAX_CONVERSATIONS)
            ->get(['id', 'title', 'last_model', 'revision', 'created_at', 'updated_at'])
            ->map(fn (AiConversation $chat) => $this->summary($chat))->all();
    }

    /**
     * Search only the authenticated owner's bounded, completed history.
     * Decrypt small batches in memory; never store search terms or an index.
     * Summaries only: no matching message text is returned.
     */
    public function search(int $user, string $query): array
    {
        $matches = [];
        foreach ($this->owned($user)->lazyById(2, 'id')->take(self::MAX_CONVERSATIONS) as $chat) {
            if (mb_stripos($chat->title, $query, 0, 'UTF-8') !== false) {
                $matches[] = $this->summary($chat);
                continue;
            }
            foreach ($chat->messages as $message) {
                if (mb_stripos($message['content'], $query, 0, 'UTF-8') !== false) {
                    $matches[] = $this->summary($chat);
                    break;
                }
            }
        }
        usort($matches, static fn (array $a, array $b) =>
            strcmp($b['updated_at'], $a['updated_at']) ?: strcmp($b['id'], $a['id']));
        return $matches;
    }

    public function find(int $user, string $id): AiConversation
    {
        return $this->owned($user)->whereKey($id)->firstOrFail();
    }

    public function create(int $user, string $title): ?AiConversation
    {
        return DB::transaction(function () use ($user, $title) {
            // Serialize account creates on MySQL. SQLite's transaction/write lock is
            // fail-closed; production multi-worker operation requires tested MySQL.
            User::query()->whereKey($user)->lockForUpdate()->firstOrFail();
            if ($this->owned($user)->count() >= self::MAX_CONVERSATIONS) {
                return null;
            }
            $chat = new AiConversation;
            $chat->forceFill([
                'id' => (string) Str::uuid(), 'user_id' => $user,
                'title' => $title, 'messages' => [], 'revision' => 0,
            ])->save();

            return $chat;
        });
    }

    public function summary(AiConversation $chat): array
    {
        return [
            'id' => $chat->id,
            'title' => $chat->title,
            'last_model' => $chat->last_model,
            'revision' => $chat->revision,
            'updated_at' => $chat->updated_at->toIso8601String(),
        ];
    }

    public function detail(AiConversation $chat): array
    {
        return [...$this->summary($chat), 'messages' => $chat->messages];
    }

    public function rename(AiConversation $chat, int $revision, string $title): ?AiConversation
    {
        if ($chat->revision !== $revision) {
            return null;
        }
        $chat->title = $title;
        return $this->compareAndSwap($chat, $revision, ['title']);
    }

    public function delete(AiConversation $chat, int $revision): bool
    {
        if ($chat->revision !== $revision) {
            return false;
        }
        return $this->owned((int) $chat->user_id)->whereKey($chat->id)
            ->where('revision', $revision)->delete() === 1;
    }

    public function append(AiConversation $chat, int $revision, string $model, string $prompt, string $reply): ?AiConversation
    {
        if (count($chat->messages) + 2 > self::MAX_MESSAGES) {
            throw new LogicException('Conversation limit');
        }
        $chat->messages = [...$chat->messages, ['role' => 'user', 'content' => $prompt],
            ['role' => 'assistant', 'content' => $reply]];
        $chat->last_model = $model;

        return $this->compareAndSwap($chat, $revision, ['messages', 'last_model']);
    }

    private function compareAndSwap(AiConversation $chat, int $revision, array $columns): ?AiConversation
    {
        $chat->revision = $revision + 1;
        $chat->updated_at = now();
        // Use the model's already-encrypted raw attributes with a conditional DB
        // update. No stale overwrite if another tab renamed/deleted/appended.
        $raw = $chat->getAttributes();
        $values = array_intersect_key($raw, array_flip([...$columns, 'revision', 'updated_at']));
        $count = $this->owned((int) $chat->user_id)->whereKey($chat->id)
            ->where('revision', $revision)->update($values);
        return $count === 1 ? $chat : null;
    }

    public function context(AiConversation $chat, string $prompt): array
    {
        $recent = array_slice($chat->messages, -10);
        $user = ['role' => 'user', 'content' => $prompt];
        while ($recent && array_sum(array_map(static fn ($m) => mb_strlen($m['content']), [...$recent, $user])) > 16000) {
            $recent = array_slice($recent, 2);
        }
        return [...$recent, $user];
    }
}
