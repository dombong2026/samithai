# Khmer language acceptance gate

## Actual host: 29 December 2026

The existing local Ollama candidates were tested sequentially with synthetic prompts, the shared application inference lock, and the unchanged production service limits: CPU quota 750 ms (75% of one CPU), MemoryHigh 900 MiB, MemoryMax 1280 MiB and no swap. No user history was used. The model endpoint remained loopback-only. No candidate was added to the WebUI/API allowlist.

This was a short screening test, not production qualification. Each run used a 1024-token context, 160-token output ceiling, temperature 0.2, top-p 0.8, repetition penalty 1.1, seed 42 and keep-alive 0 (non-thinking for the Qwen3 candidate). Memory is the observed service cgroup peak for that individual request; times are end-to-end seconds. All eight tests ran without additional OOM or OOM-kill events. The newly downloaded official 1.5B variant occupies 760,958,020 bytes and remains installed for benchmarking only, not allowlisted; its downloaded digest was verified before inference. The service was active, idle, and loopback-only after the test, and the Web health endpoint returned HTTP 200. The existing production model allowlist and disabled Developer API setting were unchanged.

| Model (digest prefix) | Writing seconds / peak MiB / tokens | Translation seconds / peak MiB / tokens | Preliminary language assessment |
|---|---:|---:|---|
| qwen2.5:0.5b (a8b0c5157701) | 17.9 / 877 / 160 | 4.8 / 871 / 15 | Incoherent writing; translation returned English |
| qwen3:0.6b (7df6b6e09427) | 17.3 / 961 / 134 | 16.3 / 909 / 108 | Khmer-script but incoherent wording |
| gemma3:1b (97558784bdc9) | 14.9 / 905 / 63 | 28.5 / 906 / 160 | Wrong script and mixed-language translation |
| qwen2.5:1.5b-instruct-q3_K_S (2ead4934f6e9) | 24.8 / 1029 / 61 | 16.9 / 906 / 55 | Incoherent writing; translation did not preserve source meaning |

All four models failed this preliminary professional Khmer quality screen. None is qualified for the reviewed Khmer list. This is not a comprehensive native-speaker scoring exercise or a claim about these models in other configurations. A short successful resource test does not establish that a model can serve the production 4096-context, 512-output profile under the same limit.

## Synthetic prompts and reference examples

Writing:
> សូមសរសេរពីរប្រយោគអំពីតួនាទីរបស់ស្ត្រីក្នុងសង្គមកម្ពុជា ដោយប្រើភាសាខ្មែរបែបផ្លូវការនិងអព្យាក្រឹត។

Illustrative reference (not a model output):
> ស្ត្រីកម្ពុជារួមចំណែកយ៉ាងសំខាន់ក្នុងការអភិវឌ្ឍសង្គម សេដ្ឋកិច្ច និងវប្បធម៌។ ស្ត្រីគួរទទួលបានឱកាសស្មើគ្នាក្នុងការសិក្សា ការងារ និងការចូលរួមក្នុងការសម្រេចចិត្ត។

Translation:
> Translate naturally into Khmer: Education gives people the knowledge and skills to participate in society.

Illustrative reference (not a model output):
> ការអប់រំផ្តល់ចំណេះដឹង និងជំនាញដល់មនុស្ស ដើម្បីឱ្យពួកគេអាចចូលរួមក្នុងសង្គម។

## Required follow-up before approval

1. Evaluate compact Khmer-trained instruction candidates only after verifying license, provenance, artifact digest, and local compatibility. Do not upload any existing conversation or document. A Khmer-specialized grounded Q&A checkpoint is not automatically a fluent general assistant.
2. Use a bilingual corpus covering formal and neutral writing, everyday dialogue, longer stories, translation in both directions, code-switching, factual questions, and multi-turn context. Have a fluent Khmer reviewer assess grammatical correctness, natural wording, accuracy, neutrality and adherence to the requested format. Reject invented words, irrelevant or repetitive content and wrong-language output.
3. For any language-quality survivor, rehearse at the actual production 4096 context and 512 output ceiling with the existing wall-time, service and shared inference limits. Record digest, latency, memory high/peak, OOM counters and cancellation behavior; reject candidates that fail either language or resource acceptance.
4. Keep the production model allowlist separate from the Khmer review list. The optional config `SAMITH_AI_V2_KHMER_REVIEW_REQUIRED=true` with an empty `SAMITH_AI_V2_KHMER_MODELS` blocks Khmer natural-language requests in reviewed paths rather than presenting unqualified output. The gate defaults off to preserve existing behavior; enable explicitly after approved release rehearsal. Only populate with reviewed, verified local model tags. Never change the model artifact behind an accepted tag without requalification.
5. The heuristic review detects obvious language mismatch, repeated lines and echoes. It is not a semantic or grammatical classifier; incoherent Khmer can still pass. Structured code/document contracts are deliberately not treated as natural-language replies. Neither the prompt nor a script-percentage rule establishes proficiency. Review WebUI and API response behavior and ensure no failed turn overwrites existing history or discloses data.

If no local candidate qualifies within the existing budget, clearly communicate the limitation. A separate appropriately sized Khmer inference host or a better compact Khmer-trained model needs independent approval and a new rehearsal, not changes to the shared server's existing resource caps or an automatic cloud fallback.
