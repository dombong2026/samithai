# Release gates — Samith AI v0.0.1

A source-only pass is not a production release. Website-only scope is samithai.com, with private Ollama and email activation deferred. The owner requested a clean AI-only source tree and deployment after tests pass. Existing data and other websites are out of deletion scope.

1. Exact reviewed PR and Main commit; all applicable checks green, dependency audits clean, verified web artifact and checksum. The web artifact excludes desktop code, .git, secrets, databases, logs and local models.
2. Existing data safety: preserve original APP_KEY and database/private files including all historical records. Confirm a fresh data-only recovery copy, independently verified off-host restore and strict pre/post inventory on a restricted restored-data clone. Do not manufacture or delete records to make tests pass. Do not create redundant old-code backups; retain existing off-host backup and exact Git history for rollback.
3. Actual host: PHP/MySQL compatibility, exact package with isolated cloned database, role and auth checks, no destructive migration, no other-site/configuration changes. Validate prior SHA can be restored from Git if rollback is needed. TLS, public-only document root, private paths denied, no open raw inference port.
4. Website: root and locale aliases render the approved guest-only product showcase (static prewritten examples, no inference calls); signed-in users retain the original disabled entry or enabled private AI chat. Account settings, support and authorized staff administration remain unchanged. Verify keyboard/responsive behavior, English and Khmer, both themes, real sign-in and fail-closed unauthorized requests. Disabled model/send controls and inference routes must not contact Ollama. Source and browser checks do not replace real host acceptance.
5. Cutover: quiesce only this application's writes, compare data inventory, test Nginx config, switch the Samith AI vhost only; verify exact live commit, HTTPS, assets, root, account isolation and data equality, unrelated vhosts unchanged. Abort and restore prior exact release on unexpected failure. Never overwrite current DB with a stale backup.
6. Real AI activation, tested mail delivery, legal review, independent security assessment, native-language QA, physical desktop OS testing and signed native installers remain separate. Do not claim completion or turn them on to pass a website-only release.

Do not rewrite Git history. Do not remove validated backups; this request removes previous code from the current product tree, not user records.

Meaning search has a separate Web flag, `SAMITH_AI_V2_SEMANTIC_ENABLED=false` by default. Do not activate until the approved local embedding model, engine privacy/logging, response limits, resource contention and real English/Khmer retrieval have been reviewed and tested. Desktop must pass equivalent local-only acceptance independently.

Persistent indexing is separately gated by `SAMITH_AI_V2_INDEX_ENABLED=false` by default. Rehearse additive migration and owner-scoped encrypted index lifecycle on restored data using existing APP_KEY; review model digest, vector privacy, local file limits and downgrade procedure. Test real retrieval accuracy and capacity on each independent platform before enabling.

Passage review and evidence export: verify both formats, exact Unicode/line mapping, mixed selections, stale revision rejection and native save/cancel on installed macOS and Windows builds. No model inference or new dependency; treat exported files as private unencrypted data.

Staged larger-file review: verify local-only file parsing, exact section coordinates, save-only excerpt transfer, stale read cancellation and release of temporary review state. Keep the existing storage and document limits. Run the bilingual evaluation separately on isolated real Web and native engines; record model digest, metrics, timings and hardware context, review Khmer quality and actual capacity before enabling hosted meaning search or indexing. Fixture metrics are not real-model scores.

Research reports: verify exact compiled prompt and bounded history, bilingual UI, explicit Run, no pending/failed turn export, exact numbered excerpt and safe text-only Markdown/JSON. Check malformed, blank-line, missing and out-of-range references. Physical native save/cancel and real-model report quality remain separate acceptance gates. Line checks are syntactic, not factual verification; report format recognition is not identity/provenance verification.

Source-line coverage and report benchmark: verify exact uncited line numbers, blank/invalid/duplicate handling, both export formats and bilingual review UI. Developer synthetic fixtures are not real-model scores. Record actual model digest, inputs, target metrics, latency/memory and human factual-citation review independently on Web, macOS and Windows before enlarging context or claiming quality. Keep OCR separate.

Staged PDF review: exercise actual dedicated worker in Web and each independent
native package; verify exact page/part coordinates, textless/empty, encrypted,
damaged, stale/cancelled and over-limit documents, explicit save only, no
original-file transmission or model request, and direct-import caps unchanged.
Inspect desktop/mobile screenshots. OCR remains unreleased; isolated English
CLI feasibility is not cross-platform or Khmer OCR acceptance.

Local image review: confirm PNG/JPEG validation, byte/pixel bounds, metadata
stripping, actual browser decoding, rotation/contrast/zoom, bilingual controls,
clear/close cleanup, stale decode rejection and explicit save of text only.
Verify no image bytes, path, name, inference or new IPC is transmitted; inspect
desktop and mobile screenshots. Automatic OCR remains gated on actual
redistribution notices, isolated worker security, real multilingual accuracy,
and each platform's resource/cancellation acceptance.


Image OCR pilot: source preview only until actual-host and physical desktop
acceptance. Verify exact independently locked core and official traineddata
checksums, notice inventory (including Independent JPEG Group acknowledgement),
the deterministic 256 MiB WebAssembly linear-memory modification, and the
worker-only CSP (`connect-src 'none'`, no nested workers). Audit compiled
third-party dependencies separately; npm audit alone is not a complete
vulnerability assessment. Validate measured total memory, 30-second timeout,
cancellation and worker cleanup under adversarial bounded images, offline
desktop operation, and printed/noisy/rotated English/Khmer samples with native
language review. OCR errors must never be saved or submitted automatically.
Verify Web worker route and no global CSP change. Scanned PDFs remain
unrecognized until the independently bounded rasterization phase is reviewed.


