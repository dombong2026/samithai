<?php

namespace App\Support;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class HostedOllama
{
    private const BASE = 'http://127.0.0.1:11434';

    public function approvedModels(): array
    {
        return array_values(array_filter(config('ai_workspace.models', []), static fn ($name) =>
            is_string($name) && preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.:\/-]{0,149}$/D', $name)
            && ! preg_match('/(?:[:\-]cloud)(?:$|[:\-])/i', $name)));
    }

    private function client(int $seconds): PendingRequest
    {
        // No browser-supplied upstream, redirects, credentials or cloud fallback.
        return Http::baseUrl(self::BASE)->acceptJson()->asJson()->connectTimeout(3)->timeout($seconds)
            ->withOptions(['allow_redirects' => false, 'proxy' => '']);
    }

    public function models(): array
    {
        $approved = $this->approvedModels();
        if ($approved === []) {
            return [];
        }

        try {
            $response = $this->client(5)->get('/api/tags');
        } catch (ConnectionException) {
            throw new RuntimeException('Ollama unavailable');
        }
        $models = $response->json('models');
        if (! $response->successful() || ! is_array($models)) {
            throw new RuntimeException('Ollama unavailable');
        }

        return array_values(array_intersect($approved, array_filter(array_map(
            static fn ($entry) => is_array($entry) && is_string($entry['name'] ?? null) ? $entry['name'] : null,
            $models
        ))));
    }

    public function chat(string $model, array $messages): string
    {
        if (! in_array($model, $this->models(), true)) {
            throw new \InvalidArgumentException('Model unavailable');
        }

        try {
            $response = $this->client(85)->post('/api/chat', [
                'model' => $model,
                'messages' => $messages,
                'stream' => false,
                'options' => ['num_ctx' => 4096, 'num_predict' => 512],
            ]);
        } catch (ConnectionException) {
            throw new RuntimeException('Ollama unavailable');
        }
        $content = $response->json('message.content');
        if (! $response->successful() || ! is_string($content) || trim($content) === ''
            || mb_strlen($content) > 4000) {
            throw new RuntimeException('Ollama unavailable');
        }

        return $content;
    }
}
