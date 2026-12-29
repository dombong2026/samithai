<?php

namespace App\Support;

final class AiResponseLimits
{
    public const USER_CHARS = 4000;
    public const PROVIDER_CHARS = 24000;
    // Allow room for document reference-check notes.
    public const REPLY_CHARS = 24576;
    public const EXTERNAL_TOKENS = 4096;
    public const LOCAL_TOKENS = 1536;
    public const LOCAL_CONTEXT = 16000;
    public const EXTERNAL_CONTEXT = 36000;

    public static function truncated(mixed $reason, mixed $tokens, int $limit): bool
    {
        return in_array($reason, ['length', 'max_tokens', 'max_output_tokens'], true)
            || ($reason === null && is_int($tokens) && $tokens === $limit);
    }

    /** Keep role order and the newest turn; if necessary retain the newest reply's tail. */
    public static function context(array $messages, int $limit): array
    {
        $system = ($messages[0]['role'] ?? null) === 'system' ? [array_shift($messages)] : [];
        $messages = array_map(static fn ($m) => ['role' => $m['role'], 'content' => $m['content']], $messages);
        $size = static fn (array $items) => array_sum(array_map(static fn ($m) => mb_strlen($m['content']), $items));
        while (count($messages) > 3 && (count($messages) + count($system) > 11 || $size([...$system, ...$messages]) > $limit)) {
            $messages = array_slice($messages, 2);
        }
        if (count($messages) === 3 && $size([...$system, ...$messages]) > $limit) {
            $prefix = "[Earlier part omitted from model context]\n";
            $remaining = $limit - $size([...$system, $messages[0], $messages[2]]) - mb_strlen($prefix);
            if ($remaining > 0) {
                $messages[1]['content'] = $prefix.mb_substr($messages[1]['content'], -$remaining);
            } else {
                $messages = [$messages[2]];
            }
        }

        return [...$system, ...$messages];
    }
}
