<?php
// Source-checkout developer tool only. No production environment or flag changes.
if (PHP_SAPI !== 'cli') exit(2);
if (count($argv)!==3 || $argv[1]!=='--run-local') {
    fwrite(STDERR,"Usage: php scripts/evaluate-reports.php --run-local <approved-installed-model> (isolated local/testing configuration; synthetic inputs only).\n");
    exit(2);
}
try {
    // Reject production before bootstrapping any application providers.
    if (!in_array(getenv('APP_ENV'), ['local','testing'],true)) throw new RuntimeException('Explicit isolated APP_ENV required');
    require __DIR__.'/../vendor/autoload.php';
    require_once __DIR__.'/../tests/Support/ResearchReportBenchmark.php';
    $app = require __DIR__.'/../bootstrap/app.php';
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    if (!$app->environment('local','testing') || config('ai_workspace.enabled')!==true) throw new RuntimeException('Isolated inference flag required');
    $engine = app(App\Support\HostedOllama::class);
    $model = $argv[2];
    if (!in_array($model,$engine->approvedModels(),true)) throw new RuntimeException('Unapproved model');
    $digest = static function(string $model): string {
        $response = Illuminate\Support\Facades\Http::baseUrl('http://127.0.0.1:11434')->acceptJson()->connectTimeout(3)->timeout(5)
            ->withOptions(['allow_redirects'=>false,'proxy'=>''])->get('/api/tags');
        $models = $response->json('models');
        if (!$response->successful() || !is_array($models)) throw new RuntimeException('Model unavailable');
        $found = array_values(array_filter($models,static fn($m)=>is_array($m)&&($m['name']??null)===$model));
        if (count($found)!==1 || !empty($found[0]['remote_model']) || !empty($found[0]['remote_host']) ||
            !is_numeric($found[0]['size']??null) || $found[0]['size']<=0 || !App\Support\AiKnowledgeIndex::digest($found[0]['digest']??null)) throw new RuntimeException('Model digest unavailable');
        return $found[0]['digest'];
    };
    $result=Tests\Support\ResearchReportBenchmark::evaluate($model,
        static fn($name,$messages)=>$engine->streamChat($name,$messages,static function($delta){},static fn()=>false),$digest);
    echo json_encode(['mode'=>'web-loopback-engine',...$result],JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR)."\n";
} catch(Throwable) {
    fwrite(STDERR,"Evaluation not completed: isolated configuration or model unavailable, changed, invalid or timed out. No result.\n");
    exit(1);
}
