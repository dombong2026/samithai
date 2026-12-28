# Samith AI private knowledge library — Phases 5C1–5C3B (v0.0.1)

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
The UI shows character and line counts. Keyword search uses literal substrings, not SQL wildcards. Optional meaning search is described below. Summaries exclude body text; selecting a source retrieves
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
  in the existing app user-data directory, bounded 1 MiB without indexes / 8 MiB with indexes, atomic replacement
  and restrictive OS permissions. Corrupt/oversized files fail closed without
  replacement. Local data is not application-encrypted; use OS account and disk
  security. There is no Web URL, Web login, shared DB or cross-device sync.
- Neither storage path contacts Ollama when listing, keyword searching, saving, editing,
  deleting or loading a source. A separate explicit Documents task may send
  the excerpt to the platform's approved Ollama service and save it in that
  conversation. Deleting a source never deletes past chats, exports or backups.
- No remote fetching, new dependencies, OCR,
  web access, autonomous/tool execution or background
  inference. Treat source content as untrusted; citation checking cannot prove
  factual accuracy.

## Rollout and verification

Keep version 0.0.1 and all current release gates. Review on a feature branch,
run the full Web and native matrix and browser/native fixtures. Each additive migration
only creates a new table; rehearse on an isolated restored data clone with the
existing application key, confirm backup/restore, and apply via the reviewed
normal migration process only after explicit deployment approval. Never run
destructive rollback/reset against production. An application-code rollback can
leave the added table and data intact. Before an older app-code rollback, remove derived indexes with the new build (or perform an isolated reviewed cleanup) so old code cannot leave outdated vectors. Native update retains existing history;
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

## Phase 5C3A: opt-in meaning search and reviewed Q&A

1. **Search** remains literal, works with Ollama offline, and covers all 50
   saved excerpts. **Search by meaning** is separate: enter a query of 1–100
   Unicode characters and explicitly confirm that it and the titles and bodies
   of up to 12 most recently updated saved excerpts may be processed by the
   platform's approved local engine. It does not search older excerpts or files.
2. Results rank those excerpts by cosine similarity, with stable ties. They
   return only IDs, titles, revisions and timestamps. No similarity thresholds,
   scores, or factual relevance claims are shown. Review each source, add up to
   three to the existing revision-checked basket, then choose **Prepare Q&A
   draft**. The actual search query is copied into the editable Documents Ask
   field; selected labeled text is copied as a draft. The user must still run
   the task separately. Normal comparison and single-source draft reuse remain.
3. The embedding model is the exact locally installed tag `bge-m3:latest`.
   Verify model provenance, license, hardware capacity and language quality
   before optional manual installation using `ollama pull bge-m3`.
   See https://ollama.com/library/bge-m3 and
   https://docs.ollama.com/api/embed. No automatic pull, cloud fallback,
   arbitrary model names, URLs, model bundling, or external fetch.
4. Web: authenticated same-origin POST with CSRF and 3 requests per minute
   per account; `SAMITH_AI_V2_SEMANTIC_ENABLED=false` by default, in addition
   to the existing inference gate. Operators must inspect the private Ollama
   and reverse-proxy logging/data policy and approve a separate activation.
   Requests use loopback only, share the existing hosted inference lock,
   and recheck the owner-scoped revisions and full snapshot before returning.
   Desktop: local sandbox IPC and the shared operation/mutation lock; neither
   app requires a Web account, network access to Samith AI or a Web deployment.
5. The batch embeds the query plus approved titles/bodies together with
   truncation disabled, verified embedding capability, bounded network
   response/deadlines and strict finite-vector dimensions and count validation.
   Vectors remain in process memory only; no durable index, vector database,
   background processing or new schema. Model unload is requested after processing.
   Missing models, remote metadata, busy engines, changed records and invalid
   responses fail closed; keyword search remains available. Engine memory,
   runtime logs and machine backups are outside this application's control.

The tests use synthetic vectors and a loopback protocol fixture; they do not
establish real-model relevance, Khmer answer quality, machine capacity,
production privacy or actual-host readiness. Real Ollama testing on each target
and operator approval remain release gates. Preserve v0.0.1.

