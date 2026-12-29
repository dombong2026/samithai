# Samith AI v0.0.1 — free inference pilot and Khmer acceptance

The new router is disabled by default. It does not change the database, web root,
Ollama systemd limits, Nginx, Cloudflare configuration or the existing developer
API enable gate. Never place any API key in source, a browser, test fixture or log.

## Free-only activation (operator review required)

1. Create dedicated **free-only accounts/projects**. Independently verify the exact
   account and model cannot charge, including account presets, paid add-ons,
   prepaid credits, automatic top-ups, and billing plan changes. Do not enable
   billing or upgrade when exhausted. If the account cannot enforce zero charge,
   leave it disabled. The verification flags are attestations, not provider-side
   billing enforcement; recheck before changing plans or models.
2. Set the corresponding credentials and *_FREE_ONLY_VERIFIED flag on the
   server only; unset the key/flag immediately if pricing changes. OpenRouter
   sends its explicitly free route and zero token/per-request price limits.
   Cloudflare requires the actual Free Workers account, not a paid plan with a
   daily included allocation. No changes to the existing Cloudflare zone/WAF.
3. Set FREE_AI_ROUTER_ENABLED=true only after staging with synthetic prompts,
   reviewing free-tier privacy/retention and live Khmer quality. Review and
   enable the existing Khmer acceptance gate/list only for tested models.
   Keep PRIVATE_ENGINE_ENABLED=false unless an approved installed local model
   has passed capacity and quality checks. Never auto-pull large models.
4. Rebuild Laravel's configuration cache during the normal reviewed release
   process. Validate auth, cooldowns, quota exhaustion and cancellation;
   verify site data and resource limits before production cutover.

Official references:
- https://ai.google.dev/gemini-api/docs/openai
- https://ai.google.dev/gemini-api/docs/pricing
- https://console.groq.com/docs/rate-limits
- https://openrouter.ai/docs/guides/routing/routers/free-router
- https://openrouter.ai/docs/guides/routing/provider-selection
- https://developers.cloudflare.com/workers-ai/platform/pricing/

Free services can retain or use submitted content. The WebUI requests consent
on each external turn, including recent history and selected document excerpts.
Choose the existing local model or private server to keep inference local.
Router candidates are approved server-owned endpoints, no custom API URLs.
The private adapter uses the native loopback Ollama API (no cloud credentials);
its tag must already be approved and installed.

## Developer API

Existing bearer approval, per-account admission quotas, usage and feature gates
remain unchanged. GET /api/v1/providers returns only configured provider labels,
models and availability (cooldown status, not guaranteed upstream capacity).
Existing GET /api/v1/models works unchanged. Web users use /account/ai/providers.

POST /api/v1/chat example (no client-supplied system role):
~~~json
{
  "provider": "auto",
  "allow_external": true,
  "tool": "translator",
  "messages": [{"role": "user", "content": "Translate into natural Khmer: Conversational communication"}]
}
~~~
Optional provider values: auto, google_ai_studio, groq, openrouter, cloudflare,
private_server. use_private_engine=true prioritizes the private candidate.
Without allow_external=true, private mode never sends prompts out. Calls with
the original model/messages payload retain the existing local-only contract.
Routed answers include provider, label, model and fallback_used. Actual token
counts are returned when supplied and bounded. All exhausted returns 503;
Web NDJSON emits free_exhausted and preserves history and drafts. No partial
remote reply is saved or streamed before a candidate succeeds. The router
uses 25-second per-provider and 75-second aggregate budgets; a request may
end before reaching every configured provider if slow failures consume the
budget. Logs contain only provider, status and a safe error category.

## Khmer benchmark protocol

Candidate: sengtha/Qwen3-0.6B-khm-ft3-Q8_0-GGUF (Q4_K_M file, 292 MB),
Apache-2.0 as described in the upstream parent model card; tuned for grounded
Khmer Q&A, not general conversational fluency. Artifact SHA-256 from publisher:
882decb98ae8e2f1c10cbc2694a218c4d3fcb8bf4fb3853b4fbcd2bb25ce5220.
Source: https://huggingface.co/sengtha/Qwen3-0.6B-khm-ft3
Verify provenance, artifact hash and runtime compatibility before importing
only the GGUF, never executable remote code. Do not add to production allowlist
until approved. Compare against baseline and the configured free engines, using
synthetic inputs under the existing shared inference lock and unchanged CPU/
memory/parallelism limits. Run one model at a time, record latency, peak memory,
OOM delta, finish reason, response and a native Khmer reviewer score.

Test prompts:
- Translate into natural Khmer: Conversational communication.
  Expected meaning: ការប្រាស្រ័យទាក់ទងតាមរយៈការសន្ទនា
- សូមសរសេររឿងខ្លីអប់រំកុមារអំពីភាពស្មោះត្រង់។
- សូមពន្យល់អំពីសារៈសំខាន់នៃការអប់រំ ដោយប្រើភាសាខ្មែរងាយយល់។
- Rewrite neutrally in Khmer: យើងត្រូវតែប្រឹងប្រែងដើម្បីទទួលបានលទ្ធផលល្អ។
- Translate “The meeting was postponed until Friday” into natural Khmer.
- Translate the Khmer sentence to English: ការអប់រំផ្តល់ចំណេះដឹង និងជំនាញ។
- Answer only from evidence: អង្គការនេះបានបង្កើតឡើងនៅឆ្នាំ២០២០។ តើបង្កើតឡើងនៅឆ្នាំណា?
- Follow-up: សូមពន្យល់ឱ្យខ្លីជាងនេះ។

Review each answer for accurate meaning, idiomatic standard Khmer, grammar,
neutral professional register, concision, and fabricated/repeated wording.
A script ratio is only a mismatch safeguard, not a quality score. Never
declare a model professionally fluent based on parameter count or a mock test.
