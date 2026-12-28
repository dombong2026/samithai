# Standalone Samith AI Desktop runtime (macOS and Windows)

This source is shared **only at build time**. Each OS distributes a complete native Electron application containing the local renderer, main process, versioned local history and platform runtime. No Laravel, PHP/MySQL, browser connection to samithai.com, account registration, remote frontend, paid API or cross-device sync is required. Ollama is a separately installed local inference dependency, not the Samith web application. The first preview uses its own data directory and does not migrate other application records automatically.

Release identity: **v0.0.1**. V2 is an internal redesign initiative. Preserve the existing preview data-directory and bundle identity; bump version only with explicit owner approval.

## Setup
1. Install Node 24 on a development computer, run npm ci from apps/desktop, then npm test and npm start.
2. Click Get Ollama in Local AI setup to open the fixed official platform download page. Install the official Ollama application using the OS installer on each target computer; Samith AI does not run installer scripts or request elevation. Use only reviewed local models, after checking their licenses and hardware/disk requirements.
3. Follow https://docs.ollama.com/faq to disable cloud features: set disable_ollama_cloud to true in ~/.ollama/server.json (on Windows, the user's .ollama directory) or configure OLLAMA_NO_CLOUD=1 for the daemon, then restart Ollama and independently verify its cloud-disabled status. Bind to 127.0.0.1:11434. Do not publish the port.
4. In Model manager, choose one of the two reviewed catalog tags and confirm the approximate download size and license in the native dialog. Ollama downloads from its registry using the local /api/pull endpoint (internet and adequate free disk required); app shows real per-layer progress, allows cancelling the request, and verifies model presence/capabilities before success. Alternatively pull a reviewed model with official Ollama tooling. Cancelling aborts the app request; verify daemon status/partial downloads before retrying.
5. Open Samith AI, refresh models, select an installed local model and chat. The application refuses reported cloud/remote model metadata and never forwards prompts to an external HTTP address. Ollama's own daemon configuration must be checked separately; app code cannot attest how an external daemon was started. Verify actual offline behavior on each OS with outbound network blocked.

## Independence, storage and security
- Main process target fixed to http://127.0.0.1:11434 using Node HTTP, no proxy, redirect, user-supplied URL, website API or cloud fallback. Recheck installed local model records and show metadata before each chat; reject reported remote models. Bound input, response, concurrency and timeouts. Streaming NDJSON is validated and size-limited, with no external host or redirect; only completed responses are saved. Stopping generation aborts the request and keeps the unsent draft in the composer for retry, without saving partial replies.
- Renderer loads only bundled files via a custom local scheme. CSP blocks network, context isolation/sandbox enabled, no Node access or generic IPC bridge. Navigation, popups and browser permissions denied; exact sender validation.
- Local JSON storage is in a separate **Samith AI 2 Preview** directory under system appData. Conversation history persists across restarts on that computer only. It is not encrypted in this alpha; local device permissions matter. Delete conversations within the app; no automatic sync or data upload. Existing installations and data are untouched. SQLite migration and encryption policy are future tasks.
- This alpha includes multi-turn text chat, recent local conversations, rename/delete/new, live model listing, hardware RAM/architecture, English/Khmer strings, themes and real offline/disconnected states. It retains up to 100 conversations and 80 messages each; sends at most last 10 previous messages (complete turns), bounded context and last user prompt. Not all models support chat.
- File processing, system tools, cloud mode, account coupling, update service and telemetry are not implemented. Get Ollama opens the official download page, not an unattended installation. A Windows installer, signed/notarized distributions and independent engine configuration verification remain gates.

## Builds and QA
Run npm ci, npm test, npm run smoke, npm run smoke:fixture (port 11434 must be free; synthetic loopback fixture, not actual inference); then npm run package:macos on macOS or npm run package:windows on Windows. Platform build scripts in their own directories produce standalone portable release candidates, ZIP archives and SHA-256 checksums, plus a macOS unsigned development DMG verified by hdiutil; no dependency on the web build. Platform CI validates tests, smoke and packages on each OS, including separate macOS CPU architectures. Actual offline Ollama inference, signing/notarization, installer/update, accessibility, native Khmer review, dependency audit and physical hardware acceptance remain release requirements. All artifacts are development candidates, not signed installers or production releases. Test the actual DMG installation and Windows package on physical devices; never bypass OS protections.

