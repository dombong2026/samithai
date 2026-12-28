<?php

namespace Tests\Support;

use App\Support\AiKnowledgeIndex;
use App\Support\HostedOllama;
use RuntimeException;

/** Synthetic corpus only; calls the same index ranker and embedding transport as Web. */
final class KnowledgeRetrievalBenchmark
{
    public static function corpus(): array
    {
        return json_decode(file_get_contents(__DIR__.'/../fixtures/knowledge-retrieval-v1.json'), true, 32, JSON_THROW_ON_ERROR);
    }

    private static function metrics(array $records): array
    {
        $n = count($records);
        $mean = static fn ($fn) => round(array_sum(array_map($fn, $records)) / $n, 4);
        $passage = array_values(array_filter($records, static fn ($r) => $r['expectedPart'] !== null));
        $ms = array_column($records, 'queryMs');
        sort($ms, SORT_NUMERIC);
        return [
            'queries'=>$n,
            'hitAt1'=>$mean(static fn ($r) => $r['rank'] === 1 ? 1 : 0),
            'hitAt3'=>$mean(static fn ($r) => $r['rank'] <= 3 ? 1 : 0),
            'mrr'=>$mean(static fn ($r) => 1 / $r['rank']),
            'passageQueries'=>count($passage),
            'jointTop1PassageAccuracy'=>$passage === [] ? null : round(count(array_filter($passage, static fn ($r) => $r['rank'] === 1 && $r['predictedPart'] === $r['expectedPart'])) / count($passage), 4),
            'queryMsP50'=>$ms[(int) ceil($n * .5) - 1],
            'queryMsP95'=>$ms[(int) ceil($n * .95) - 1],
        ];
    }

    public static function evaluate(callable $embed): array
    {
        $corpus = self::corpus();
        $digest = null; $dimensions = null; $entries = []; $records = [];
        $start = hrtime(true);
        $elapsed = static fn ($since) => (int) round((hrtime(true) - $since) / 1_000_000);
        $checked = static function (array $input) use ($embed, &$digest, &$dimensions, $start, $elapsed) {
            if ($elapsed($start) >= 600000) throw new RuntimeException('Benchmark timeout');
            $result = $embed($input);
            if (!AiKnowledgeIndex::digest($result['digest'] ?? null) || ($digest !== null && $result['digest'] !== $digest)) {
                throw new RuntimeException('Benchmark model changed');
            }
            $vectors = AiKnowledgeIndex::validate($result['vectors'] ?? null, count($input));
            $digest = $result['digest'];
            if ($dimensions !== null && count($vectors[0]) !== $dimensions) throw new RuntimeException('Benchmark dimensions changed');
            $dimensions = count($vectors[0]);
            return $vectors;
        };
        foreach ($corpus['sources'] as $source) $entries[] = ['vectors'=>$checked(AiKnowledgeIndex::chunks($source))];
        $buildMs = $elapsed($start);
        foreach ($corpus['queries'] as $q) {
            $before = hrtime(true);
            $ranked = AiKnowledgeIndex::rank($checked([$q['text']])[0], $entries);
            $found = null;
            foreach ($ranked as $i=>$result) {
                if ($corpus['sources'][$result['index']]['id'] === $q['source']) {
                    $found = ['id'=>$q['id'],'language'=>$q['language'],'rank'=>$i+1,'predictedPart'=>$result['part'],'expectedPart'=>$q['part'],'queryMs'=>$elapsed($before)];
                    break;
                }
            }
            if ($found === null) throw new RuntimeException('Benchmark invalid ranking');
            $records[] = $found;
        }
        return [
            'schema'=>1,'corpus'=>$corpus['id'],'model'=>HostedOllama::EMBEDDING_MODEL,'digest'=>$digest,'dimensions'=>$dimensions,
            'algorithm'=>AiKnowledgeIndex::ALGORITHM,'sources'=>count($entries),'passages'=>array_sum(array_map(static fn ($e) => count($e['vectors']), $entries)),
            'buildMs'=>$buildMs,'overall'=>self::metrics($records),'byLanguage'=>[
                'en'=>self::metrics(array_values(array_filter($records, static fn ($r) => $r['language'] === 'en'))),
                'km'=>self::metrics(array_values(array_filter($records, static fn ($r) => $r['language'] === 'km'))),
            ],'records'=>$records,
        ];
    }
}
