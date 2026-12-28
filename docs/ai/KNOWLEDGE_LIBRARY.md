# Samith AI private knowledge library — Phases 5C1–5C2 (v0.0.1)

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
  semantic retrieval, web access, autonomous/tool execution or background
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

## Phase 5C2: reviewed multi-source comparison

1. Open a saved source and select **Select for comparison**; repeat for up to
   three sources, in your desired order. Search can change the displayed list
   without changing your selection. Edit and save first; unsaved edits cannot
   enter the basket. Remove or clear the selection at any time.
2. Review the selected titles, character/line totals and the body line ranges.
   Source labels and blank separators share the existing 2,500-character /
   80-line budget; an over-limit candidate is rejected without truncation or
   loss of the previous selection. Use shorter saved excerpts if necessary.
3. **Use selected sources** performs one revision-checked, owner-scoped Web
   read or one local Desktop snapshot. Missing, deleted, foreign-account or
   changed sources cause the entire selection to fail; no partial draft is
   loaded. Remove stale entries, open the latest source and select again.
   Only source UUIDs and revisions are sent in the Web selection request.
4. The composer receives a plain-text unsent excerpt with ordered headings
   (for example, `--- Source 1: "Project scope" ---`) and the selected body text.
   For two or three sources the Documents action defaults to Compare; a user can
   change to Summarize, Ask, or another supported action. Replacing an existing
   unsent draft requires confirmation. No model call is made during selection
   or loading. Explicit Run uses the existing bounded prompt and saved history.
   Titles and excerpt text are user-reviewed, not trusted instructions; [L#]
   references are numbered against the final editable draft. The library's
   displayed ranges refer to the initial composed excerpt, not a guarantee that
   later user edits or model claims match the saved source.
5. The basket is in-memory only and cleared when the library closes. There is no
   new migration, index, cloud storage, cross-device sync, dependency, or version
   change. Deleting a source does not revoke an already reviewed draft, prior
   conversation or backup.

Tests cover ordered snapshot and revision consistency, duplicates, missing and
foreign sources, strict input, source labels, line ranges, combined bounds,
browser workflow with no inference before explicit Run, and native fixture
comparison after explicit Run. The fixture does not evaluate real-model answer
quality or semantic search.

Next: separately reviewed embedding/retrieval architecture with local index
deletion, isolation, opt-in indexing, model compatibility and evaluation.
