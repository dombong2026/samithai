# Product requirements — Samith AI 2.0

## Vision
A professional original AI workspace with one shared product identity on web, macOS and Windows. Fast, calm, accessible, bilingual and useful for creators, developers, students and businesses. Keep existing platform and marketplace value while making AI the main experience. The old interface is not a design reference; replace it incrementally after functional parity. No mandatory paid AI service; hardware, hosting, electricity and optional services may have costs.

## Functional scope and priorities
| Capability | Web | macOS / Windows | Phase |
| --- | --- | --- | --- |
| Secure account, roles, preferences, sign-out and recovery | Existing backend + new UI | Secure device session; offline guest | 1–4 |
| AI assistant / model selection / multi-turn conversation / errors | Hosted | Local + optional hosted | 1–3 |
| Conversation history, search, rename, delete, export, privacy controls | Private per account | Private local SQLite; optional sync | 2–4 |
| Streaming, stop generation, retry, copy, code blocks and safe Markdown | Yes | Yes | 2–3 |
| Model manager, hardware/disk detection, download progress/cancel, verification, update/remove | View approved server models; operator controls | Native local setup/install | 3 |
| AI Writer, Developer and Translator (English / Khmer) | Yes | Yes | 4 |
| File/document analysis, OCR, citations, personal knowledge bases | Private retrieval | Local or explicitly hosted | 5 |
| Image understanding, generation, audio transcription/voice | Hardware/service dependent | Additional local engines | 5 |
| Controlled tools/agents, permissions, approvals, activity | Yes | Local sandbox or hosted | 6 |
| Marketplace, search/categories, prompt detail, cart, library and saved prompts | Preserve + redesign | Link or authenticated API after parity | 4 |
| Creator workflow, review, licensed snapshots, insights and media | Preserve + redesign | Web surface / appropriate API | 4 |
| Admin CMS, users, support, moderation, finance, legal, settings, health | Preserve + redesign | Restricted web console | 4 |
| Download center and signed desktop upgrades | Yes | Install / update / rollback | 7 |

Capabilities are roadmap commitments, not claims of completion. Distinguish chat prompt presets from fully implemented tools. Disable/hide unavailable controls rather than simulate them.

## Experience and service boundaries
- Web sends requests to Samith's authenticated backend; the browser never calls raw Ollama. Web must clearly say its inference is hosted, not offline.
- Desktop users may use a local accountless mode without internet once models/components are installed. Online login/sync separate and optional; offline changes must not silently upload.
- Hybrid routing requires visible mode/model, explicit consent before transferring private content, and no silent fallback. Local-only can be enforced even when a cloud provider is configured.
- User-selected models must come from an approved, compatible list; model quality, especially Khmer, is benchmarked and not guaranteed. Do not claim unlimited speed/quality.
- Existing 13 locale routes remain; prioritize professional en/km coverage on new screens, identify fallback for others, then translate and native-review remaining languages.
- Respect licensed prompt entitlements; never use purchased content for training or public reuse without authorization. Existing payments stay disabled until their independent legal/provider acceptance.
- Existing URLs, SEO and bookmarks preserved or explicitly mapped with tested redirects. No deleting records or changing auth semantics for design reasons.
