<?php
// Source-checkout developer tool only. No production environment or flag changes.
if (PHP_SAPI !== 'cli') exit(2);
if (array_slice($argv, 1) !== ['--run-local']) {
    fwrite(STDERR, "Usage: php scripts/evaluate-knowledge.php --run-local (isolated local/testing configuration; synthetic inputs only).\n");
    exit(2);
}
try {
    require __DIR__.'/../vendor/autoload.php';
    require_once __DIR__.'/../tests/Support/KnowledgeRetrievalBenchmark.php';
    $app = require __DIR__.'/../bootstrap/app.php';
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    if (!$app->environment('local', 'testing') || config('ai_workspace.enabled') !== true ||
        config('ai_workspace.semantic_enabled') !== true || config('ai_workspace.index_enabled') !== true) {
        throw new RuntimeException('Isolated environment and explicit flags required');
    }
    $result = Tests\Support\KnowledgeRetrievalBenchmark::evaluate([app(App\Support\HostedOllama::class), 'indexEmbedding']);
    echo json_encode(['mode'=>'web-loopback-engine', ...$result], JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR)."\n";
} catch (Throwable) {
    fwrite(STDERR, "Evaluation not completed: isolated configuration or local model unavailable, invalid, changed, or timed out. No accuracy result.\n");
    exit(1);
}
