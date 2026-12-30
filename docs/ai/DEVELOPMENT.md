# Samith AI — development handoff (v0.0.1)

Product owner: Ton Samith (https://tonsamith.com). Repository: dombong2026/samithai. Web: samithai.com.
This is the authoritative AI-only development scope. Read AGENTS.md, INSTALLATION.md, RELEASE_GATES.md and this guide before changes, and keep this guide current.

## Scope and design

Original premium conversational workspace: forest-green / charcoal palette, restrained accent, light and dark themes, responsive compact controls, Khmer and English with local Noto Sans Khmer and accessible labels. The root and localized home show the approved long-form, bilingual AI product showcase to guests. Its capability cards and workflow demonstrations use explicitly labeled prewritten content only and never call AI routes. Authenticated users retain the existing disabled entry or functional private chat if inference has been explicitly enabled. Guest main and vertical menus and footer remain managed through Appearance; the showcase uses the shared theme preference and local Khmer font. Account, support, authentication and staff user administration use the same original design. No unrelated commercial or content modules. No pixel-for-pixel imitation of another proprietary product.

Design tokens (light / dark): canvas #F7F9F7 / #111815, sidebar #EDF2EE / #19241E, surface #FFFFFF / #202D25, active #DCE9DF / #2A4032, foreground #16251C / #EDF5EF, accent #276341 / #85D7A0. Visible focus, keyboard navigation and escape, 44px primary touch targets, reflow at 320 / 390 / 768 / 1024 / 1440px, reduced motion. UI elements must be functional or visibly disabled with an honest explanation. Never fabricate output or model availability.

## One repository; three independent products

| Platform | Source | Runtime and storage |
| --- | --- | --- |
| Web | Laravel root; apps/web/README.md | PHP 8.3+, isolated MySQL or SQLite; hosted private Ollama; account-scoped encrypted history |
| macOS | apps/macos / apps/desktop | Electron bundled local renderer, sandboxed IPC, fixed localhost Ollama, independent local history |
| Windows | apps/windows / apps/desktop | Same build-time desktop source, separate executable, local engine and data |

No runtime loading the website into desktop, web credentials on desktop, shared login necessity, mandatory cloud AI, or dependency on another platform being online. Shared design and build-time code are fine. Each desktop product runs separately on its own computer. Preserve package identity and version 0.0.1. No release-version increment without explicit owner approval.

## Infrastructure and boundaries

Web browser -> HTTPS Laravel -> authenticated CSRF protected same-origin endpoints -> approved fixed loopback Ollama deployment. For separated inference hosts use a separately reviewed authenticated private proxy, not public port 11434. Keep the hosted inference and mail flags disabled until real infrastructure acceptance. Bound model selection, input, timeouts, concurrency, cancellation, IP/user throttling and history size; no prompt/secret logs. Web data remains in its own database, private media is never made public. Desktop renderer has no network, local Ollama API only via tightly scoped IPC; no arbitrary shell execution or external provider fallback. Desktop uses local history and user-controlled local models. Preserve locks and audit all dependencies.
See DOCUMENTS.md for bounded UTF-8 document analysis, WORKSPACE_HISTORY.md for private history search, draft reuse and portable exports, and KNOWLEDGE_LIBRARY.md for private excerpt storage and explicit draft selection; explicit trust boundary and consent. Code task results are text, not executable.
Existing production data and private files remain untouched by source cleanup. A fresh database only includes AI, accounts, audit/support and Laravel infrastructure. Keep historical tables intact if present and never run destructive migration/reset against production. Git history retains exact prior source. Verify a restored data clone and safe rollback before any live change.

## Phases and acceptance

| Phase | Current scope | Gate / next |
| --- | --- | --- |
| 1–2 | Clean original WebUI, sign-in, privacy, approved models, history CRUD, streamed chat and cancellation | PHP/SQLite/MySQL/browsers, real staged Ollama pending |
| 3 | Independent macOS Intel/Apple Silicon and Windows x64 packages; local models and history | Native CI and real-device offline acceptance; signed installers/update pending |
| 4 | Writer, Developer, Translator; coherent auth/settings/support/staff UI | Real browser and bilingual manual review |
| 5A | Documents: bounded TXT/Markdown import, line references, explicit submission and storage limits | Feature, browser and desktop fixture tests; real-model evaluation pending |
| 5B1 | Multi-source text comparison, document Q&A, raw CSV/JSON, atomic selection of up to three files | Structured prompt, browser and native fixture tests; source labels and privacy boundaries |
| 5B2A | Local, text-only OOXML (Word DOCX, Excel XLSX, PowerPoint PPTX) extraction; live excerpt count and clear | Bounds, ZIP consistency, CRC and XML constraints, browser/native fixture tests; no new dependencies |
| 5B2B1 | Local selectable-text PDF extraction, explicit page markers, dedicated bounded worker; improved source review layout | Exact locked PDF.js package and license, audit, local/browser/native fixture and timeout tests |
| 5B2B2 | Larger PDF excerpts, separately approved OCR for image-only/scanned PDFs | Evaluated Tesseract.js 7.0.0 plus EN/KM data; deferred bundling until traineddata provenance, notices, isolated WASM permission, offline memory/time and accuracy are reviewed |
| 5B3A | Private keyword search across saved titles, prompts and replies; reuse message as unsent draft; text/Markdown/JSON export | Web owner-scoped POST and validation; local desktop search; no inference, schema change, new dependency, synchronization or original file access. See WORKSPACE_HISTORY.md. |
| 5C1 | Private knowledge library: bounded reviewed excerpts, literal search, edit/delete and explicit Documents draft reuse | Encrypted account storage on Web; separate OS-protected file on each desktop; no automatic inference, schema change is additive. See KNOWLEDGE_LIBRARY.md. |
| 5C2 | Explicit selection of up to three saved sources, labeled draft, source line ranges, shared document budget and revision-checked snapshot | Same-origin account-scoped Web read; local native IPC; no partial selection, model request until explicit Run, migration or dependency. See KNOWLEDGE_LIBRARY.md. |
| 5C3A | Explicit bounded semantic ranking and reviewed Q&A draft | Up to 12 recent excerpts, separate hosted flag off by default, fixed installed embedding model, no index or automatic inference; see KNOWLEDGE_LIBRARY.md. |
| 5C3B | Per-source opt-in persistent index, deterministic overlapping chunks, query-only indexed search across up to 50 sources, passage ordinal, rebuild/removal | Encrypted owner-scoped Web index (additive table, independent flag off), atomic local index with independent storage, digest and revision checks; actual multilingual quality pending. |
| 5C3C | Exact passage preview, mixed reviewed selection, summary/Q&A/compare drafts, Markdown and JSON evidence export | Independent local/browser save, saved excerpt and draft coordinates, revision validation; no new migration, dependency or model. |
| 5C3D | Local staged 64 KiB text file review, independent ENG/KHM retrieval benchmark and metrics | No batch uploads, storage/context limit changes, migrations or dependencies. Real-model scores pending separately on isolated Web and desktop devices; see RETRIEVAL_EVALUATION.md. |
| 5C3E | Bounded evidence-referenced research reports, revision-checked report draft, cited-line inspection and latest report Markdown/JSON export | Syntax/range only, no authenticated provenance. No enlarged context, new dependency, migration or automatic inference. Fixture and independent native acceptance; real-model quality pending. |
| 5C3F | Source-line coverage review and a bilingual developer report benchmark (6 synthetic cases; two exact-limit inputs) | Deterministic citation target metrics, not semantic quality. Real model measurements, Khmer review, latency/memory and factual citation support remain pending. See REPORT_EVALUATION.md. |
| 5C3G | Staged larger selectable-text PDF review (2 MiB, 20 pages, 65,536 extracted code points, 100 review entries); local OCR feasibility | No direct prompt/context change. Explicit per-section save; textless pages are not evidence. English CLI feasibility only; see OCR_FEASIBILITY.md. |
| 5C3H1 | Local bounded static PNG/JPEG image review, rotate, contrast, actual-size view, manual transcription, synthetic English/Khmer OCR lab | No new product dependencies or permissions. Explicit save only, metadata stripped, stale read cleanup. Isolated npm audit clean; Khmer sample missed one code point. See OCR_FEASIBILITY.md. |
| 5C3H2 | Experimental local image OCR (English or Khmer), one-shot isolated worker, explicit review sections, cancellation, official pinned tessdata_fast | Actual local Chromium synthetic recognition; native and Web CI required. Core upstream notices retained, exact hashes, 256 MiB WASM maximum, 30-second deadline; no new storage or inference. Production legal/security, multilingual and real-device resource gates remain. |
| 5C3H3 | Experimental simple image-only PDF page review and OCR (EN/KM) | Bounded disposable local raster worker; 2 MiB / 20 pages / 4 MP; 12 s rendering deadline, 30 s OCR deadline. Actual local Chromium synthetic scan recognition on both languages. No automatic batch OCR, network upload or enlarged model context; native/Web CI and production gates remain. |
| 5C3H4 | Experimental block/page/line recognition profiles, invert colors, actual bundled OCR synthetic variants benchmark | Exact Web/native assets reused. 14 synthetic cases per bundle (28 total); isolated local Chromium, both clean-language baselines retained. Khmer block missed a code point, single line exact; two-column layout unreliable. Real scanned documents, native-reader review, total memory/latency and production/physical device acceptance still pending. |
| 5C3H5 | Experimental selected-area OCR in image/simple scan review; pointer and pixel-coordinate selection, rotated RGB JPEG PDF fixture | Only selected pixels enter the existing worker; selection is local and ephemeral, no automatic save or enlarged context. Actual Chromium tests for English and Khmer regions and rotated color scan; Web and native CI required. |
| 5C3H6 | Explicit staged OCR review from one image or supported simple scanned PDF; manual reading order, remove and combined editable draft | Up to six sections under the existing 2,500-character / 80-line draft limits including separators. Temporary text and preview metadata only, no extra workers or saved-file data; actual local Chromium synthetic English/Khmer region and multipage review; native and Web CI required. |
| 5C3H7 | Local exact-match correction and consented text-evaluation tooling | Bounded selected/all literal replacements, match line preview and undo; source-only metrics compare reference, recognized and optional corrected excerpts. No inference, new storage/permission or dependency changes. Actual Chromium synthetic EN/KM correction and mobile/desktop layouts; real-document/physical-host quality remains pending. |
| 5C3H8 | Local sampled image diagnostics and successful-recognition timing | Explicit 384 × 384 maximum downsample of current crop, raw/adjusted luminance spans/median and heuristic hints; no pixel retention, worker/engine/permissions changes or accuracy claim. Actual synthetic browser flows and separate 34-case bundle benchmark; real-document/physical-device gates remain. |
| 5C3H9A | Optional in-app comparison against a human-verified reference with a before-edit snapshot and current-draft metrics | Bounded local edit counts, explicit comparison, stale invalidation and clear/adopt/save/close cleanup. Shared source-only CLI evaluator; no runtime cross-platform dependency, storage, inference, new package or permission. Synthetic comparison is not OCR accuracy. |
| 5C3H9B | Consented real-document and physical-device evaluation; further scoped review usability | Collect original printed/photographed EN/KM samples and human references; use explicit developer tools for error metrics and record total process RSS/latency on actual hosted Web and independent native devices. No automatic batch recognition or context enlargement on synthetic evidence alone. |
| 6 | Optional creative/voice/agent capabilities | Only after scoped approval, permission/audit/security review |
| 7 | Actual hosted inference/gpu capacity, backup/restore, SMTP, legal/privacy, signed native builds and controlled deployment | All release gates; no implicit live activation or production changes |

## Development procedure

Use reviewed branches and PRs into main; no direct untested overwrites or force-push. Run PHP acceptance, PHP 8.3–8.5, MySQL/browser, streamed fixture browser, dependency audit, synthetic restore, queue and three native architecture tests. Build web-only checksummed package and review visual artifacts. The workflows must test the exact candidate. Report queued/failed/missing checks as such. Fixture output is not real-model proof. Native CI packages are development previews, not signed releases. Keep release gates and this file updated on each substantive PR. Live deployment is separate from GitHub merge.

## Separate developer API pilot (Web only)

The proposed `/developer` portal adds account access requests, administrator review,
hashed one-time API keys with expiry/revocation, aggregate request metadata and
bounded bearer-authenticated model listing and text chat. It is disabled by
default independently of WebUI inference. No desktop changes, upstream exposure,
automatic activation, new dependency, billing or fabricated token accounting.
See [Developer API](DEVELOPER_API.md) for scope, security and capacity gates.


## Web Khmer language reliability

The Web system instruction follows explicit output language, Khmer script/locale, and short language-neutral follow-ups. Writer and Khmer-target Translator use bounded server-owned guidance; Developer and evidence-document prompt contracts are unchanged. Long original-writing requests echoed verbatim or as a substantial prefix are reported as a quality failure without saving the incomplete turn; the draft stays editable. This is a narrow echo check, not grammar or semantic validation, and does not attempt a retry or fabricate a response. No model downloads, context/prediction increases, dependency, migration, timeout, service limit, public port, or feature flag changes.

Actual model observation (qwen2.5:0.5b, private host): a synthetic Khmer story request generated the same echoed request under the existing instruction and a bilingual alternative with 64-token deterministic evaluation. Prompt engineering has not established professional Khmer fluency. Retain the current engine limits and require real, human-reviewed bilingual acceptance before deploying quality-related changes; fixture tests only verify routing and echo handling. The separate authenticated-browser regression uses a fixture admin at 320, 390, 768, 1024 and 1440 CSS pixels in both locales and themes.

### Compact Web conversation controls

The authenticated Web composer uses one expanding input row with a tool disclosure on the left and model selection/send (or stop) on the right. Auto selects the last approved model on the current conversation if still available, otherwise the first model returned by the existing approved-model endpoint. Manual selection and refresh do not change the conversation UUID. No model is downloaded, enabled, or guessed from unverified capabilities. Structured tasks retain their independent private-context boundary.

The title/action disclosure is in the header, with export formats preserved; the existing navigation sidebar ends in an account disclosure with role-gated links. Message copy and draft actions retain raw content. The same DOM-only formatting subset runs for streaming and saved assistant messages; incomplete emphasis is provisional, and source evidence, user text, escaped punctuation and fenced code are not interpreted as HTML. Browser regression exercises the compact composer, menu accessibility, formatting during streaming, real fixture model switching, and existing privacy/scrolling contracts. No database or server configuration change is required. Production actual-host acceptance and exact CI remain required.



Web-only Khmer reliability / Developer API usage phase: concise neutral standard Khmer guidance, narrow wrong-language/repetition review (not a fluency classifier), buffered Khmer replies before saving/presentation, and a default-off operator acceptance gate. A model is qualified only by explicit actual-host and Khmer-language review; do not enable untested models. Developer API now has bearer-authenticated owner-only admitted usage totals and optional actual per-response upstream token counts. No migration, dependencies, new inference capacity, credentials or prompt logging. See KHMER_EVALUATION.md and DEVELOPER_API.md.
