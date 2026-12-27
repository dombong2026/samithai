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
            static fn ($entry) => is_array($entry) && is_string($entry['name'] ?? null)
                && is_numeric($entry['size'] ?? null) && $entry['size'] > 0 && ! self::remote($entry)
                ? $entry['name'] : null,
            $models
        ))));
    }

    private static function remote(array $record): bool
    {
        return ! empty($record['remote_model']) || ! empty($record['remote_host']);
    }

    private function checkModel(string $model): void
    {
        if (! in_array($model, $this->models(), true)) {
            throw new \InvalidArgumentException('Model unavailable');
        }
        try {
            $response = $this->client(5)->post('/api/show', ['model' => $model]);
            $details = $response->json();
        } catch (ConnectionException) {
            throw new RuntimeException('Ollama unavailable');
        }
        if (! $response->successful() || ! is_array($details) || self::remote($details)
            || ! is_array($details['capabilities'] ?? null) || ! in_array('completion', $details['capabilities'], true)) {
            throw new \InvalidArgumentException('Model unavailable');
        }
    }

    public function chat(string $model, array $messages): string
    {
        $this->checkModel($model);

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
        if (! $response->successful() || ! is_array($response->json()) || self::remote($response->json()) || ! is_string($content) || trim($content) === ''
            || mb_strlen($content) > 4000) {
            throw new RuntimeException('Ollama unavailable');
        }

        return $content;
    }

    /**
     * Decode only bounded Ollama NDJSON, forward plain-text deltas, and require an
     * explicit terminal record before returning a complete answer.
     */
    public function streamChat(string $model, array $messages, callable $onText, callable $cancelled): string
    {
        $check = static function () use ($cancelled): void {
            if ($cancelled()) {
                throw new AiStreamCancelled;
            }
        };
        $check();
        $this->checkModel($model);
        $check();
        $deadline = hrtime(true) + 85_000_000_000;
        $body = null;
        try {
            $response = $this->client(85)->withHeaders(['Accept' => 'application/x-ndjson'])
                ->withOptions(['stream' => true, 'read_timeout' => 25.0])
                ->post('/api/chat', [
                    'model' => $model, 'messages' => $messages, 'stream' => true,
                    'options' => ['num_ctx' => 4096, 'num_predict' => 512],
                ]);
            $body = $response->toPsrResponse()->getBody();
            if (! $response->successful()) {
                throw new RuntimeException('Ollama unavailable');
            }
            $buffer = '';
            $reply = '';
            $done = false;
            $bytes = 0;
            $frames = 0;
            $record = static function (string $line) use (&$reply, &$done, &$frames, $onText, $check): void {
                if (trim($line) === '') {
                    return;
                }
                $check();
                if (++$frames > 4096 || strlen($line) > 131072 || $done) {
                    throw new RuntimeException('Invalid stream');
                }
                $data = json_decode($line, true, 64, JSON_THROW_ON_ERROR);
                if (! is_array($data) || self::remote($data) || isset($data['error'])
                    || ! is_bool($data['done'] ?? null)) {
                    throw new RuntimeException('Invalid stream');
                }
                $message = $data['message'] ?? [];
                if (! is_array($message) || (isset($message['role']) && $message['role'] !== 'assistant')) {
                    throw new RuntimeException('Invalid stream');
                }
                $delta = $message['content'] ?? '';
                if (! is_string($delta)) {
                    throw new RuntimeException('Invalid stream');
                }
                $reply .= $delta;
                if (mb_strlen($reply) > 4000) {
                    throw new RuntimeException('Reply limit');
                }
                if ($delta !== '') {
                    $onText($delta);
                }
                $done = $data['done'];
            };
            // Read to the NDJSON delimiter without waiting for a large transport
            // buffer. Normal model frames are small; bound hostile frames/total
            // bytes. Poll the shared cancellation cache on time and frame
            // boundaries rather than on every byte.
            $nextCancelCheck = 0;
            while (! $body->eof()) {
                $now = hrtime(true);
                if ($now >= $deadline) {
                    throw new RuntimeException('Stream timeout');
                }
                if ($now >= $nextCancelCheck) {
                    $check();
                    $nextCancelCheck = $now + 100_000_000;
                }
                $chunk = $body->read(1);
                if ($chunk === false || ($chunk === '' && ! $body->eof()) || hrtime(true) >= $deadline) {
                    throw new RuntimeException('Stream timeout');
                }
                $bytes += strlen($chunk);
                if ($bytes > 16 * 1024 * 1024) {
                    throw new RuntimeException('Stream limit');
                }
                if ($chunk === "\n") {
                    $record($buffer);
                    $buffer = '';
                } else {
                    $buffer .= $chunk;
                    if (strlen($buffer) > 131072) {
                        throw new RuntimeException('Stream limit');
                    }
                }
            }
            $record($buffer);
            $check();
            if (! $done || trim($reply) === '') {
                throw new RuntimeException('Incomplete stream');
            }
            return $reply;
        } catch (ConnectionException) {
            throw new RuntimeException('Ollama unavailable');
        } finally {
            $body?->close();
        }
    }
}
