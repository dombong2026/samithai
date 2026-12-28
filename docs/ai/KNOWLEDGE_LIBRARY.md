# Samith AI private knowledge library — Phase 5C1 (v0.0.1)

## Purpose and workflow

Open **Knowledge library** from the workspace sidebar. Select **New source**,
enter a short title and reviewed UTF-8 excerpt, and save. Alternatively, import
a supported file in AI Documents, review the extracted text, then use **Copy
current document excerpt** within the library. The application does not store
the original file, filename, or file path in the library. Search matches a
literal case-insensitive substring of the title or full excerpt, including Khmer.
Select a result to review, update, delete, or **Use as document draft**. Loading
a source replaces an existing unsent draft only with confirmation. It never
submits a model request automatically. Select an appropriate document task and
explicitly run it to analyze the excerpt with the configured Ollama engine.

Limits: 50 saved excerpts per account or desktop installation, title 100
Unicode characters, excerpt 2,500 characters / 80 lines / 12,000 UTF-8 bytes.
Leading and trailing whitespace are trimmed, newlines normalized to LF.
The UI shows character and line counts. Literal search, not SQL wildcard
or semantic search. Summaries exclude body text; selecting a source retrieves
it separately. Saved revisions reject stale edits and deletes. Text is rendered
literally, not interpreted as HTML or executed.

## Architecture and privacy

- Web: same-origin, authentication, configured email verification, existing
  feature flag, CSRF, per-user throttles, private no-store responses. The
  additive `ai_knowledge_sources` table has owner foreign key cascading on
  account deletion. Title and body are encrypted with the Laravel application
  key; search decrypts only the bounded owner's sources. Keep application
  encryption keys and backups secured. Do not log text, search terms or models.
- macOS and Windows: same build-time renderer, independently packaged;
  fixed typed IPC in the sandboxed local app, separate `knowledge-v1.json`
  in the existing app user-data directory, bounded 1 MiB, atomic replacement
  and restrictive OS permissions. Corrupt/oversized files fail closed without
  replacement. Local data is not application-encrypted; use OS account and disk
  security. There is no Web URL, Web login, shared DB or cross-device sync.
- Neither storage path contacts Ollama when listing, searching, saving, editing,
  deleting or loading a source. A separate explicit Documents task may send
  the excerpt to the platform's approved Ollama service and save it in that
  conversation. Deleting a source never deletes past chats, exports or backups.
- No remote fetching, new dependencies, embeddings, semantic RAG, OCR,
  multi-source retrieval, web access, autonomous/tool execution or background
  inference. Treat source content as untrusted; citation checking cannot prove
  factual accuracy.

## Rollout and verification

Keep version 0.0.1 and all current release gates. Review on a feature branch,
run the full Web and native matrix and browser/native fixtures. The new migration
only creates a new table; rehearse on an isolated restored data clone with the
existing application key, confirm backup/restore, and apply via the reviewed
normal migration process only after explicit deployment approval. Never run
destructive rollback/reset against production. An application-code rollback can
leave the added table and data intact. Native update retains existing history;
test backups and restore of this new local file independently. Real-device
and real-model verification remains a release gate.

Next: explicit multi-source selection with source attribution and total context
bounds; then separately reviewed embedding/retrieval architecture with local
index deletion, isolation, opt-in indexing, model compatibility and evaluation.
