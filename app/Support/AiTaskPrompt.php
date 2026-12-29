<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

/**
 * Compile fixed task choices at the trusted application boundary.
 * Raw user text is data, not executable code or an upstream configuration.
 */
final class AiTaskPrompt
{
    public const MAX_INPUT = 3600;

    private const OPTIONS = [
        'writer' => [
            'primary' => [
                'draft' => 'Draft',
                'rewrite' => 'Rewrite',
                'summarize' => 'Summarize',
                'outline' => 'Outline',
            ],
            'secondary' => [
                'professional' => 'Professional',
                'neutral' => 'Neutral',
                'concise' => 'Concise',
                'friendly' => 'Friendly',
            ],
        ],
        'developer' => [
            'primary' => [
                'explain' => 'Explain',
                'review' => 'Review',
                'debug' => 'Debug',
                'implement' => 'Implement',
            ],
            'secondary' => [
                'auto' => 'Auto / unspecified',
                'javascript' => 'JavaScript',
                'typescript' => 'TypeScript',
                'php' => 'PHP',
                'python' => 'Python',
                'sql' => 'SQL',
                'swift' => 'Swift',
                'csharp' => 'C#',
                'rust' => 'Rust',
                'go' => 'Go',
            ],
        ],
        'translator' => [
            'primary' => [
                'auto' => 'Auto-detect',
                'en' => 'English',
                'km' => 'Khmer',
                'fr' => 'French',
                'zh' => 'Chinese',
                'ja' => 'Japanese',
                'ko' => 'Korean',
                'vi' => 'Vietnamese',
                'th' => 'Thai',
                'es' => 'Spanish',
            ],
            'secondary' => [
                'en' => 'English',
                'km' => 'Khmer',
                'fr' => 'French',
                'zh' => 'Chinese',
                'ja' => 'Japanese',
                'ko' => 'Korean',
                'vi' => 'Vietnamese',
                'th' => 'Thai',
                'es' => 'Spanish',
            ],
        ],
    ];
    private const ACTIONS = [
        'writer' => [
            'draft' => 'Draft a polished original text using the user\'s brief.',
            'rewrite' => 'Rewrite the supplied text while preserving its meaning.',
            'summarize' => 'Summarize the supplied text without adding facts.',
            'outline' => 'Create a useful outline for the supplied topic or text.',
        ],
        'developer' => [
            'explain' => 'Explain the supplied code or programming concept.',
            'review' => 'Review the supplied code for correctness, security and maintainability.',
            'debug' => 'Diagnose the described issue and suggest a fix and tests.',
            'implement' => 'Propose an implementation and relevant tests for the requested feature.',
        ],
    ];

    /** Public text-only task options; document evidence contracts are not part of API v1. */
    public static function developerOptions(): array
    {
        return self::OPTIONS;
    }

    public static function compile(string $input, mixed $task): string
    {
        if ($task === null) {
            return $input;
        }
        if (! is_array($task) || ! in_array(count($task), [3, 4], true)
            || ! is_string($task['kind'] ?? null) || ! is_string($task['primary'] ?? null)
            || ! is_string($task['secondary'] ?? null) || trim($input) === '' || mb_strlen($input) > self::MAX_INPUT) {
            throw ValidationException::withMessages(['task' => 'Invalid task options or input.']);
        }
        $kind = $task['kind'];
        $primary = $task['primary'];
        $secondary = $task['secondary'];
        $isQuestion = $kind === 'document' && $primary === 'ask';
        if ($isQuestion ? (count($task) !== 4 || !is_string($task['question'] ?? null)) : count($task) !== 3) {
            throw ValidationException::withMessages(['task' => 'Invalid task options.']);
        }
        if ($kind === 'document') {
            return AiDocumentPrompt::compile($input, $primary, $secondary, $isQuestion ? $task['question'] : null);
        }
        $options = self::OPTIONS[$kind] ?? null;
        if (! $options || ! isset($options['primary'][$primary], $options['secondary'][$secondary])
            || ($kind === 'translator' && $primary === $secondary)) {
            throw ValidationException::withMessages(['task' => 'Invalid task options.']);
        }

        $first = $options['primary'][$primary];
        $second = $options['secondary'][$secondary];
        $instruction = match ($kind) {
            'writer' => self::ACTIONS[$kind][$primary].' Tone: '.$second.'. Return the requested writing; do not invent facts.',
            'developer' => self::ACTIONS[$kind][$primary].' Language: '.$second.'. Return explanation and code as text only; do not claim to run commands or tests.',
            'translator' => ($primary === 'auto' ? 'Detect the source language and translate to '.$second : 'Translate from '.$first.' to '.$second).'. Preserve meaning, names and formatting. Return only the translation.',
        };
        return $instruction."\n\nUser input:\n".$input;
    }
}
