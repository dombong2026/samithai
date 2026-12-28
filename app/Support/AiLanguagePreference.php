<?php

namespace App\Support;

/** Server-owned language guidance for free-form workspace chat only. */
final class AiLanguagePreference
{
    public static function context(array $context, string $source, string $locale): array
    {
        if ($locale !== 'km' && ! preg_match('/\p{Khmer}|\b(?:in|into|using|write|speak)\s+(?:the\s+)?Khmer\b/iu', $source)) {
            return $context;
        }

        $system = [
            'role' => 'system',
            'content' => 'When Khmer is requested or is the user\'s language, respond in natural, idiomatic standard Khmer. Use correct spelling, grammar and punctuation, clear paragraphs and an appropriate level of formality. Preserve the intended meaning; avoid unnecessary repetition and mixing in English. Follow explicit instructions to respond in another language. If unsure of a fact or wording, say so rather than inventing information.',
        ];

        // Preserve the established limits of 11 context messages and 16,000
        // characters. Remove only oldest complete user/assistant pairs.
        while (count($context) > 1 && (count($context) >= 11 ||
            array_sum(array_map(static fn ($m) => mb_strlen($m['content']), [$system, ...$context])) > 16000)) {
            $context = array_slice($context, 2);
        }

        return [$system, ...$context];
    }
}
