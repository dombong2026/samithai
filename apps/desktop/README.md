# Standalone Samith AI Desktop runtime (macOS and Windows)

This source is shared **only at build time**. Each OS distributes a complete native Electron application containing the local renderer, main process, versioned local history and platform runtime. No Laravel, PHP/MySQL, browser connection to samithai.com, account registration, remote frontend, paid API or cross-device sync is required. Ollama is a separately installed local inference dependency, not the Samith web application. The first preview uses its own data directory and does not migrate legacy desktop records automatically.

## Setup
1. Install Node 24 on a development computer, run npm ci from apps/desktop, then npm test and npm start.
2. Install Ollama from https://ollama.com/download on each target computer. Use only reviewed local models, after checking their licenses and hardware/disk requirements.
3. Follow https://docs.ollama.com/faq to disable cloud features: set disable_ollama_cloud to true in ~/.ollama/server.json (on Windows, the user's .ollama directory) or configure OLLAMA_NO_CLOUD=1 for the daemon, then restart Ollama and independently verify its cloud-disabled status. Bind to 127.0.0.1:11434. Do not publish the port.
4. Pull an approved local model with the official Ollama tooling, e.g. ollama pull <approved-model:tag>; confirm ollama list. The placeholder is not a real model name. Model installation/download management is a later milestone; this preview lists already-installed models.
5. Open Samith AI, refresh models, select an installed local model and chat. The application refuses reported cloud/remote model metadata and never forwards prompts to an external HTTP address. Ollama's own daemon configuration must be checked separately; app code cannot attest how an external daemon was started. Verify actual offline behavior on each OS with outbound network blocked.

## Independence, storage and security
- Main process target fixed to http://127.0.0.1:11434 using Node HTTP, no proxy, redirect, user-supplied URL, website API or cloud fallback. Recheck installed local model records and show metadata before each chat; reject reported remote models. Bound input, response, concurrency and timeouts.
- Renderer loads only bundled files via a custom local scheme. CSP blocks network, context isolation/sandbox enabled, no Node access or generic IPC bridge. Navigation, popups and browser permissions denied; exact sender validation.
- Local JSON storage is in a separate **Samith AI 2 Preview** directory under system appData. Conversation history persists across restarts on that computer only. It is not encrypted in this alpha; local device permissions matter. Delete conversations within the app; no automatic sync or data upload. Existing installations and data are untouched. SQLite migration and encryption policy are future tasks.
- This alpha includes multi-turn text chat, recent local conversations, rename/delete/new, live model listing, hardware RAM/architecture, English/Khmer strings, themes and real offline/disconnected states. It retains up to 100 conversations and 80 messages each; sends at most last 10 previous messages (complete turns), bounded context and last user prompt. Not all models support chat.
- No installer, model downloads, streaming, file processing, system tools, cloud mode, account coupling, update service or telemetry yet. These are future work, not simulated buttons.

## Builds and QA
Run npm ci, npm test, npm run smoke; then npm run package:macos on macOS or npm run package:windows on Windows. Platform build scripts in their own directories produce standalone portable release candidates, ZIP archives and SHA-256 checksums; no dependency on the web build. Platform CI validates tests, smoke and packages on each OS, including separate macOS CPU architectures. Actual offline Ollama inference, signing/notarization, installer/update, accessibility, native Khmer review, dependency audit and physical hardware acceptance remain release requirements. Portable artifacts are development candidates, not signed installers or production releases.

Electron version is pinned and dependency lock is committed. Review dependency notices, runtime/model licenses and npm audit before release. Original application source remains proprietary. See https://www.electronjs.org/docs/latest/tutorial/security/ for security guidance.
