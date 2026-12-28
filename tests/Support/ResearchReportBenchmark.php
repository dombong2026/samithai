<?php

namespace Tests\Support;

use App\Support\AiDocumentPrompt;
use App\Support\AiKnowledgeIndex;
use RuntimeException;

/** Synthetic citations only. Never reads user records or claims semantic accuracy. */
final class ResearchReportBenchmark
{
    public static function corpus(): array
    {
        return json_decode(file_get_contents(__DIR__.'/../fixtures/research-report-v1.json'), true, 32, JSON_THROW_ON_ERROR);
    }

    public static function scoreCase(array $item, string $reply): array
    {
        $source = implode("\n", $item['lines']);
        $lines = AiDocumentPrompt::lines($source);
        if (trim($reply) === '' || !mb_check_encoding($reply, 'UTF-8') || mb_strlen($reply) > 4000) throw new RuntimeException('Invalid report result');
        $checked = AiDocumentPrompt::checkedReply($source, $reply, $item['language']);
        preg_match_all('/\[L[^\]\r\n]*\]/', $checked, $matches);
        $valid = [];
        $invalid = [];
        foreach ($matches[0] as $token) {
            if (preg_match('/^\[L([1-9][0-9]{0,2})\]$/D', $token, $match) && isset($lines[(int)$match[1]-1]) && trim($lines[(int)$match[1]-1]) !== '') {
                $valid[(int)$match[1]] = true;
            } else {
                $invalid[$token] = true;
            }
        }
        $missing = array_values(array_filter($item['targets'], static fn($n)=>!isset($valid[$n])));
        return ['id'=>$item['id'],'language'=>$item['language'],'sourceChars'=>mb_strlen($source),'sourceLines'=>count($lines),
            'targetHits'=>count($item['targets'])-count($missing),'targetTotal'=>count($item['targets']),'missingTargets'=>$missing,
            'validUnique'=>count($valid),'invalidUnique'=>count($invalid),
            'nonblank'=>count(array_filter($lines, static fn($line)=>trim($line)!=='')),'cited'=>count($valid)];
    }

    public static function metrics(array $records): array
    {
        $sum = static fn($field)=>array_sum(array_column($records,$field));
        $ratio = static fn($n,$d)=>$d ? round($n/$d,4) : null;
        $ms = array_column($records,'ms');
        sort($ms,SORT_NUMERIC);
        $percentile = static fn($p)=>$ms[(int)ceil(count($ms)*$p)-1];
        return ['cases'=>count($records),'targetLineRecall'=>$ratio($sum('targetHits'),$sum('targetTotal')),
            'validUniqueReferenceRate'=>$ratio($sum('validUnique'),$sum('validUnique')+$sum('invalidUnique')),
            'casesWithReference'=>count(array_filter($records,static fn($r)=>$r['validUnique']>0)),
            'casesWithInvalidReference'=>count(array_filter($records,static fn($r)=>$r['invalidUnique']>0)),
            'latencyMsP50'=>$percentile(.5),'latencyMsP95'=>$percentile(.95)];
    }

    public static function evaluate(string $model, callable $chat, callable $digest): array
    {
        $expected = $digest($model);
        if (!AiKnowledgeIndex::digest($expected)) throw new RuntimeException('Model digest unavailable');
        $corpus = self::corpus();
        $records = [];
        foreach ($corpus['cases'] as $item) {
            $source = implode("\n",$item['lines']);
            $prompt = AiDocumentPrompt::compile($source,'report',$item['language']);
            $before = hrtime(true);
            $reply = $chat($model,[['role'=>'user','content'=>$prompt]]);
            $ms = (int)round((hrtime(true)-$before)/1_000_000);
            if ($expected !== $digest($model)) throw new RuntimeException('Model changed');
            $records[] = [...self::scoreCase($item,$reply),'ms'=>$ms];
        }
        return ['schema'=>1,'corpus'=>$corpus['id'],'model'=>$model,'digest'=>$expected,'overall'=>self::metrics($records),
            'byLanguage'=>[
                'en'=>self::metrics(array_values(array_filter($records,static fn($r)=>$r['language']==='en'))),
                'km'=>self::metrics(array_values(array_filter($records,static fn($r)=>$r['language']==='km'))),
            ],'records'=>$records];
    }
}