Electron version is pinned and dependency lock is committed. Review dependency notices, runtime/model licenses and npm audit before release. Catalog reviewed on 2026-12-27: https://ollama.com/library/qwen2.5:1.5b-instruct (~986 MB, Apache-2.0) and https://ollama.com/library/qwen2.5:7b-instruct (~4.7 GB, Apache-2.0). These public tags are mutable, not pinned digests; no model weights are redistributed or guaranteed to meet Khmer quality or hardware targets. Recheck exact digest/license and capacity before a production model distribution. API references: https://docs.ollama.com/api/chat and https://docs.ollama.com/api/pull. Original application source remains proprietary. See https://www.electronjs.org/docs/latest/tutorial/security/ for security guidance.

Document analysis supports explicit bounded UTF-8 TXT/Markdown/CSV/JSON import and local DOCX/XLSX/PPTX/PDF text extraction, multi-source comparison and document Q&A using the local Ollama model; see ../../docs/ai/DOCUMENTS.md. It does not upload documents to the web service.

PDF support uses a pinned local PDF.js build. The desktop npm commands prepare the bundled library and worker automatically from the independently locked desktop dependencies. No external PDF service or runtime web dependency is needed. OCR and image-only PDFs remain unsupported.

### Private conversation tools (Phase 5B3A)

Use **Search conversations** in the sidebar to find saved title or message text, without Ollama or network access. Select a result to open it. **Use as draft** fills an empty composer with a saved message; it never sends or replaces an unsent draft. Select Text, Markdown or JSON before choosing Export; the native save dialog selects the destination. Exported files are plaintext and may contain private information. No website, account, sync or new data schema is needed. See [workspace history](../../docs/ai/WORKSPACE_HISTORY.md).

The private knowledge library stores bounded reviewed excerpts in a separate local file; Web is not required. See [Knowledge library](../../docs/ai/KNOWLEDGE_LIBRARY.md).

Phase 5C2 adds revision-checked selection and comparison of up to three local knowledge excerpts, with labeled unsent draft and no Web dependency.

Phase 5C3A: optional meaning search ranks only up to 12 recent local saved excerpts after explicit consent. It requires an independently installed, approved local `bge-m3:latest` model; no automatic download, persisted vectors or Web access. See [usage and limits](../../docs/ai/KNOWLEDGE_LIBRARY.md).

Phase 5C3B: optional per-source index includes derived vectors (not app-encrypted) in the existing local knowledge file. It has an 8 MiB cap with indexes and 1 MiB otherwise; edit/delete atomically invalidate vectors. Model digest pins compatibility. Remove indexes and verify backup before downgrade; never synchronize with Web. See [knowledge index lifecycle](../../docs/ai/KNOWLEDGE_LIBRARY.md).

Phase 5C3C: browse exact saved passages offline, select passages or whole excerpts, prepare editable drafts and save revision-checked evidence in Markdown/JSON through a native save dialog. Evidence files contain private text and are not app-encrypted. See [knowledge library](../../docs/ai/KNOWLEDGE_LIBRARY.md).

Phase 5C3D: locally review a UTF-8 TXT/MD/CSV/JSON file up to 64 KiB as smaller editable source excerpts. No full file upload or automatic save/indexing. Developer-only [retrieval benchmark](../../docs/ai/RETRIEVAL_EVALUATION.md) uses the installed approved local engine; no website dependency, model pull or version change.

Phase 5C3E: prepare a local research report from reviewed excerpts, inspect cited lines in saved replies, and explicitly export the latest report as Markdown or JSON using the native save dialog. Same local engine and history, no website access, migration, new dependency or version change. See [document workflow](../../docs/ai/DOCUMENTS.md).

Phase 5C3F: inspect cited/uncited source lines from completed local reports, and export coverage with the reviewed source. [Developer report evaluation](../../docs/ai/REPORT_EVALUATION.md) is an explicit source-checkout benchmark on the installed local engine, with no website dependency or new model/dependency.

Phase 5C3G: locally review selectable-text PDFs up to 2 MiB and 20 pages, one
page/section at a time; explicit save only and no Web dependency. Textless
pages cannot be loaded. No OCR engine installed or bundled; see the [review scope](../../docs/ai/KNOWLEDGE_LIBRARY.md).
