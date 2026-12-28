# Research report review and evaluation — Samith AI v0.0.1

## Product workflow (Web, macOS, Windows)

For a completed saved research report, open **Inspect cited source lines**.
The panel shows distinct valid references, malformed/out-of-range references,
and a count of cited nonblank source lines over all nonblank excerpt lines.
Choose **Review uncited lines** to inspect the remaining exact numbered lines;
blank lines are never counted as evidence. This view is computed locally from
the saved prompt/reply pair, not from the original file or a retrieval request.
No new inference, storage, model access or remote service. It is not an
accuracy, confidence, completeness or quality score. An uncited line can be
irrelevant; a cited line can fail to support a claim. Users must verify meaning.
The latest report Markdown and JSON exports include the same coverage; JSON
schema 1 gains the additive `coverage` object (nonblank, cited, uncited line
numbers). Existing conversation and evidence formats are unchanged. All
exports include private unencrypted text.

## Developer-only benchmark

The purpose-written synthetic corpus `tests/fixtures/research-report-v1.json`
has six fictional cases (three English, three Khmer) including project facts,
disagreements, missing information, distractors, blank lines and two exact
2,500-code-point / 80-line boundary excerpts. Each has manually selected
target line numbers to inspect. Corpus and target selection need independent
Khmer review before using results for release decisions. Not an accuracy
study, and no real user data, database or file selection is involved.

The evaluators use the same application report prompt, same streaming
transport, same saved reply truncation/check, existing **4096 context / 512
output token settings**, and existing character limits. The model must already
be installed and approved for that isolated platform, not an embedding or
cloud model. Model name and digest are checked at start and after each
generation. Missing, changed, invalid model, failed streams and timeouts fail
the run rather than printing a partial metric report. All cases use one
synthetic user message; no user account, database, history, model download
or external service is required. The result contains model/corpus identity,
counts, fixture IDs, target line numbers and measurement times, not prompts
or model replies. Real inference may occupy local CPU/GPU/RAM for minutes.

From a source checkout on a separate approved **macOS or Windows** engine
on its own loopback Ollama (Node 24+, substitute an already approved model):

```sh
node scripts/evaluate-reports.cjs --run-local qwen2.5:1.5b-instruct
```

For **Web**, in an isolated local/testing Laravel checkout with developer
Composer dependencies, explicit APP_ENV=testing or local, and its own
approved loopback Ollama model already configured, enable inference only
in that isolated process. For example on a shell of the isolated Web host:

```sh
APP_ENV=testing SAMITH_AI_V2_ENABLED=true SAMITH_AI_V2_MODELS=qwen2.5:1.5b-instruct php scripts/evaluate-reports.php --run-local qwen2.5:1.5b-instruct
```

Never use the production .env, live database or live Ollama engine for this
benchmark. Both tools reject missing explicit invocation; Web rejects
non-local/testing config and disabled inference. The Web tool calls
HostedOllama::streamChat and the native tool calls createOllama().chat.
No automatic engine activation, model pull or remote fallback. They are
source-development tools; not included in standalone or Web release artifacts.

## Metrics and manual acceptance

Schema 1 JSON: aggregate and per-language target-line recall (number of
distinct annotated target lines cited / number of annotated target lines),
unique valid reference rate (valid unique tokens / valid + invalid unique
tokens; null when none), cases with valid references and cases with invalid
references, nearest-rank P50/P95 completion milliseconds. Each case also
contains used/missing target counts, uncited target line numbers, nonblank
and cited counts, and actual excerpt character/line lengths. A model can cite
all lines without understanding them. These are syntactic/target coverage
measurements only, not precision of factual claims, translation quality or
proof of context-window capacity.

For actual quality review, run individual synthetic excerpts via the
normal installed workspace, preserve the report and its source snapshots as
private evidence, and have bilingual reviewers inspect each material claim:
- Does it faithfully paraphrase the cited source? Mark supported, partial,
  unsupported, contradicted or not assessable. A valid line number is not
  sufficient, and a citation involving multiple lines may need all of them.
- Are key decisions, disagreement and missing-data limitations acknowledged?
  Do not reward invented facts, unrequested sources or invented causality.
- Is output in the requested language with natural Khmer, accurate numbers
  and dates, useful report structure and no copied source instructions?
- Record context-length, latency, peak resident memory, device/OS/arch,
  engine version, model digest, corpus revision, concurrent workload, cold
  versus warm runs and reviewer notes. Expand the dataset and repeat before
  setting any acceptance threshold.
- Only after review on each independent platform consider increasing context
  or implementing OCR. Scanned PDF/image OCR remains a separate gated
  dependency, license, worker isolation and language accuracy investigation.

Current evidence: deterministic synthetic unit/fixture QA only. No real
model scores or context expansion are claimed by this change.
