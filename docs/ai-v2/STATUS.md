# Continuation ledger

Updated: 2026-12-27. Source inspected: main 299bb793d56c995304f6e733e2ed988ba9bfff6b. Owner approved complete independent UI redesign and functional Ollama-first web/macOS/Windows vision.

## Current increment
- Handbook and root AGENTS.md establish durable instructions for future chats.
- New feature-gated authenticated web workspace alpha: original light/dark forest-green shell, en/km UI, real model discovery and bounded synchronous server-side chat through loopback Ollama. Existing site unaffected by default. No schema/data migrations.
- Do not promote to production without real staging inference and existing gates. No desktop source migration yet.
- Tests added for the Laravel route/provider contract, disabled flag, authorization, approved models, malformed input, error and cache behavior. CI status must be read from the actual PR/commit; code inspection and fakes do not verify physical inference.

## Known blockers / questions
- Provide existing macOS and Windows repository/source locations, install identifiers/update channel, signing/installer metadata and storage schema. None discovered in accessible samithai repository or owner repo search.
- Confirm samithai.com production deployment revision, server OS, RAM/CPU/GPU, disk, hosting capacity, whether private GPU host is available, database/backup status. Do not disclose credentials in chat/GitHub.
- Real Ollama setup, exact approved models/license and Khmer benchmarks, security/load testing and physical-device/browser tests remain unverified.
- Existing proprietary source license preserved. Open WebUI kept internal with branding. No direct cloud API; no new paid dependencies.
- Existing unrelated SEO/editorial PR #6 remains untouched.

## Next sessions
Read AGENTS.md + this handbook, inspect main/open V2 PR and CI, fix actual failures. First verify new workspace on a staging machine with approved local Ollama and obtain visual review. Then implement Phase 2 persistent conversations/streaming and provider contracts; identify existing desktop source before Phase 3. Keep all existing app functions, users and production available. Record acceptance evidence here before closing a phase; never infer completed work from this roadmap.
