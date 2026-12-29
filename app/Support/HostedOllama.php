<?php

namespace App\Support;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class HostedOllama
{
    public const EMBEDDING_MODEL = 'bge-m3:latest';
    private const BASE = 'http://127.0.0.1:11434';

    public function approvedModels(): array
    {
        return array_values(array_filter(config('ai_workspace.models', []), static fn ($name) =>
            is_string($name) && $name !== self::EMBEDDING_MODEL && preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.:\/-]{0,149}$/D', $name)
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

    /** Bound every response on the new embedding path, including tags/show. */
    private function embeddingJson(string $path, ?array $payload, int $seconds): array
    {
        $deadline = hrtime(true) + $seconds * 1_000_000_000;
        $body = null;
        try {
            $client = $this->client($seconds)->withOptions(['stream'=>true,'read_timeout'=>min(10.0,(float) $seconds)]);
            $response = $payload === null ? $client->get($path) : $client->post($path,$payload);
            $body = $response->toPsrResponse()->getBody();
            if (!$response->successful()) {
                throw new RuntimeException('Embedding unavailable');
            }
            $raw = '';
            while (!$body->eof()) {
                $chunk = $body->read(8192);
                if ($chunk === false || ($chunk === '' && !$body->eof()) || hrtime(true) >= $deadline) {
                    throw new RuntimeException('Embedding timeout');
                }
                $raw .= $chunk;
                if (strlen($raw) > 2 * 1024 * 1024) {
                    throw new RuntimeException('Embedding response limit');
                }
            }
            $data = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
            if (!is_array($data) || self::remote($data) || isset($data['error'])) {
                throw new RuntimeException('Invalid embedding response');
            }
            return $data;
        } catch (ConnectionException|\JsonException) {
            throw new RuntimeException('Embedding unavailable');
        } finally {
            $body?->close();
        }
    }

    /** Fixed approved embedding model; no automatic pull, caller model, or remote fallback. */
    public function semanticOrder(string $query, array $sources): array
    {
        $inputs = AiSemanticRank::inputs($query, $sources);
        if (config('ai_workspace.enabled') !== true || config('ai_workspace.semantic_enabled') !== true) {
            throw new \InvalidArgumentException('Embedding disabled');
        }
        $model = self::EMBEDDING_MODEL;
        $models = $this->embeddingJson('/api/tags',null,5)['models'] ?? null;
        if (!is_array($models)) {
            throw new RuntimeException('Ollama unavailable');
        }
        $installed = array_filter($models, static fn ($item) => is_array($item) &&
            ($item['name'] ?? null) === $model && is_numeric($item['size'] ?? null) && $item['size'] > 0 && !self::remote($item));
        if ($installed === []) {
            throw new \InvalidArgumentException('Embedding model unavailable');
        }
        $details = $this->embeddingJson('/api/show',['model'=>$model],5);
        if (!is_array($details['capabilities'] ?? null) || !in_array('embedding', $details['capabilities'], true)) {
            throw new \InvalidArgumentException('Embedding model unavailable');
        }
        $data = $this->embeddingJson('/api/embed',['model'=>$model,'input'=>$inputs,'truncate'=>false,'keep_alive'=>'0s'],25);
        if (($data['model'] ?? null) !== $model) {
            throw new RuntimeException('Invalid embeddings');
        }
        return AiSemanticRank::order($data['embeddings'] ?? null,count($sources));
    }

    /** Require a stable installed model fingerprint on both sides of persistent inference. */
    public function indexEmbedding(array $input): array
    {
        if (config('ai_workspace.enabled') !== true || config('ai_workspace.semantic_enabled') !== true ||
            config('ai_workspace.index_enabled') !== true) throw new \InvalidArgumentException('Index disabled');
        if (count($input)<1 || count($input)>AiKnowledgeIndex::MAX_CHUNKS ||
            !array_is_list($input) || array_filter($input,static fn($s)=>!is_string($s)||!mb_check_encoding($s,'UTF-8')||trim($s)===''||mb_strlen($s)>901||strlen($s)>4000))
            throw new RuntimeException('Invalid index input');
        $digest = $this->indexDigest();
        $details = $this->embeddingJson('/api/show',['model'=>self::EMBEDDING_MODEL],5);
        if (!is_array($details['capabilities'] ?? null) || !in_array('embedding',$details['capabilities'],true))
            throw new \InvalidArgumentException('Embedding model unavailable');
        $data = $this->embeddingJson('/api/embed',['model'=>self::EMBEDDING_MODEL,'input'=>$input,'truncate'=>false,'keep_alive'=>'0s'],25);
        if (($data['model'] ?? null)!==self::EMBEDDING_MODEL || $digest!==$this->indexDigest()) throw new RuntimeException('Model changed');
        return ['digest'=>$digest,'vectors'=>AiKnowledgeIndex::validate($data['embeddings']??null,count($input))];
    }

    private function indexDigest(): string
    {
        $models = $this->embeddingJson('/api/tags',null,5)['models'] ?? null;
        if (!is_array($models)) throw new RuntimeException('Ollama unavailable');
        $found = array_values(array_filter($models,static fn($m)=>is_array($m)&&($m['name']??null)===self::EMBEDDING_MODEL));
        if (count($found)!==1 || self::remote($found[0]) || !is_numeric($found[0]['size']??null) || $found[0]['size']<=0 ||
            !AiKnowledgeIndex::digest($found[0]['digest']??null)) throw new \InvalidArgumentException('Local model digest unavailable');
        return $found[0]['digest'];
    }

    private function chatOptions(array $messages): array
    {
        $options = ['num_ctx' => 4096, 'num_predict' => AiResponseLimits::LOCAL_TOKENS];
        if (AiLanguagePreference::requiresReview($messages)) {
            $options += ['temperature' => 0.2, 'top_p' => 0.8, 'repeat_penalty' => 1.1];
        }

        return $options;
    }

    public function chat(string $model, array $messages): string
    {
        return $this->chatResult($model, $messages)['content'];
    }

    /** Real upstream token counts, if present and sane; no estimation or billing. */
    public function chatResult(string $model, array $messages, int $timeout = 85): array
    {
        $this->checkModel($model);

        try {
            $response = $this->client(max(1, min(85, $timeout)))->post('/api/chat', [
                'model' => $model,
                'messages' => AiResponseLimits::context($messages, AiResponseLimits::LOCAL_CONTEXT),
                'stream' => false,
                'options' => $this->chatOptions($messages),
            ]);
        } catch (ConnectionException) {
            throw new RuntimeException('Ollama unavailable');
        }
        $content = $response->json('message.content');
        if (! $response->successful() || ! is_array($response->json()) || self::remote($response->json()) || ! is_string($content) || trim($content) === ''
            || !mb_check_encoding($content, 'UTF-8') || mb_strlen($content) > AiResponseLimits::PROVIDER_CHARS) {
            throw new RuntimeException('Ollama unavailable');
        }

        $prompt = $response->json('prompt_eval_count');
        $completion = $response->json('eval_count');
        $usage = is_int($prompt) && $prompt >= 0 && $prompt <= 4096
            && is_int($completion) && $completion > 0 && $completion <= AiResponseLimits::LOCAL_TOKENS
            ? ['prompt_tokens' => $prompt, 'completion_tokens' => $completion, 'total_tokens' => $prompt + $completion]
            : null;

        return ['content' => $content, 'usage' => $usage,
            'truncated' => AiResponseLimits::truncated($response->json('done_reason'), $completion, AiResponseLimits::LOCAL_TOKENS)];
    }

    /**
     * Decode only bounded Ollama NDJSON, forward plain-text deltas, and require an
     * explicit terminal record before returning a complete answer.
     */
    public function streamChat(string $model, array $messages, callable $onText, callable $cancelled, ?callable $onFinished = null): string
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
                    'model' => $model, 'messages' => AiResponseLimits::context($messages, AiResponseLimits::LOCAL_CONTEXT), 'stream' => true,
                    'options' => $this->chatOptions($messages),
                ]);
            $body = $response->toPsrResponse()->getBody();
            if (! $response->successful()) {
                throw new RuntimeException('Ollama unavailable');
            }
            $buffer = '';
            $reply = '';
            $done = false;
            $truncated = false;
            $bytes = 0;
            $frames = 0;
            $record = static function (string $line) use (&$reply, &$done, &$frames, &$truncated, $onText, $check): void {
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
                if (mb_strlen($reply) > AiResponseLimits::PROVIDER_CHARS) {
                    throw new RuntimeException('Reply limit');
                }
                if ($delta !== '') {
                    $onText($delta);
                }
                $done = $data['done'];
                if ($done) {
                    $truncated = AiResponseLimits::truncated($data['done_reason'] ?? null, $data['eval_count'] ?? null, AiResponseLimits::LOCAL_TOKENS);
                }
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
            if ($onFinished !== null) {
                $onFinished($truncated);
            }
            return $reply;
        } catch (ConnectionException) {
            throw new RuntimeException('Ollama unavailable');
        } finally {
            $body?->close();
        }
    }
}
