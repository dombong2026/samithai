<?php

namespace App\Support;

/** Server-owned, bounded language guidance for Web chat and writing tools. */
final class AiLanguagePreference
{
    private const GUIDANCE = 'When Khmer is requested or is the user\'s language, respond in natural, idiomatic standard Khmer. Use correct spelling, grammar and punctuation, clear paragraphs and an appropriate level of formality. Answer the request rather than repeating it; do not invent Khmer words. Avoid unnecessary repetition and mixing in English. Follow explicit instructions to respond in another language. If unsure of a fact or wording, say so rather than inventing information.';

    private const TRANSLATION_GUIDANCE = 'Translate into natural, idiomatic standard Khmer. Preserve the original meaning, names, technical terms and formatting. Use natural Cambodian syntax and appropriate formality. Return only the requested translation.';

    /** Respect an explicitly requested target over locale or detected script. */
    private static function explicitTarget(string $source): ?string
    {
        preg_match_all('/\b(?:in|into|to|using|write|speak)\s+(?:the\s+)?(Khmer|Cambodian|English|French|Chinese|Japanese|Korean|Vietnamese|Thai|Spanish)\b|ជាភាសា\s*(ខ្មែរ|អង់គ្លេស|បារាំង|ចិន|ជប៉ុន|កូរ៉េ|វៀតណាម|ថៃ|អេស្ប៉ាញ)/iu', $source, $matches, PREG_SET_ORDER);
        if ($matches === []) {
            return null;
        }
        $last = end($matches);
        $name = mb_strtolower($last[1] !== '' ? $last[1] : ($last[2] ?? ''), 'UTF-8');

        return in_array($name, ['khmer', 'cambodian', 'ខ្មែរ'], true) ? 'km' : 'other';
    }

    private static function prefersKhmer(array $context, string $source, string $locale, ?array $task): bool
    {
        // Structured translation and evidence tasks have explicit targets.
        // Never override those or change code/document prompt contracts.
        if ($task !== null) {
            if (($task['kind'] ?? null) === 'translator') {
                return ($task['secondary'] ?? null) === 'km';
            }
            if (($task['kind'] ?? null) !== 'writer') {
                return false;
            }
        }
        $explicit = self::explicitTarget($source);
        if ($explicit !== null) {
            return $explicit === 'km';
        }
        if ($locale === 'km' || preg_match('/\p{Khmer}/u', $source)) {
            return true;
        }

        // Continue Khmer for a bounded, language-neutral follow-up. Ordinary
        // English questions in a mixed-language chat retain their own language.
        if ($task === null && preg_match('/^(?:please\s+)?(?:continue|more|go on|make it shorter|make it longer|more details|simplify|expand|try again)[.!?\s]*$/iD', trim($source))) {
            foreach (array_reverse(array_slice($context, 0, -1)) as $message) {
                if (($message['role'] ?? null) !== 'user') {
                    continue;
                }
                $previous = (string) ($message['content'] ?? '');
                $target = self::explicitTarget($previous);

                return $target !== null ? $target === 'km' : preg_match('/\p{Khmer}/u', $previous) === 1;
            }
        }

        return false;
    }

    public static function context(array $context, string $source, string $locale, ?array $task = null): array
    {
        if (!self::prefersKhmer($context, $source, $locale, $task)) {
            return $context;
        }

        $system = [
            'role' => 'system',
            'content' => ($task['kind'] ?? null) === 'translator' ? self::TRANSLATION_GUIDANCE : self::GUIDANCE,
        ];

        // Preserve the established limits of 11 context messages and 16,000
        // characters. Remove only oldest complete user/assistant pairs.
        while (count($context) > 1 && (count($context) >= 11 ||
            array_sum(array_map(static fn ($m) => mb_strlen($m['content']), [$system, ...$context])) > 16000)) {
            $context = array_slice($context, 2);
        }

        return [$system, ...$context];
    }

    /**
     * Narrow quality safeguard: detect a long request (or substantial exact
     * prefix) echoed as the entire answer to a Khmer original-writing request.
     * Do not judge grammar or reject quotations, translations, rewrites, code,
     * evidence tasks or short legitimate answers. No retry or extra inference.
     */
    public static function echoedWritingRequest(array $context, string $source, string $reply, ?array $task): bool
    {
        if (($context[0]['role'] ?? null) !== 'system' || ($context[0]['content'] ?? null) !== self::GUIDANCE) {
            return false;
        }
        if ($task !== null && (($task['kind'] ?? null) !== 'writer' || ($task['primary'] ?? null) !== 'draft')) {
            return false;
        }
        if (preg_match('/\b(?:repeat|copy|quote|transcribe|verbatim|exactly)\b|ចម្លង|ដដែល|តាមពាក្យដើម/iu', $source)) {
            return false;
        }
        if (!preg_match('/^(?:please\s+)?(?:write|draft|compose|create)\b|^សូម\s*(?:សរសេរ|តែង|បង្កើត)/iu', trim($source))) {
            return false;
        }
        $normalized = static fn (string $text): string => preg_replace('/[\p{Z}\p{P}\s]+/u', '', mb_strtolower($text, 'UTF-8')) ?? '';
        $input = $normalized($source);
        $output = $normalized($reply);
        $inputLength = mb_strlen($input);
        $outputLength = mb_strlen($output);

        return $inputLength >= 30 && $outputLength >= 24
            && $outputLength >= (int) ceil($inputLength / 2)
            && str_starts_with($input, $output);
    }
}
