# Samith AI — persistent development instructions

Read this file at the start of **every** development session, including a new chat. Read [the V2 index](docs/ai-v2/README.md), [product specification](docs/ai-v2/PRODUCT.md), [design specification](docs/ai-v2/DESIGN.md), [architecture and infrastructure](docs/ai-v2/ARCHITECTURE.md), [roadmap and gates](docs/ai-v2/ROADMAP.md) and [handoff ledger](docs/ai-v2/STATUS.md) before editing V2. Existing release restrictions in RELEASE_GATES.md, EXTERNAL_ACCEPTANCE.md, legal/payment documents and installation runbooks still apply.

## Non-negotiable target

- Product: **Samith AI 2.0**, owned by Ton Samith (https://tonsamith.com), existing domain https://samithai.com. One product across web, macOS and Windows. Use the existing repository; do not create a competing product or modify unrelated repositories.
- The owner explicitly rejects the current interface as the visual target. Replace the user experience with the independent, premium forest-green/charcoal design in DESIGN.md, including light/dark, full responsive navigation, English and Khmer as priority locales, keyboard and screen-reader accessibility. Do not reskin Open WebUI or copy a proprietary interface.
- Preserve working marketplace, customer/creator/admin roles, entitlements, accounts, existing data, URLs, localization, security and release gates during the transition. Existing UI can be retired only after replacement features pass parity and migration acceptance.
- Ollama-first: desktop local inference, hosted web inference through an authenticated service, explicit hybrid routing/consent; no mandatory third-party paid API. Open WebUI is separate internal tooling, not our rebranded production UI.
- No fake features, replies, model installations, usage, payments or production acceptance. Make limitations and mode explicit. Never send local conversations/files to hosted or cloud providers automatically.
- New work on scoped feature branches and pull requests, not main. Inspect main/open PRs first; do not merge/deploy or alter production without explicit owner approval and verified release gates. Preserve unrelated work.
- Never commit secrets, private data, production dumps or raw prompt logs. Do not expose Ollama directly to browsers/public internet. Keep feature flags off by default, auth/CSRF/authorization intact, migrations additive and reversible.
- Prefer current, tested dependencies; record license/security review before adding or redistributing engines, binaries, fonts, models or assets. Existing proprietary source license remains unchanged unless owner approves.
- Validate PHP/JS, framework tests, MySQL and browser checks, both themes, desktop/tablet/mobile, en/km and every affected existing role; desktop phases require actual Windows/macOS builds and installer acceptance. Report results with evidence, including untested items.
- Update STATUS.md with the PR/commit, decisions, completion, test results, blockers and precise next step. Never infer that a feature exists from a plan. Use ROADMAP.md acceptance gates to decide whether a phase is complete.