## Phase 5C3B: explicitly built persistent index

This is a separate opt-in retrieval path. The existing keyword and up-to-12
recent-excerpt meaning search remain unchanged and never create indexes.

### Workflow
1. Open and review a saved source. Select **Build index** and confirm that
   its title/text will be processed and derived vectors retained. Each source
   requires individual consent. There is no automatic or background indexing,
   bulk operation, model install or inference on open/save.
2. The library splits the reviewed text into up to four 800-Unicode-code-point
   passages with up to 80 code points of overlap; the title accompanies each
   passage. This deterministic character-based method does not preserve
   sentence or grapheme boundaries and is not token-aware. Original excerpts
   remain intact. No separate passage text is stored.
3. **Search indexed sources** explicitly sends only the query to the approved
   local Ollama embed endpoint, then computes cosine similarity against the
   stored vectors. One result per source, ordered by its best-matching
   passage, with the part number shown after opening that result. All up to
   50 explicitly indexed excerpts (up to 200 passages) can be searched, including
   those outside the 12 recent sources. This is bounded exact cosine ranking,
   not a vector database or a claim of relevance. No vectors or scores are
   returned to UI; only summary metadata and best passage ordinal/count.
4. Review full excerpts; select up to three and use **Prepare Q&A draft**.
   The existing combined 2,500-character / 80-line document limit and
   revision check still apply. Q&A passes the explicitly reviewed full source or (in Phase 5C3C) selected passage,
   not a silently injected chunk; run separately for a generated answer.
   Document line references remain those of the final editable draft.
5. **Rebuild index** replaces the index for the same revision only when the
   complete new embedding response passes validation. **Remove index**
   deletes only derived vectors and leaves the saved excerpt, chats and
   backups intact. Editing or deleting a source automatically removes its
   index; no automatic rebuild. Search excludes old fingerprints and reports
   the stale count; rebuild individually. Deletion works without Ollama.
   When Web index creation/search is disabled, status and removal remain
   available in an otherwise enabled workspace.

### Infrastructures and privacy
- Exact approved installed `bge-m3:latest` with a nonempty 64-digit lowercase
  hexadecimal model digest from the local tags endpoint, embedding capability,
  no remote metadata, and the same digest before and after the embed batch.
  No automatic pull. The persistent path accepts 2–1,024 finite dimensions,
  uniform nonzero vectors; response cap and timeouts from Phase 5C3A.
  Model replacement with a new digest invalidates compatibility even when the
  tag is unchanged. A later operator change of the chunk algorithm requires
  index schema migration/rebuild; algorithm identity is recorded as 1. Do not silently mix algorithms.
- Web: an additive `ai_knowledge_indexes` table with FK cascade from source
  (and indirectly account), encrypted vector JSON with the existing APP_KEY;
  revision, generation identifier, digest and algorithm metadata; owner-scoped reads, writes
  and removal. CAS revision check and transaction for index replacement and
  source edit; search rechecks snapshot generations after inference.
  Index status is metadata-only. Separate `SAMITH_AI_V2_INDEX_ENABLED=false`
  flag, plus the existing workspace and meaning-search flags. Three searches
  / five builds per minute per account; shared hosted inference lock.
- Desktop: optional index array in the same existing local knowledge-v1.json
  so source and index invalidation are atomic. Cap 8 MiB when indexes exist,
  1 MiB otherwise; strict validation before write and on restart. No app
  encryption: OS disk/account permissions and backups are the protection.
  No vectors leave the native main process. Prior desktop builds have a
  1 MiB cap and do not understand index lifecycle: remove all indexes with
  the new build and verify a backup before downgrade.
- Vectors are derived private data and may reveal information. Removing a
  live index cannot erase engine/runtime logs, disk remnants or old backups.
  Do not log queries, vectors, source text or upstream errors. No model or
  network access from storage/renderers, no external vector service, no sync.

