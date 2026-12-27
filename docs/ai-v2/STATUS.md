# Continuation ledger

Updated: 2026-12-27. Source inspected: main 299bb793d56c995304f6e733e2ed988ba9bfff6b. Owner approved complete independent UI redesign and functional Ollama-first web/macOS/Windows vision.

## Current increment
- Development branch: `feature/samith-ai-v2-foundation-20261227`; [draft PR #7](https://github.com/dombong2026/samithai/pull/7). Initial implementation commit `68bcc592f105ba626c0d83eabd94f5c573135db0`. The branch, not main, is the current V2 source.
- Handbook and root AGENTS.md establish durable instructions for future chats.
- New feature-gated authenticated web workspace alpha: original light/dark forest-green shell, en/km UI, real model discovery and bounded synchronous server-side chat through loopback Ollama. Existing site unaffected by default. No schema/data migrations.
- Do not promote to production without real staging inference and existing gates. No desktop source migration yet.
- Tests added for the Laravel route/provider contract, disabled flag, authorization, approved models, malformed input, error and cache behavior. CI status must be read from the actual PR/commit; code inspection and fakes do not verify physical inference.

## Known blockers / questions
- Initial CI on the implementation commit: [Laravel acceptance](https://github.com/dombong2026/samithai/actions/runs/52111574524) and [PHP runtime compatibility](https://github.com/dombong2026/samithai/actions/runs/52111574527) stop at Composer security audit (73 advisories across 11 existing locked runtime packages; this V2 change did not modify dependency manifests/locks). [Queue worker](https://github.com/dombong2026/samithai/actions/runs/52111574520) passed. The dedicated V2 browser workflow checks the UI separately; focused source-contract tests are added there because the standard suite is blocked before tests. Keep the existing audit mandatory and remediate the lockfile in a separate verified maintenance increment. Do not treat isolated tests as release clearance.
- Provide existing macOS and Windows repository/source locations, install identifiers/update channel, signing/installer metadata and storage schema. None discovered in accessible samithai repository or owner repo search.
- Confirm samithai.com production deployment revision, server OS, RAM/CPU/GPU, disk, hosting capacity, whether private GPU host is available, database/backup status. Do not disclose credentials in chat/GitHub.
- Real Ollama setup, exact approved models/license and Khmer benchmarks, security/load testing and physical-device/browser tests remain unverified.
- Existing proprietary source license preserved. Open WebUI kept internal with branding. No direct cloud API; no new paid dependencies.
- Existing unrelated SEO/editorial PR #6 remains untouched.

## Next sessions
Read AGENTS.md + this handbook, inspect main/open V2 PR and CI, fix actual failures. First verify new workspace on a staging machine with approved local Ollama and obtain visual review. Then implement Phase 2 persistent conversations/streaming and provider contracts; identify existing desktop source before Phase 3. Keep all existing app functions, users and production available. Record acceptance evidence here before closing a phase; never infer completed work from this roadmap.
