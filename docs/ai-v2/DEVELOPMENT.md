# Developer guide — alpha

## Existing app setup
Use the installed project's supported PHP/Laravel, Composer and Node versions (see manifests and CI). In an isolated checkout, run composer install, copy .env.example to .env, php artisan key:generate, configure disposable SQLite/MySQL, migrate and follow INSTALLATION.md for application installation. npm ci --ignore-scripts; npm run build. Never use production .env or DB for development. The new static CSS/JS are independent of existing global assets.

## Ollama alpha (only on a development/staging machine)
1. Install official Ollama for the OS from https://ollama.com/download; review its license and the candidate model license, size and hardware. Keep the daemon listening on **127.0.0.1:11434**; ensure cloud features disabled per official FAQ and block inappropriate egress. Do not expose ports or permit browser cross-origin access. No Ollama installation is attempted by this code.
2. Operator pulls a specifically reviewed local model, e.g. `ollama pull <approved-model:tag>`, and verifies `ollama list` and a manual inference seed. The placeholder is not a command to run verbatim. Do not select cloud model tags.
3. On that same server in private .env, set `SAMITH_AI_V2_ENABLED=true` and `SAMITH_AI_V2_MODELS=<approved-model:tag>` (comma-separated exact installed tags). The defaults are off and no approved models. Clear/rebuild Laravel config cache as appropriate in staging. Do not add model IDs or secrets to tracked production config.
4. Log in with a disposable test account, visit /account/ai. Select a listed model and send a short prompt. UI indicates **Hosted AI** because inference happens on the web server, not the browser. The alpha stores conversation only in current tab memory and sends context with each request; reload/new chat removes that memory. It does not promise no server/engine retention; audit deployment logging independently. Do not use sensitive data in this preview.
5. Empty models/disconnected/busy/rate limits are real states. To disable: restore `SAMITH_AI_V2_ENABLED=false` and rebuild config; no migration to roll back. Production activation needs separate approval.

## Validation
- `php artisan test --filter=AiWorkspaceTest` (HTTP fakes exercise contract/error/security; they are not real inference).
- `php artisan test`, `php artisan route:list`, `php artisan view:cache`, `npm run build`, `node --check public/assets/ai-v2.js`.
- Browser validation: use actual staging login, desktop/tablet/mobile widths, en/km, both modes, collapse, keyboard, status, empty list and error; check browser console, no horizontal overflow, no execution of raw model HTML. Dedicated live model acceptance on hardware; CI cannot substitute for it.
- Existing GitHub workflows and external acceptance ledgers remain mandatory. Check reports for exact commit; note workflow triggers.

## Independent desktop development
Do not install desktop dependencies on the web host. On each desktop OS, use Node 24 and run `cd apps/desktop`, `npm ci`, `npm test`, `npm start`, `npm run smoke`, `npm run smoke:fixture` (unused loopback port 11434; synthetic HTTP responses, not actual inference), then the native target package script. Click Get Ollama to open its official OS download page, complete local installation and disable cloud features; model manager downloads specifically reviewed tags with native confirmation and real daemon progress. Verify actual inference/cancellation and installer acceptance on physical devices. See [desktop setup](../../apps/desktop/README.md), [macOS](../../apps/macos/README.md), [Windows](../../apps/windows/README.md) and [monorepo contract](MONOREPO.md). Do not require a web server or web login for any desktop test. The existing web packaging workflow excludes apps/; desktop packs only apps/desktop/runtime. Separate local data and inference, not sync.
