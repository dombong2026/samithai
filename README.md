# Samith AI

**Independent AI workspace for Web, macOS and Windows — v0.0.1**

Samith AI is an original AI workspace for conversation, writing, software development and translation, with document and multimodal tools on the roadmap. It is not a prompt marketplace.

- Website: https://samithai.com
- Owner / author: Ton Samith — https://tonsamith.com
- Product version: **v0.0.1** (no bump for minor changes, fixes or preview builds)
- Source license: proprietary; see [LICENSE.txt](LICENSE.txt).

## Start here

Read [AGENTS.md](AGENTS.md) and the [development handbook](docs/ai-v2/README.md) before editing. They contain the owner-approved design, infrastructure, platform independence, scope, phases, release gates and persistent handoff for future chats.

| Application | Source and runtime | Status |
| --- | --- | --- |
| Web | Laravel at repository root; [web platform](apps/web/README.md) | Standalone AI chat workspace at the public root and locale aliases, account/support/admin functionality. Hosted inference remains disabled until separately approved. |
| macOS | [macOS target](apps/macos/README.md), [desktop source](apps/desktop/README.md) | Bundled local UI, local storage and local Ollama preview. Physical device and distribution acceptance pending. |
| Windows | [Windows target](apps/windows/README.md), [desktop source](apps/desktop/README.md) | Bundled local UI, local storage and local Ollama preview. Physical device and distribution acceptance pending. |

One repository, three independent applications. Desktop never requires samithai.com, a web login, a hosted API or the other desktop application. Web has its own database and inference infrastructure. Shared source is build-time only.

## Development and release

- [Product scope](docs/ai-v2/PRODUCT.md) · [Design](docs/ai-v2/DESIGN.md) · [Architecture](docs/ai-v2/ARCHITECTURE.md) · [Monorepo contract](docs/ai-v2/MONOREPO.md)
- [Development instructions](docs/ai-v2/DEVELOPMENT.md) · [Roadmap](docs/ai-v2/ROADMAP.md) · [Current status / next steps](docs/ai-v2/STATUS.md)
- [Legacy retirement decision](docs/ai-v2/LEGACY_RETIREMENT.md)
- [Web installation](INSTALLATION.md) · [Release gates](RELEASE_GATES.md) · [External acceptance](EXTERNAL_ACCEPTANCE.md) · [Recovery](RECOVERY_RUNBOOK.md)

GitHub is authoritative. Use scoped PRs and validate the exact commit through [Actions](https://github.com/dombong2026/samithai/actions). Keep secrets and production databases out of Git. Set the web document root to public/. Do not expose Ollama to the internet, enable hosted inference, payments or email, distribute production installers or deploy unapproved changes.

The former storefront is retired from the active application. No new commerce or creator publishing. Existing accounts, historical purchases, licensed snapshots, legal records, private media and backups are retained without destructive migrations. Historical integration and operational records remain evidence, not current feature commitments.
