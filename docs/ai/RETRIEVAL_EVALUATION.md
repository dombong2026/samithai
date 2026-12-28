# Samith AI retrieval evaluation — v0.0.1

## Scope and safety

The source-only benchmark corpus (`tests/fixtures/knowledge-retrieval-v1.json`)
contains seven fictional sources, nine deterministic index passages and twelve
starter questions (six English, six Khmer), including cross-language matching
and two known passage-level targets. It is purpose-written synthetic text,
not a licensed third-party dataset, a representative accuracy study, or an
assertion of Khmer model quality. A Khmer-speaking reviewer should validate
the answers and expand the corpus before acceptance.

No real user records, database, files, queries or prompts are read. The benchmark
uses the exact existing algorithm 1 (800 code points, 720 stride) and approved
installed `bge-m3:latest`, digest stability, local-only transport, timeout,
dimension and response bounds. It indexes the synthetic passages in memory,
then sends only each synthetic query. It does not write index files, create
an account, run chat inference, pull models, use external services, or change
configuration. Run only on a separate development/test engine at an approved
time; embedding can occupy CPU/GPU/RAM for several minutes.

## Reproduce on independently running platforms

From a **source checkout**, with Node 24+ on macOS or Windows and an already
installed, approved, independently running Ollama engine at the fixed loopback
address, run:

```bash
node scripts/evaluate-knowledge.cjs --run-local
```

For Web, use an **isolated local/testing source checkout** with Composer
development dependencies, PHP 8.3+ and a separate approved Ollama runtime
on its own localhost. The PHP evaluator calls the same HostedOllama and
AiKnowledgeIndex implementations as the Web API. It requires the three
existing inference/semantic/index flags to already be explicitly enabled
in that isolated process. Do not change live flags for this test.

```bash
php scripts/evaluate-knowledge.php --run-local
```

The scripts refuse execution without the explicit argument. The PHP
script additionally rejects non-local/testing configuration and disabled
flags. If the model is absent, invalid, changes during the run or times out,
they exit nonzero without an accuracy report. No automatic model installation,
retry against a remote provider or fallback. Synthetic tests inject known
vectors and verify the measurement code, not inference. Both scripts are
development-only and not required by shipped Web or desktop packages.

## Read the result

Schema 1 JSON gives the corpus ID, engine mode, exact model digest,
algorithm, dimensions, source/passage count, build latency, query latency
P50/P95 (nearest-rank milliseconds, including retrieval), per-language and
overall Hit@1, Hit@3, mean reciprocal rank (MRR), and joint top-1 source
and correct-passage accuracy for the two passage-specific queries. Per-query
entries contain fixture IDs, language, rank and passage ordinals, not text,
vectors or paths. A high score on this small dataset is insufficient.
The engine unloads after each embed request as in the application, so these
timings include its normal loading behavior.

Record runtime/OS/architecture, Ollama version, hardware/available memory,
model digest, test date, corpus revision, network isolation, concurrency
conditions and result. Repeat with cold and warm runs and separately test
actual authenticated Web endpoints, native installed packages, failure
handling, maximum accepted input and production-like contention on isolated
data. Review quality with Khmer speakers and substantially broaden queries,
distractors, domain coverage and judged passage/answer relevance. Use owner
reviewed thresholds only after establishing a measured baseline. Keep the
existing limits and hosted gates unchanged until those tests pass.

Current state: deterministic fixture contract QA only. Real-engine scores
are not claimed until an actual completed run is available.