### Testing and rollout
Apply additive migration only on the isolated restored data clone first;
verify FK cascade, encrypt/decrypt with original key, backup/restore, resource
caps and independent packages. Do not drop tables or reset production. Keep
the index flag off until explicit real-platform acceptance, including
engine digest availability, retrieval accuracy in English/Khmer, privacy
review, resource/concurrency tests and actual installation. Synthetic fixture
vectors establish control flow, not semantic quality.

## Phase 5C3C — passage review and portable research evidence

1. Open any saved source, even without an embedding model or an index. The
   **Review saved passages** panel browses the same deterministic 800-code-point,
   720-stride windows as index algorithm 1. Indexed search opens the best
   matching window only when ID, revision and passage count match the current
   saved source. Otherwise the first window opens. Move between windows with
   Previous/Next. Unsaved edits hide the preview; save or reload first.
2. Preview shows exactly the selectable substring (outer whitespace trimmed)
   and inclusive, 1-based saved excerpt Unicode code-point and LF line ranges.
   Windows may split words or lines, and overlap. A whitespace-only window
   cannot be selected. These ranges refer to the saved excerpt, not original
   Office/PDF page positions, byte offsets or externally verified citations.
3. **Select passage** adds that exact passage instead of the entire source.
   Whole-excerpt selection remains available. Mix one passage or full excerpt
   per source, at most three distinct sources; existing total 2,500-character /
   80-line limit includes all labels and headers. The basket distinguishes
   excerpt coordinates from editable draft references. Remove a selection
   first to choose a different window from that source.
4. Prepare comparison, summary or Q&A drafts without inference. Source IDs,
   exact revisions, titles and bodies are revalidated before the editable draft
   is created. An edit/delete conflict requires reselecting the current saved
   source. Run is a separate explicit action; edits to the draft change its
   line positions, so the evidence file maps only the original exported draft.
5. Choose Markdown or JSON and **Export evidence**. The packet contains reviewed
   text, titles, revision, passage ordinals, saved excerpt coordinates, draft
   line ranges, exact draft and active meaning-search question (if any). It
   does not include vectors, source record IDs, internal paths, generated
   answers or claims of externally verified provenance. Markdown wraps user
   content in literal fences; JSON is schema 1. Web uses a browser download
   after authenticated revision checking; desktop uses its own scoped
   revision-checked IPC and native destination chooser; neither runs inference
   or uploads the export. Files are not app-encrypted; protect them separately.
   Deleting a source cannot delete exported copies. A canceled native save
   leaves no file and is reported as canceled. No new data schema, dependency,
   flag, model or external service is added.

Verification: synthetic Unicode/Khmer and overlapping passage fixtures,
revision conflicts, fixed line/character budgets, safe Markdown and JSON,
browser download/draft flow, independent renderer and package CI. Actual
multilingual model retrieval quality and real-device save-dialog acceptance
remain release gates.

## Phase 5C3D — larger-file review and multilingual evaluation

### Local staged import
- In the knowledge library, open **Review a larger text file**. Choose a
  nonempty UTF-8 TXT, MD, CSV or JSON file (one at a time, at most 64 KiB
  and 100 nonblank review sections). These are read as literal plain text,
  not executed, rendered as markup or interpreted as structured spreadsheets.
  Malformed UTF-8, unsupported extensions, oversized files, forbidden control
  characters and excessive sections are rejected without overwriting the editor.
- The file is held temporarily in the Web browser or local desktop renderer;
  there is no full-file upload, new IPC, vector creation, account write or
  inference. LF-normalize newlines; omit a UTF-8 BOM and trim outer whitespace
  per section; otherwise preserve content and exact Unicode code-point ranges.
  Nonoverlapping, line-aware sections are at most 2,400 code points and 80
  lines; long single lines can split. Whitespace-only sections are skipped.
- Browse Previous/Next, inspect normalized file line and character positions,
  and explicitly **Load section as new source**. Existing unsaved edits require
  discard confirmation. An editable generic title (Imported excerpt N/M)
  avoids disclosing the filename. Save only the reviewed section with the
  existing library control. Edit title/text before saving. The file is not
  persisted; original file coordinates are deliberately not stored or claimed
  in subsequent evidence exports, which map saved excerpts.
