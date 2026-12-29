<?php

namespace App\Support;

/** Server-owned, bounded language guidance for Web chat and writing tools. */
final class AiLanguagePreference
{
    private const GUIDANCE = 'Answer in natural, idiomatic standard Khmer with a neutral, professional tone, as a Cambodian writer would. Use familiar modern Cambodian vocabulary, complete sentences, clear paragraphs and Khmer punctuation (។). Preserve facts, numbers, names, relationships and negation. Do not invent Khmer words, transliterate ordinary words, repeat fragments, or use unnecessary English. Retain established technical names when useful. Translate the requested text first; explain nuance only when asked. សូមប្រើភាសាខ្មែរបែបធម្មជាតិ ច្បាស់លាស់ សមរម្យ និងងាយយល់។ រៀបរាប់គំនិតឱ្យបានគ្រប់គ្រាន់ និងត្រឹមត្រូវ។ Example of the register: ការអានសៀវភៅជួយបង្កើនចំណេះដឹង និងពង្រឹងសមត្ថភាពក្នុងការគិត។ Follow the requested format and language.';

    private const TRANSLATION_GUIDANCE = 'Translate into natural, idiomatic standard Khmer with a neutral, professional Cambodian register. Translate the meaning, not each word mechanically. Preserve names, numbers, dates, units, negation, relationships, terminology and formatting. Use familiar Khmer vocabulary and complete sentences; keep necessary technical names unchanged. Do not add facts, explanations, invented words or needless source-language text. Example: “The meeting has been postponed until Friday.” → “កិច្ចប្រជុំត្រូវបានពន្យារពេលរហូតដល់ថ្ងៃសុក្រ។” បកប្រែឱ្យបានត្រឹមត្រូវ ច្បាស់លាស់ និងងាយយល់។ Return only the translation.';

    /** Respect an explicitly requested target over locale or detected script. */
    private static function explicitTarget(string $source): ?string
    {
        preg_match_all('/\b(?:in|into|to|using|write|speak)\s+(?:the\s+)?(?:(?:natural|fluent|professional|neutral|standard|idiomatic|formal|conversational|clear)\s+){0,4}(Khmer|Cambodian|English|French|Chinese|Japanese|Korean|Vietnamese|Thai|Spanish)\b|ជា(?:ភាសា)?\s*(ខ្មែរ|អង់គ្លេស|បារាំង|ចិន|ជប៉ុន|កូរ៉េ|វៀតណាម|ថៃ|អេស្ប៉ាញ)/iu', $source, $matches, PREG_SET_ORDER);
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

    public static function context(array $context, string $source, string $locale, ?array $task = null, int $maxChars = AiResponseLimits::LOCAL_CONTEXT): array
    {
        if (!self::prefersKhmer($context, $source, $locale, $task)) {
            return $context;
        }

        $system = [
            'role' => 'system',
            'content' => ($task['kind'] ?? null) === 'translator' ? self::TRANSLATION_GUIDANCE : self::GUIDANCE,
        ];

        return AiResponseLimits::context([$system, ...$context], $maxChars);
    }

    /** Server-owned guidance only; explicit non-Khmer and evidence/code tasks are not reviewed here. */
    public static function requiresReview(array $context): bool
    {
        return ($context[0]['role'] ?? null) === 'system'
            && in_array($context[0]['content'] ?? null, [self::GUIDANCE, self::TRANSLATION_GUIDANCE], true);
    }

    /**
     * Optional operator acceptance gate: a model tag is not proof of Khmer fluency.
     * The qualified list must be populated only after digest and live native-language review.
     * Default off preserves the existing deployment until independently approved.
     */
    public static function modelReviewed(array $context, string $model): bool
    {
        return !self::requiresReview($context) || config('ai_workspace.khmer_review_required') !== true
            || in_array($model, config('ai_workspace.khmer_models', []), true);
    }

    /**
     * Reject only clear language mismatch, substantial repeated lines or an echoed
     * original-writing request. This is NOT a grammar/semantic fluency classifier.
     * Do not reject short names, literal quotations, or requested code/format examples.
     */
    public static function failedReply(array $context, string $source, string $reply, ?array $task = null): bool
    {
        if (!self::requiresReview($context)) {
            return false;
        }
        if (self::echoedWritingRequest($context, $source, $reply, $task)) {
            return true;
        }
        $khmerTranslation = ($task['kind'] ?? null) === 'translator' && ($task['secondary'] ?? null) === 'km';
        // A structured translation source is data, not an instruction to bypass review.
        if (!$khmerTranslation && preg_match('/\b(?:repeat|copy|quote|transcribe|verbatim|exactly|code only|return only code)\b|ចម្លង|ដដែល|តាមពាក្យដើម|កូដតែប៉ុណ្ណោះ/iu', $source)) {
            return false;
        }

        // Independent Khmer letters, not diacritics, digits or punctuation.
        $khmer = preg_match_all('/[\x{1780}-\x{17B3}]/u', $reply);
        $letters = preg_match_all('/\p{L}/u', $reply);
        if ($letters >= 24 && $khmer === 0) {
            return true;
        }
        if ($letters >= 80 && $khmer < 8) {
            return true;
        }

        // Structured translation targets remain authoritative even if the source
        // contains words like “copy”, “English explanation” or “bilingual”. Allow
        // named entities, but reject long replies with mostly foreign-language prose.
        if ($khmerTranslation && $letters >= 80 && $khmer / $letters < 0.35) {
            return true;
        }
        if (!$khmerTranslation && self::explicitTarget($source) === 'km' && $letters >= 80
            && $khmer / $letters < 0.25
            && !preg_match('/\b(?:bilingual|both languages|side.by.side|code|English explanation)\b|ពីរភាសា|ទាំងពីរភាសា/iu', $source)) {
            return true;
        }

        $seen = [];
        foreach (preg_split('/\R/u', $reply) ?: [] as $line) {
            $line = preg_replace('/^\s*(?:[-*+]|\d+[.)])\s*/u', '', $line) ?? '';
            $line = preg_replace('/[\p{Z}\p{P}\s]+/u', '', $line) ?? '';
            if (mb_strlen($line) >= 12) {
                $seen[$line] = ($seen[$line] ?? 0) + 1;
                if ($seen[$line] >= 3) {
                    return true;
                }
            }
        }

        // Khmer prose is often a single paragraph with no spaces after ។.
        // Detect obvious sentence loops, not ordinary repeated vocabulary.
        // Repeated text in source material can be an intentional translation.
        if (!$khmerTranslation && !preg_match('/\\b(?:practice|chant|song|poem|refrain)\\b|ហាត់|កំណាព្យ/iu', $source)) {
            $sentences = preg_split('/[។!?]+/u', $reply) ?: [];
            $seen = [];
            foreach ($sentences as $sentence) {
                $sentence = preg_replace('/[\\p{Z}\\p{P}\\s]+/u', '', $sentence) ?? '';
                if (mb_strlen($sentence) >= 12 && preg_match('/\\p{Khmer}/u', $sentence)) {
                    $seen[$sentence] = ($seen[$sentence] ?? 0) + 1;
                    if ($seen[$sentence] >= 3) {
                        return true;
                    }
                }
            }
        }

        return false;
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
