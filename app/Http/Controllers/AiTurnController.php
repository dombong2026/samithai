<?php

namespace App\Http\Controllers;

use App\Exceptions\AllAiProvidersExhaustedException;
use App\Services\FreeAiRouter;
use App\Support\AiConversationStore;
use App\Support\AiDocumentPrompt;
use App\Support\AiLanguagePreference;
use App\Support\AiStreamCancelled;
use App\Support\AiResponseLimits;
use App\Support\AiTaskPrompt;
use App\Support\HostedOllama;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use InvalidArgumentException;
use Throwable;

final class AiTurnController extends Controller
{
    private function user(Request $request): int
    {
        abort_unless(config('ai_workspace.enabled') === true, 404);
        abort_unless($request->isJson(), 415);
        return (int) $request->user()->getAuthIdentifier();
    }

    private function cancelKey(int $user, string $conversation, string $operation): string
    {
        return 'samith-ai-v2:cancel:'.$user.':'.$conversation.':'.$operation;
    }

    public function cancel(Request $request, string $conversation, AiConversationStore $store)
    {
        $user = $this->user($request);
        $store->find($user, $conversation);
        $data = $request->validate(['operation' => ['required', 'uuid']]);
        Cache::put($this->cancelKey($user, $conversation, $data['operation']), true, 180);

        return response()->json(['requested' => true], 202);
    }

    public function stream(Request $request, string $conversation, AiConversationStore $store, HostedOllama $ollama, FreeAiRouter $router)
    {
        $user = $this->user($request);
        $chat = $store->find($user, $conversation);
        $data = $request->validate([
            'model' => ['sometimes', 'required', 'string', 'max:150', Rule::in($ollama->approvedModels())],
            'prompt' => ['required', 'string', 'max:4000'],
            'revision' => ['required', 'integer', 'min:0', 'max:1000000'],
            'operation' => ['required', 'uuid'],
            'task' => ['sometimes', 'array:kind,primary,secondary,question'],
            ...FreeAiRouter::requestRules(),
        ]);
        $routed = $router->shouldRoute($data);
        $source = trim($data['prompt']);
        $prompt = $source;
        abort_if($prompt === '', 422);
        $task = $data['task'] ?? null;
        $prompt = AiTaskPrompt::compile($prompt, $task);
        // Structured tasks begin in an empty conversation, preventing accidental
        // reuse of an unrelated prior conversation's private context.
        if ($task !== null && $chat->messages !== []) {
            return response()->json(['code' => 'conflict'], 409);
        }
        $revision = (int) $data['revision'];
        if ($chat->revision !== $revision) {
            return response()->json(['code' => 'conflict'], 409);
        }
        if (count($chat->messages) + 2 > AiConversationStore::MAX_MESSAGES) {
            return response()->json(['code' => 'limit'], 422);
        }
        $key = $this->cancelKey($user, $conversation, $data['operation']);
        $limit = $routed ? AiResponseLimits::EXTERNAL_CONTEXT : AiResponseLimits::LOCAL_CONTEXT;
        $context = $store->context($chat, $prompt, $limit);
        $context = AiLanguagePreference::context($context, $source, app()->getLocale(), $task, $limit);

        return response()->stream(function () use ($store, $ollama, $chat, $revision, $context, $data, $prompt, $key, $source, $task, $router, $routed): void {
            $previousAbort = ignore_user_abort(true);
            $lock = null;
            $acquired = false;
            $cancelled = static fn () => connection_aborted() !== 0 || Cache::get($key, false) === true;
            $emit = static function (array $event): void {
                echo json_encode($event, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)."\n";
                // Preserve CLI's output capture in Laravel tests; flush real HTTP
                // frames to the browser where the hosting stack allows streaming.
                if (PHP_SAPI !== 'cli') {
                    if (ob_get_level() > 0) {
                        @ob_flush();
                    }
                    flush();
                }
            };
            try {
                if (!$routed && !AiLanguagePreference::modelReviewed($context, $data['model'])) {
                    $emit(['type' => 'error', 'code' => 'khmer_unavailable']);
                    return;
                }
                $review = AiLanguagePreference::requiresReview($context);
                $lock = Cache::lock('samith-ai-v2:inference', 180);
                $acquired = $lock->get();
                if (! $acquired) {
                    $emit(['type' => 'error', 'code' => 'busy']);
                    return;
                }
                $emit(['type' => 'start']);
                $metadata = [];
                $truncated = false;
                $model = $data['model'] ?? '';
                if ($routed) {
                    $result = $router->chat(
                        $router->toolContext($context, $task['kind'] ?? 'assistant'),
                        $data['provider'] ?? null, (bool) ($data['use_private_engine'] ?? false),
                        $cancelled,
                        static fn (string $reply) => !AiLanguagePreference::failedReply($context, $source, $reply, $task),
                        $context, (bool) ($data['allow_external'] ?? false),
                        static fn (string $candidate) => AiLanguagePreference::modelReviewed($context, $candidate),
                        (bool) ($data['allow_paid'] ?? false),
                    );
                    $reply = $result['reply'];
                    $truncated = (bool) ($result['truncated'] ?? false);
                    $model = $result['model'];
                    $metadata = array_intersect_key($result, array_flip(['provider', 'label', 'model', 'fallback_used', 'tier']));
                } else {
                    $reply = $ollama->streamChat($model, $context,
                        static function (string $delta) use ($emit, $review): void {
                            if (!$review) {
                                $emit(['type' => 'delta', 'content' => $delta]);
                            }
                        }, $cancelled, static function (bool $limited) use (&$truncated): void {
                            $truncated = $limited;
                        });
                }
                if ($cancelled()) {
                    throw new AiStreamCancelled;
                }
                if (AiLanguagePreference::failedReply($context, $source, $reply, $task)) {
                    $emit(['type' => 'error', 'code' => 'quality']);
                    return;
                }
                if (($task['kind'] ?? null) === 'document') {
                    $reply = AiDocumentPrompt::checkedReply($source, $reply, $task['secondary']);
                }
                // Only terminal successful responses (including explicitly marked
                // length-limited replies) are persisted; a stale or
                // deleted conversation cannot be overwritten by late inference.
                $saved = $store->append($chat, $revision, $model, $prompt, $reply, $truncated);
                if (! $saved) {
                    $emit(['type' => 'error', 'code' => 'conflict']);
                    return;
                }
                // Khmer output is presented only after bounded review and persistence.
                if ($review || $routed) {
                    $emit(['type' => 'delta', 'content' => $reply]);
                }
                $emit(['type' => 'done', 'conversation' => $store->detail($saved), ...$metadata]);
            } catch (AllAiProvidersExhaustedException) {
                $emit(['type' => 'error', 'code' => 'free_exhausted']);
            } catch (AiStreamCancelled) {
                $emit(['type' => 'error', 'code' => 'cancelled']);
            } catch (InvalidArgumentException) {
                $emit(['type' => 'error', 'code' => 'model']);
            } catch (Throwable) {
                // No upstream errors, model text or prompts in error responses/logs.
                $emit(['type' => 'error', 'code' => 'unavailable']);
            } finally {
                try {
                    Cache::forget($key);
                } finally {
                    if ($acquired) {
                        $lock->release();
                    }
                    ignore_user_abort((bool) $previousAbort);
                }
            }
        }, 200, [
            'Content-Type' => 'application/x-ndjson; charset=UTF-8',
            'Cache-Control' => 'private, no-store',
            'X-Accel-Buffering' => 'no',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