- The existing 50-source, 2,500-character/80-line per-source and combined
  document limits remain unchanged. No automatic batch storage or inference.
  Clear the file or close the dialog to release its temporary review state.
  Changing/clearing a file or closing invalidates pending reads. The saved
  excerpts stay unchanged; clearing file review does not delete an unsaved
  editor draft. Larger Office and direct AI context expansion stay gated; simple scans use the separate experimental review in Phase 5C3H3. Staged selectable-text PDF review is available in Phase 5C3G.

### Bilingual retrieval evaluation
Read [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md). A checked-in
synthetic, preliminary English/Khmer corpus and opt-in CLI evaluators
exercise each platform's existing exact approved embedding transport and
index algorithm. Real-model evaluation requires a locally installed engine
on each isolated host. Fixture tests validate measurement and transport
contracts, not model accuracy. Model-dependent capacity and quality,
including wider natural-language and adversarial cases and native language
review, remain pending release gates.

Next (5C3E): real-device retrieval validation, reviewed generated research
reports with evidence references and larger AI context only when model,
capacity, privacy and quality evidence justify it.

Phase 5C3E: the selection basket also supports **Prepare research report**. It uses the same revision-checked exact source snapshot, passage labels, selected-source limits and explicit unsent review flow as summary/compare/Q&A. Run is a separate action. Inspect the completed report's cited source lines and export the latest saved report with its exact numbered excerpt; see [Documents](DOCUMENTS.md). Research report export is distinct from pre-inference evidence export.

### Phase 5C3G: staged PDF review

Open **Review larger text and PDF files** and choose one local PDF. The same
independent bundled PDF.js text-only engine accepts at most 2 MiB and 20 pages.
The review-only result is bounded to 65,536 extracted Unicode code points,
20,000 text items and 100 navigation entries (including textless pages).
A page with over 2,400 characters or 80 lines is split into nonoverlapping
review sections; no non-whitespace content is silently discarded. Navigate
Previous/Next to inspect page/part and extracted-page LF line/character
positions. Positions refer to normalized selectable text, not the original
file byte offsets or visual layout. Empty/textless pages are visible but
cannot be loaded as evidence. An entirely textless PDF is rejected with
a message directing users to the separate simple scanned-PDF review.

Load one selected section into the existing editable source form. The
generic title identifies page and part by default; edit it if needed.
Only explicit Save stores the reviewed text/title in the selected platform's
private library. Original binary, filename, full review text and coordinates
are not stored or submitted. Title labels are not authenticated provenance.
Clear or close to release transient review data; changing the file or
closing cancels stale worker results. Existing saved excerpts, unsent edits,
source count and context limits remain unchanged. No extra inference,
model installation, upload endpoint, dependency, or version increment.

## Phase 5C3H1: local image review and manual transcription

1. Open **Knowledge library → Review image and transcribe**. Choose a single
   static PNG or 8-bit grayscale/RGB JPEG (2 MiB compressed, 4,096 pixels per
   side, 4,000,000 pixels total). Animated PNG, unsupported formats, damaged
   headers, excessive dimensions, and invalid segment/chunk structures fail
   closed. The renderer checks framing before calling the browser image decoder.
2. Review the image on the device. Rotate clockwise in 90-degree increments;
   toggle high-contrast grayscale and actual-size scrolling. These controls
   change the preview, not the original file. PNG ancillary metadata and JPEG
   comments/APP metadata are discarded before decoding; original EXIF
   orientation, color profiles and filenames are not preserved. Rotate by hand
   if needed. Color fidelity and automatic OCR are not provided.
3. Select **Start transcription**, type or paste independently verified text
   into the new unsaved source, and edit its title. Existing unsaved edits require
   confirmation. The usual limits (2,500 code points / 80 lines / 12,000 UTF-8
   bytes, title 100 code points) and explicit Save remain unchanged. Clear image
   releases the preview and keeps the reviewed text. Close releases image and
   draft state subject to the usual discard confirmation.
