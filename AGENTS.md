# Samith AI — development contract

Read README.md, INSTALLATION.md RELEASE_GATES.md and docs/ai/DEVELOPMENT.md before changes. Product version is **v0.0.1** on Web, macOS and Windows; do not change without explicit owner approval.

- The sole product is an original Ollama-powered AI workspace. The root and localized homepages present the approved public AI product showcase to guests, with labeled prewritten examples and no inference. Signed-in users retain the original Workspace or disabled entry. Do not add unrelated commerce, marketing or compatibility modules. Do not copy another proprietary interface.
- Keep the forest-green/charcoal, responsive, accessible, locally bundled English/Khmer-first design. Other locale URLs may fall back to English until translations are reviewed.
- Web uses its own private hosted inference and database, while each desktop app has independent local Ollama and local history. No desktop login or required web connection.
- Never enable inference, email delivery, or unapproved tools automatically. No public raw Ollama port, user-controlled upstream URL, cloud-model fallback or fake responses. Do not log prompts or secrets.
- Preserve existing production APP_KEY, users, roles, private media and the whole database. Never run a destructive database installer, drop unknown tables or erase pre-existing backups. For a genuinely empty installation, use the CLI instructions. Keep data changes separate from source deletion.
- Use a reviewed branch and PR, exact CI checks, inspected screenshots and isolated actual-host acceptance. Do not deploy if anything fails. Scoped Samith AI vhost changes only; no other websites or shared settings. No force-push or history rewrite.
- Keep web and desktop packages separate, locked dependencies audited, and proprietary license / third-party notices intact. Record actual results and blockers rather than claiming untested functionality.
