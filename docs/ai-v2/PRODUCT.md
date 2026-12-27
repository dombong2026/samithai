# Product requirements — Samith AI 2.0

## Vision
A professional original AI workspace with one shared product identity and one repository, but independently running web, macOS and Windows applications. No cross-application runtime, web-account or API requirement for desktop. Fast, calm, accessible, bilingual and useful for creators, developers, students and businesses. Keep existing platform and marketplace value while making AI the main experience. The old interface is not a design reference; replace it incrementally after functional parity. No mandatory paid AI service; hardware, hosting, electricity and optional services may have costs.

## Functional scope and priorities
| Capability | Web | macOS / Windows | Phase |
| --- | --- | --- | --- |
| Secure account, roles, preferences, sign-out and recovery | Existing backend + new UI | Local OS user; no web account | 1–4 |
| AI assistant / model selection / multi-turn conversation / errors | Hosted | Local Ollama only | 1–3 |
| Conversation history, search, rename, delete, export, privacy controls | Private per account | Private local store; SQLite target after migration review | 2–4 |
| Streaming, stop generation, retry, copy, code blocks and safe Markdown | Yes | Yes | 2–3 |
| Model manager, hardware/disk detection, download progress/cancel, verification, update/remove | View approved server models; operator controls | Native local setup/install | 3 |
| AI Writer, Developer and Translator (English / Khmer) | Yes | Yes | 4 |
| File/document analysis, OCR, citations, personal knowledge bases | Private retrieval | Local only | 5 |
| Image understanding, generation, audio transcription/voice | Hardware/service dependent | Additional local engines | 5 |
| Controlled tools/agents, permissions, approvals, activity | Yes | Local sandbox | 6 |
| Marketplace, search/categories, prompt detail, cart, library and saved prompts | Preserve + redesign | Not a desktop runtime dependency | 4 |
| Creator workflow, review, licensed snapshots, insights and media | Preserve + redesign | Web-only business function | 4 |
| Admin CMS, users, support, moderation, finance, legal, settings, health | Preserve + redesign | Web-only administration | 4 |
| Download center and signed desktop upgrades | Optional download distribution; no runtime dependency | Install / update / rollback | 7 |

Capabilities are roadmap commitments, not claims of completion. Distinguish chat prompt presets from fully implemented tools. Disable/hide unavailable controls rather than simulate them.

## Experience and service boundaries
- Web sends requests to Samith's authenticated backend; the browser never calls raw Ollama. Web must clearly say its inference is hosted, not offline.
- Desktop always operates as an independent local, accountless application once models/components are installed. No web sign-in, web frontend, Laravel endpoint, hosted fallback, remote database or automatic sync. Desktop can start and show saved history even with Ollama unavailable.
- The web application operates on its own host and database independent of either desktop app. No future cross-platform integration or cloud routing may become a dependency; such features require separate explicit owner approval and cannot compromise the offline default.
- User-selected models must come from an approved, compatible list; model quality, especially Khmer, is benchmarked and not guaranteed. Do not claim unlimited speed/quality.
- Existing 13 locale routes remain; prioritize professional en/km coverage on new screens, identify fallback for others, then translate and native-review remaining languages.
- Respect licensed prompt entitlements; never use purchased content for training or public reuse without authorization. Existing payments stay disabled until their independent legal/provider acceptance.
- Existing URLs, SEO and bookmarks preserved or explicitly mapped with tested redirects. No deleting records or changing auth semantics for design reasons.