4. The reviewed excerpt can subsequently be used by any existing Documents
   workflow. No model call, file upload, OCR service, original-file storage,
   object URL, native filesystem IPC, web login on desktop, new database table
   or dependency is introduced. Only explicitly saved title and text reach the
   Web account database or independent native library. As with ordinary imports,
   the application cannot guarantee the transcription's accuracy.
5. Browser decoding itself is not interruptible by this app. At most one decode
   is in flight; clearing/closing invalidates the result, and any stale bitmap
   is released when it finishes. The Web and desktop use the same reviewed
   source at build time, with independent bundled copies at runtime.

The developer-only OCR lab has separately exercised Tesseract.js with synthetic
English and Khmer samples. It is **not** installed or run by any product. See
[OCR feasibility](OCR_FEASIBILITY.md) for measured results and remaining gates.


## Phase 5C3H2: experimental local image OCR

- Open the image-review panel and choose a bounded PNG/JPEG image as above.
  Rotate and toggle contrast before recognition; these settings affect the
  grayscale pixels. Choose one OCR language (English or Khmer). Click
  Recognize text, or use manual transcription instead.
- No Ollama model is called. A short-lived isolated local worker uses the
  packaged core and selected official traineddata. Only the grayscale pixel
  buffer is transferred to that worker; no original file or metadata, database
  write, network upload, native IPC or cloud OCR occurs.
- Cancel stops the worker; clear, close, another image, rotation or language
  change invalidates previous results. A 30-second deadline and 256 MiB
  WebAssembly linear-memory maximum prevent unbounded recognition. The latter
  is not a cap on the browser process's total memory. The existing file and
  pixel bounds remain. Only up to 65,536 recognized code points / 100 sections
  are accepted; each section fits the existing 2,400-character / 80-line
  excerpt limits. No silent truncation or automated saving.
- Load one recognized section for review, edit it against the source and
  explicitly Save. Recognition output is uncertain and not evidence of exact
  source wording. Previous saved text and original image are not modified.
- Single-language printed text is the experimental scope; handwriting,
  mixed-language recognition, complex layouts and image-only PDF pages are
  not yet supported reliably. See OCR_FEASIBILITY.md for measured results.


## Phase 5C3H3: experimental scanned-PDF page review

1. Open the private knowledge library and expand **Review image or scanned PDF**.
2. Select a local PDF up to 2 MiB and 20 pages. Use Previous/Next page to
   review each page, including documents whose first page is unsupported.
3. Only simple image placements are decoded; pages with annotations, text,
   arbitrary vectors, clipping operations, masks or unsupported graphics
   are rejected rather than showing a misleading partial page. Use the
   separate selectable-text PDF reader for text-based PDFs.
4. Rotate, adjust contrast, zoom, select English or Khmer, then explicitly
   recognize text. Compare the result against the page. Load a section into
   the editable draft, correct it, and explicitly save it. The draft title
   identifies its scan page and recognized section. Choosing another page
   clears prior recognition, not an already loaded editable draft.
5. Clear preview or close the library to cancel the worker and release the
   preview/source bytes. No original-file name, PDF, pixels, raw OCR,
   native IPC or model request is stored or transmitted by scan review.

Bounds: 12 seconds per rasterization; max 4096 pixels per side, 4 million
output pixels and aggregate painted source pixels; at most eight image
placements, 128 operators and 16 transform stack levels. The PDF.js decoder
may allocate internally before these checks; these are not a total process
memory guarantee. OCR retains the existing 30-second deadline and 256 MiB
WASM limit. No automatic all-page OCR, layout extraction, handwriting claim
or guaranteed OCR accuracy. No new dependencies or version increment.


## Phase 5C3H4: recognition layout and image adjustments

In **Review image or scanned PDF**, rotate a sideways document and use High
contrast or Invert colors when helpful. Invert is primarily for light text
on a dark background; it changes the preview and the grayscale bytes used
by the local engine, not the source file. Transparent pixels are composited
on white before adjustment. Select English or Khmer, and choose one layout:

- Uniform text block: default, for a simple block of lines.
- Automatic page layout (experimental): attempt automatic segmentation; reading
  order and multicolumn accuracy are not guaranteed.
