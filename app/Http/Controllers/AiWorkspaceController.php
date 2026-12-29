<?php

namespace App\Http\Controllers;

use App\Support\HostedOllama;
use App\Support\AiLanguagePreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use RuntimeException;

final class AiWorkspaceController extends Controller
{
    /** Public WebUI entry; rendering the shell never enables inference. */
    public function home()
    {
        if (auth()->check() && config('ai_workspace.enabled') === true) {
            if (config('samith.require_verified_email') && !auth()->user()->hasVerifiedEmail()) {
                return redirect()->route('verification.notice');
            }
            return $this->index();
        }

        return response()->view('ai.entry')->header('Cache-Control', 'private, no-store');
    }

    private function enabled(): void
    {
        abort_unless(config('ai_workspace.enabled') === true, 404);
    }

    public function index()
    {
        $this->enabled();

        return response()->view('ai.workspace')->header('Cache-Control', 'private, no-store');
    }

    public function models(HostedOllama $ollama): JsonResponse
    {
        $this->enabled();

        try {
            return response()->json(['models' => $ollama->models()]);
        } catch (RuntimeException) {
            return response()->json(['message' => __('ai.unavailable')], 503);
        }
    }

    public function chat(Request $request, HostedOllama $ollama): JsonResponse
    {
        $this->enabled();
        $data = $request->validate([
            'model' => ['required', 'string', 'max:150', Rule::in($ollama->approvedModels())],
            'messages' => ['required', 'array', 'list', 'min:1', 'max:11'],
            'messages.*' => ['required', 'array:role,content'],
            'messages.*.role' => ['required', Rule::in(['user', 'assistant'])],
            'messages.*.content' => ['required', 'string', 'max:4000'],
        ]);
        $messages = $data['messages'];
        foreach ($messages as $index => $message) {
            if ($message['role'] !== ($index % 2 === 0 ? 'user' : 'assistant') || trim($message['content']) === '') {
                throw ValidationException::withMessages(['messages' => __('ai.invalid')]);
            }
        }
        if (count($messages) % 2 !== 1 || array_sum(array_map(static fn ($m) => mb_strlen($m['content']), $messages)) > 16000) {
            throw ValidationException::withMessages(['messages' => __('ai.invalid')]);
        }

        $source = $messages[array_key_last($messages)]['content'];
        $developer = $request->routeIs('developer.api.chat');
        $context = AiLanguagePreference::context($messages, $source, $developer ? 'en' : app()->getLocale());
        if (!AiLanguagePreference::modelReviewed($context, $data['model'])) {
            return response()->json(['message' => __('ai.khmer_unavailable'), 'code' => 'khmer_unavailable'], 422);
        }

        // Conservative alpha: one hosted inference at a time. A shared cache is required
        // before running multiple workers. Lease exceeds the bounded upstream timeout.
        $lock = Cache::lock('samith-ai-v2:inference', 110);
        if (! $lock->get()) {
            return response()->json(['message' => __('ai.busy')], 429);
        }
        try {
            $result = $ollama->chatResult($data['model'], $context);
            if (AiLanguagePreference::failedReply($context, $source, $result['content'])) {
                return response()->json(['message' => __('ai.quality'), 'code' => 'quality'], 422);
            }
            $payload = ['message' => ['role' => 'assistant', 'content' => $result['content']]];
            if ($developer && $result['usage'] !== null) {
                $payload['usage'] = $result['usage'];
            }

            return response()->json($payload);
        } catch (InvalidArgumentException) {
            return response()->json(['message' => __('ai.model_unavailable')], 422);
        } catch (RuntimeException) {
            return response()->json(['message' => __('ai.unavailable')], 503);
        } finally {
            $lock->release();
        }
    }
}
