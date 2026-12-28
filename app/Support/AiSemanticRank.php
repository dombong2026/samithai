<?php

namespace App\Support;

use RuntimeException;

/** Deterministic, in-memory ranking of a bounded, reviewed source snapshot. */
final class AiSemanticRank
{
    public const MAX_CANDIDATES = 12;
    public const MAX_DIMENSIONS = 4096;

    public static function inputs(string $query, array $sources): array
    {
        if (count($sources) < 1 || count($sources) > self::MAX_CANDIDATES ||
            trim($query) === '' || !mb_check_encoding($query, 'UTF-8') || mb_strlen($query) > 100 ||
            preg_match('/[\x00-\x1f\x7f]/', $query)) {
            throw new RuntimeException('Invalid semantic input');
        }
        $inputs = [$query];
        foreach ($sources as $source) {
            $title = $source['title'] ?? null;
            $body = $source['body'] ?? null;
            if (!is_string($title) || !is_string($body) || !mb_check_encoding($title, 'UTF-8') ||
                trim($title) === '' || mb_strlen($title) > 100 || preg_match('/[\x00-\x1f\x7f]/', $title) ||
                strlen($body) > 12000) {
                throw new RuntimeException('Invalid semantic source');
            }
            // Apply the same document bounds to persisted text before inference.
            $inputs[] = $title."\n".implode("\n", AiDocumentPrompt::lines($body));
        }
        return $inputs;
    }

    /** Return candidate indices, highest cosine similarity first; stable ties. */
    public static function order(mixed $vectors, int $count): array
    {
        if ($count < 1 || $count > self::MAX_CANDIDATES || !is_array($vectors) ||
            !array_is_list($vectors) || count($vectors) !== $count + 1) {
            throw new RuntimeException('Invalid embeddings');
        }
        $dimensions = is_array($vectors[0]) ? count($vectors[0]) : 0;
        if ($dimensions < 2 || $dimensions > self::MAX_DIMENSIONS) {
            throw new RuntimeException('Invalid embeddings');
        }
        $norms = [];
        foreach ($vectors as $vector) {
            if (!is_array($vector) || !array_is_list($vector) || count($vector) !== $dimensions) {
                throw new RuntimeException('Invalid embeddings');
            }
            $sum = 0.0;
            foreach ($vector as $value) {
                if ((!is_int($value) && !is_float($value)) || !is_finite((float) $value) || abs($value) > 1000000) {
                    throw new RuntimeException('Invalid embeddings');
                }
                $sum += $value * $value;
            }
            if (!is_finite($sum) || $sum <= 1e-24) {
                throw new RuntimeException('Invalid embeddings');
            }
            $norms[] = sqrt($sum);
        }
        $ranks = [];
        for ($i = 1; $i <= $count; ++$i) {
            $dot = 0.0;
            foreach ($vectors[0] as $j => $value) {
                $dot += ($value / $norms[0]) * ($vectors[$i][$j] / $norms[$i]);
            }
            $ranks[] = ['index'=>$i-1,'score'=>$dot];
        }
        usort($ranks, static fn ($a,$b) => ($b['score'] <=> $a['score']) ?: ($a['index'] <=> $b['index']));
        return array_column($ranks, 'index');
    }
}