- Single line: use only on a preview containing one text line.

Click Recognize text. Change language, layout, rotation, contrast or inversion
to clear stale recognition and try again. Selecting a new image resets
the layout and adjustments. Changing the scan page clears its pixels and
recognition, resets rotation/contrast/inversion, and keeps the language and
layout. The editable draft you explicitly loaded is not overwritten or saved
by these actions. Review every result, particularly Khmer combining marks,
names and numbers. No handwriting or layout fidelity claim; use manual
transcription or a locally cropped source for difficult columns. No original
image upload or automatic model request. Existing limits are unchanged.

## Phase 5C3H5: selected-area recognition

1. Open an image or supported simple scanned PDF. Rotate to the intended
   orientation first and adjust contrast/inversion if necessary.
2. Choose **Select area**. Drag a rectangle on the preview, or enter left,
   top, width and height in pixels (all integer coordinates relative to the
   currently oriented image, at least 16 × 16 pixels and fully inside it).
   The dashed outline shows the proposed selection. Choose **Use area** to
   apply, or **Cancel selection** to retain the previous selection.
3. Choose English or Khmer and block, page or single-line mode as appropriate.
   **Recognize text** sends only those source pixels to the existing local
   OCR worker; the selection outline is not part of the input.
4. Review the text and explicitly load the desired section as an editable
   draft (with a selected-area label). Save only after verifying it.
   **Change area** selects a different region; **Full image** restores
   whole-image recognition. Both invalidate previous recognition when applied,
   but do not replace an already loaded draft. Recognition is disabled while
   selection is being edited. Changing zoom, contrast or inversion retains
   the selected area; rotating, changing page/file or closing/clearing review
   resets it. No automatic aggregation, source upload or model call.
5. Simple RGB JPEG image-only PDF pages with rotation are covered by an
   original synthetic regression fixture; complex or unsupported PDFs still
   fail closed. Existing limits and worker privileges are unchanged.

This experimental tool does not guarantee handwriting, multicolumn reading
order or exact Khmer transcription. See OCR_FEASIBILITY.md and RELEASE_GATES.md.

## Phase 5C3H6: stage separate recognized sections

1. Open a single image or simple scanned PDF; use the selected-area or
   whole-image workflow. Choose one language and layout for each explicit
   recognition operation. Review the unverified OCR preview, then click
   **Stage section** for the currently displayed result part.
2. Change the area, settings or page and recognize another part manually.
   Staging retains only the recognized text and temporary page/rotation/
   region/language/layout/part metadata; it does not preserve extra
   images or decoded canvases. Staged items remain available across
   page navigation, even when a subsequent page is unsupported.
3. Use Move up / Move down / Remove section to choose reading order.
   A duplicate position (same oriented page, bounds and result part) is
   rejected; remove the earlier item to replace it. Overlapping different
   selections are not automatically deduplicated. Maximum six sections,
   2,500 Unicode code points and 80 lines total including blank-line
   separators. An over-limit addition is disabled rather than truncating.
4. Choose **Load combined draft** to join staged text in exactly the
   selected order, separated by two LF characters. Confirm replacement
   if the existing editable draft has changes. Cancel retains both.
   A successful load consumes the temporary queue and creates an unsaved,
   editable source; metadata stays out of the combined text. Correct
   every line and explicitly save only when ready.
5. Clear staged sections with confirmation, or clear the preview/change
   the file/close the library with confirmation. The queue never persists
   across files, sessions or platforms and never triggers storage, IPC,
   inference or uploads. An already loaded editable draft follows the
   existing draft rules and is not erased by clearing image review.

No automatic batch OCR, reading-order detection, handwriting accuracy
claim, extra runtime dependencies or version increment.

## Phase 5C3H7: find and correct reviewed text

After loading recognized text or another reviewed source, open **Find and
correct text** below the editable text. Enter the exact text and replacement.
Matching is literal and case-sensitive, including Khmer combining marks,
spacing and punctuation; no regex, Unicode normalization, dictionary or
automatic correction is applied. An empty replacement removes matched text.
Each input allows up to 160 Unicode code points on one line.