Scanned PDF pilot acceptance: verify both isolated worker response policies,
simple 2 MiB / 20-page limits, malformed and protected PDFs, unsupported
operators/annotations, actual English/Khmer recognition on separate pages,
page-switch/clear/cancel cleanup, draft-only results and no file upload or
inference. Record actual installed-device memory and latency with difficult
scans; decoder allocations are not fully bounded by the output pixel cap.
Run actual Web and native CI and individual physical-host acceptance before
release; do not enable batch scans or expand context on synthetic tests alone.


Recognition reliability pilot: validate the fixed block/page/line modes,
rotation/contrast/inversion composition, exact selected image before OCR,
option-change/clear/cancel invalidation, and preserved editable drafts.
Record actual source-bundle synthetic metrics without presenting them as
real-document accuracy. Automatic page reading order and Khmer block
recognition remain imperfect; measure real printed/photographed documents
and total-process resource use on each physical OS/actual hosted Web
browser before any broader OCR claims or activation.

Selected-region pilot: verify pointer and keyboard selection, integer bounds
(minimum 16 × 16 pixels), exact selected pixels rather than the visual overlay,
region invalidation on page change/rotation/clear, rejection of invalid
coordinates, draft preservation, and actual recognition on a rotated RGB
JPEG PDF. Compare column and line benchmark results without claiming general
accuracy improvement. Review real documents and total resource consumption
on physical devices and hosted Web before production release.

Multi-region review pilot: verify explicit staging only, duplicate
rejection, six-section / 2,500-character / 80-line combined limits (including
blank-line separators), manual ordering, removal and confirmed discard.
Retain staged text across scan-page changes, but never carry it into a
different original file. Cancelled discard or draft replacement must be
non-destructive. Loading a combined draft consumes the temporary queue,
not the user's saved sources. Confirm no automatic storage, model call,
source-file transfer, extra workers or widened permissions. Real-document
quality and physical-host resource acceptance remain separate gates.

Correction and evaluation pilot: verify literal, case-sensitive Unicode
matching (no regex or normalization), line preview, selected/all exact
replacement, blank replacement, one-step undo and invalidation by manual
edits or new source/save. Reject results outside existing draft limits
atomically; Enter in correction inputs must not submit the source form.
Verify no inference, extra storage or network call. Developer evaluation
accepts explicitly consented bounded UTF-8 text only, emits aggregate
metrics without source text or paths, and does not equate whitespace
tokens with Khmer linguistic words. Obtain physical-device, consented
real-document and human Khmer acceptance before broader accuracy claims.

Image diagnostic pilot: verify sample dimensions at most 384 × 384,
selected source crop only (no overlay), raw/adjusted luminance,
uniform/low-contrast/dark heuristics and cleanup after rotation, file/page/
region changes or clear. No automatic adjustment, OCR, persistence or
network request. Successful recognition duration is a local elapsed-time
observation, not a quality score. Inspect bilingual responsive layouts and
run both independently bundled synthetic benchmarks. Real printed/
photographed document accuracy, native-reader review and total process
memory/latency on actual physical devices and hosted Web remain gates.

Verified-text comparison pilot: exercise explicit capture and comparison
with and without a baseline, NFC/LF/outer-whitespace normalization, minimum
code-point/token/line edit counts, Khmer and supplementary Unicode, invalid
reference and exact size bounds. Manual editing, correction/undo or reference
change must invalidate previous metrics; clear, accepted source replacement,
successful save and close must release all temporary comparison state.
Review responsive bilingual screenshots. Verify no new persistence,
transport, worker, inference, dependency or model permission. Compare only
against independently reviewed consented text. Counts do not establish
OCR confidence, real-world accuracy, factual correctness or Khmer word
accuracy. Actual-host and individual physical-device acceptance stay gated.


Developer API pilot: separate approval required. Keep `SAMITH_DEVELOPER_API_ENABLED=false` until role/ownership, one-time secret display, hash-only storage, expiry/revoke/disable, disabled inference, strict JSON bounds, per-account rate limits and shared WebUI global lock pass. Rehearse additive migration on restored data; retain existing APP_KEY, users, history and developer tables. Inspect English/Khmer responsive portal and admin screenshots; independently test real local model capacity, TLS, Cloudflare/proxy auth header forwarding, IP policy, timeout, request/response cache and secret/prompt log redaction. No automatic rollout or exposure of Ollama. See docs/ai/DEVELOPER_API.md.

Compact Web chat acceptance: verify one expanding row, tool/profile/action
disclosures (keyboard, focus, dismissal, and narrow Khmer layouts), safe
formatting in streaming and saved replies, unchanged literal evidence and raw
exports, and same UUID/revision continuity after switching between two approved
fixture models. Auto must resolve only to the approved endpoint list, with
refresh fail-closed; do not enable new production models or change resource
limits. Confirm actual-host authenticated WebUI before any production cutover.


Khmer reliability / developer usage phase: distinguish natural-language quality from script detection. Verify wrong-language and repetitive output is not displayed or saved; valid short replies, explicit non-Khmer requests, code/evidence and revised drafts remain supported. Optional Khmer gate defaults off, must fail closed when enabled with no qualified model, and applies to Web and API without inference. Record digest, human Khmer quality, context capacity, elapsed time and cgroup peak/OOM events on actual host before listing or enabling any new model. Developer usage endpoint shares existing read quota, authenticates owner, exposes only aggregate admitted requests, and returns exact per-response upstream token counts only when valid. No new migration or inference activation.
