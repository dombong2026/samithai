# Continuation ledger

Updated: 2026-12-27. Source inspected: main 299bb793d56c995304f6e733e2ed988ba9bfff6b. Owner approved complete independent UI redesign and functional Ollama-first web/macOS/Windows vision. Subsequent explicit owner decision: all three in **this same repository**, **independent at runtime**, no desktop reliance on web application or each other.

## Current increment
- Development branch: `feature/samith-ai-v2-foundation-20261227`; [draft PR #7](https://github.com/dombong2026/samithai/pull/7). Initial implementation commit `68bcc592f105ba626c0d83eabd94f5c573135db0`. The branch, not main, is the current V2 source.
- Handbook and root AGENTS.md establish durable instructions for future chats.
- New feature-gated authenticated web workspace alpha: original light/dark forest-green shell, en/km UI, real model discovery and bounded synchronous server-side chat through loopback Ollama. Existing site unaffected by default. No schema/data migrations.
- Do not promote to production without real staging inference and existing gates. Fresh standalone desktop source added in apps/desktop with separate apps/macos and apps/windows build targets. Legacy installed app migration is still pending; no old installations are overwritten.
- Tests added for the Laravel route/provider contract, disabled flag, authorization, approved models, malformed input, error and cache behavior. CI status must be read from the actual PR/commit; code inspection and fakes do not verify physical inference.

- Desktop alpha adds its own local Ollama provider, own versioned local JSON history with create/select/rename/delete and persistence, independent original light/dark en/km UI, model listing and system info, Electron sandbox/no network renderer, platform packaging and Windows/macOS CI. Desktop app requires separately installed/configured local Ollama; actual model downloads, signed installers and offline physical device acceptance remain pending.
- Implemented GitHub web preview at e94e3292b00266948495cab9c1c07569c1f54494: focused Laravel and browser workflow passed, queue worker passed; standard PHP audit failed. New desktop lock generated with npm; npm audit reported zero advisories, seven local Node contract/history tests passed, and all new JS/CJS syntax checks passed. Local Chromium executable was unavailable, so native UI rendering/smoke must be verified by platform CI. Check newest desktop matrix and exact commit before claiming platform success.
- No production modifications. Web ZIP excludes apps/; desktop packaging includes only bundled runtime. Existing legacy code retained unless proven unused and approved for removal.

## Known blockers / questions
- Initial CI on the implementation commit: [Laravel acceptance](https://github.com/dombong2026/samithai/actions/runs/52111574524) and [PHP runtime compatibility](https://github.com/dombong2026/samithai/actions/runs/52111574527) stop at Composer security audit (73 advisories across 11 existing locked runtime packages; this V2 change did not modify dependency manifests/locks). [Queue worker](https://github.com/dombong2026/samithai/actions/runs/52111574520) passed. The dedicated V2 browser workflow checks the UI separately; focused source-contract tests are added there because the standard suite is blocked before tests. Keep the existing audit mandatory and remediate the lockfile in a separate verified maintenance increment. Do not treat isolated tests as release clearance.
- Owner approved fresh desktop source in this repository. Confirm existing installed macOS bundle identifier, Windows package/updater identity, signing and local storage schema only before in-place replacement. For now safe preview namespace avoids overwrite.
- Confirm samithai.com production deployment revision, server OS, RAM/CPU/GPU, disk, hosting capacity, whether private GPU host is available, database/backup status. Do not disclose credentials in chat/GitHub.
- Real Ollama setup, exact approved models/license and Khmer benchmarks, security/load testing and physical-device/browser tests remain unverified.
- Existing proprietary source license preserved. Open WebUI kept internal with branding. No direct cloud API; no new paid dependencies.
- Existing unrelated SEO/editorial PR #6 remains untouched.

## Next sessions
Read AGENTS.md + this handbook, inspect main/open V2 PR and CI, fix actual failures. First verify new workspace on a staging machine with approved local Ollama and obtain visual review. Then implement Phase 2 web persistence/streaming and independent desktop streaming/managed engine, offline device checks, signed installers and legacy upgrade audit. Read MONOREPO.md first; a shared repo is not a shared runtime. Keep all existing app functions, users and production available. Record acceptance evidence here before closing a phase; never infer completed work from this roadmap.