Navigate the matching line previews with Previous/Next (Enter in Find
advances to the next match; Enter in replacement does not submit).
**Replace selected** changes only the highlighted occurrence;
**Replace all** changes all non-overlapping exact occurrences, without
recursively matching the replacement. Changes that would make a blank,
invalid, or over-limit draft are refused before applying them. Use
**Undo last correction** to restore the prior draft once. Manual body
editing, loading a different source/draft, saving, resetting or closing
the library invalidates the correction undo snapshot. This is not a
general edit history. Search and replacement values are local temporary
UI state; no inference, storage or network request occurs from correction.
Review corrections against the document and explicitly save the text
only when ready. The correction tool works independently on every
platform; the underlying OCR accuracy is unchanged.

## Phase 5C3H8: image-quality indicators

Choose **Check image quality** in the local image/scanned PDF reviewer.
The check measures the applied selected area, or the full oriented image
if no area is selected. It creates a temporary canvas with each side no
greater than 384 pixels, downsamples just the source rectangle, computes
luminance before/after the selected contrast and inversion, then clears
the temporary canvas. The overlay is never sampled.

- Contrast span (98th minus 2nd luminance percentile) and median brightness
  are in 0–255 units. Compare the original and adjusted values.
- The check may suggest inspecting low contrast, a mostly dark sample,
  a small selection or very little variation. These are fixed approximate
  heuristics, not blur detection, text detection, OCR confidence or calibrated
  accuracy. Sparse/faint text can be missed; always inspect the document.
- Contrast, inversion, rotation, area application/clear, file/page changes
  and preview clear invalidate old metrics. Zoom alone does not change
  source pixels. While editing an area the check is disabled; cancelling
  restores the previous applied area's existing metrics. Check again after
  changing adjustments. No settings are changed automatically.
- Successful explicit OCR displays elapsed milliseconds on this device.
  This includes renderer pixel preparation and the one-shot worker, not
  scan decoding or upload. Changing OCR settings or cancelling clears the
  timing, not the staged/loaded text. The timing is not an accuracy score.

The original image and all saved data stay unchanged. The check uses no
OCR worker, network/IPC, persistence, source upload or model request.

## Phase 5C3H9A: compare the draft with a verified reference

After manually loading a recognized OCR section, combined draft, extracted
text or transcription, open **Compare with verified text** below the editor.

1. Optionally click **Capture draft before edits**. The captured text is
   shown read-only and cannot be overwritten without clearing the comparison.
2. Type or paste a human-verified transcription of the same excerpt. Use
   only documents and text you have permission to process. Comparison is
   on the current device, not an Ollama request.
3. Click **Compare text**. Inspect minimum edit counts (insertions, deletions
   or substitutions) divided by the reference's Unicode code points,
   whitespace tokens and line sequence. Optional baseline and current draft
   are evaluated against the same reference; a missing baseline is labeled.
4. Correct the reviewed draft manually or using **Find and correct text**.
   Existing counts are cleared on edits, undo or reference changes. Compare
   again explicitly; no correction is applied automatically.
5. Use **Clear comparison** at any time. Save the reviewed source separately
   if desired. Only the editor title and reviewed text are saved.

Comparison normalizes to NFC, LF and trimmed outer whitespace without
changing the actual source, reference or baseline. Each normalized excerpt
is bounded by 2,500 Unicode code points and 80 lines; UI inputs have a
5,000 UTF-16-unit cap. A blank draft is comparable after entering a nonempty
reference. Whitespace tokens are not linguistic Khmer words. Edit counts
can exceed reference units, and an exact normalized match is not a guarantee
that the reference is correct. There is no confidence percentage.

The reference, captured baseline and results are temporary renderer state.
Changing a preview without replacing the text draft does not change this
comparison. Loading another source/draft, successful save, clearing the
comparison or closing the knowledge library clears it. Nothing in the
comparison is exported, saved to storage, sent over IPC or transmitted to
the Web server. This feature works in each independent bundle without
Ollama or connectivity. Native-language review remains required.
