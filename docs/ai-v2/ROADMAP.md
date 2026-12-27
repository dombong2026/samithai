# Delivery roadmap and acceptance gates

| Phase | Deliverables | Acceptance gate |
| --- | --- | --- |
| 0 — Audit & foundation | GitHub sources, dependency/role/data inventory, desktop identification, design and architecture handbook | Actual repository evidence; owner confirms desktop source and migration constraints; no production writes |
| 1 — New web workspace alpha | Independent design system, feature-gated authenticated chat, actual approved Ollama model selection, errors, en/km, light/dark responsive | Unit/feature tests + real browser states; real staged Ollama/hardware proof before enabling; owner reviews new UX |
| 2 — Shared AI core | Provider abstraction, streaming/cancel/retry, chat CRUD/search/export, conversation security/privacy, model catalog | Test streaming and cancellation, ownership isolation, migration/rollback, rate/queue limits, no cloud by default |
| 3 — Desktop local AI | Inspect current source/install IDs; shared design implementation, native local provider, hardware detection, one-click verified setup, model manager/download/remove, SQLite history, offline UX | CI Windows and macOS supported architectures; physical-device offline tests, cancellation, install/update/rollback, no silent network |
| 4 — Full experience replacement | New public, auth, marketplace, buyer, creator, admin, support, settings and language flows; AI Writer/Developer/Translator; preserved existing business logic | Route/action parity, 13 existing locale availability, en/km native review, entitlement and authorization regression tests, desktop/tablet/mobile themes and accessibility |
| 5 — Multimodal/knowledge | Private PDF/doc analysis, citations, OCR, vision, image/audio generation/transcription as supported | Upload/tenant isolation, resource limits; verified model quality, licenses, no fabricated citations |
| 6 — Agents / integrations | Permission-gated tools, approvals/audits; optional Learn Cambodia/Bambodia/video editor APIs on separate approved work | Sandbox, owner-approved boundaries; prompt-injection and external-action tests; no unrelated repo modifications |
| 7 — Launch | Staged hosted inference, capacity, backups, migration, security, signed desktop installers/updater, release guidance, cutover | Green current CI, real staging/physical-device acceptance, independent existing RELEASE_GATES and owner written approval. Never merge/deploy automatically. |

## Operating process
1. Start each chat from root AGENTS.md, handbook and current GitHub PRs; verify actual repo state. Record scope and non-goals.
2. Dedicated feature branch, small reversible commits, meaningful tests and PR description with phase, changes, risk, migration and rollback. No unrelated churn or changing existing release gates.
3. Run standard PHP, Blade, route, Laravel tests, Vite build, dependency audits and relevant browser/MySQL checks; for desktop add platform CI and artifact checks. GitHub Actions workflows may run on different triggers; dispatch/verify the right commit if permitted. Never call unrun tests passed.
4. For each feature: real functionality, empty/loading/error states, privacy/security/permissions, en/km, both themes and responsive verification. QA matrix includes actual 320/390/768/1024/1440 widths, keyboard, reduced motion, zoom; desktop physical Windows/macOS, offline mode and signer/update verification; backend data/role/payment regression.
5. Pre-staging: licenses, hardware specs, private networking, no secrets, test user isolated, queue and capacity measurements. Preserve old release and database/storage backups, dry-run restore. Flag off by default; staging only first.
6. Promotion to production requires explicit owner approval, tested release SHA, independent operational/security/legal acceptance as applicable, migration window, rollback command and post-deploy checks. Any significant failure: flag off or revert tested release; restore only if needed under operator control. No raw Ollama public port.
7. Update STATUS.md each PR. Clearly split implemented, tests verified, external acceptance pending and next action. Do not confuse docs, visual alpha, simulated CI responses or production availability.

## Definition of done for final 2.0
All approved capabilities either fully functional or explicitly deferred by owner; new design consistent across web/desktop, working existing roles and routes/data, offline desktop/online web, no mandatory paid provider, audited licenses/security, measurable performance within capacity, reversible migrations and signed install/upgrade release. Existing marketplace payment restrictions remain unless separately verified and approved.
