# AI Documents — Phase 5A–5B2B1 (v0.0.1)

## Scope

Bounded text-oriented document analysis in the independent Web, macOS and Windows applications. This is a real structured tool using the existing selected Ollama model, not a rendered document viewer or a prompt starter. It is an implementation preview, not proof of model quality, OCR, complete Office/PDF compatibility or production availability.

| Function | Web | macOS / Windows |
| --- | --- | --- |
| Select up to three UTF-8 TXT/MD/Markdown/CSV/JSON or DOCX/XLSX/PPTX/PDF files, or paste text | Browser File API (no upload on selection) | Bundled local renderer File API |
| Review, edit and run excerpt | Existing authenticated hosted inference, gated off by default | Independently configured local-only Ollama |
| Summarize, key findings, decisions/action items, compare, ask | Fixed server-validated analysis modes | Fixed native-main validated modes |
| Answer language | English or Khmer | English or Khmer |
| Reference check | PHP checks final answer against numbered input | Independent Node check against numbered input |
| History / copy / export / delete | Existing per-user encrypted completed conversation | Existing local JSON completed conversation; OS file permissions, not app-level encryption |

Limits: 2 MiB total for selected files (maximum three), including at most 12,000 bytes of plain-text files, 2,500 Unicode characters, at most 80 lines after normalization, no empty/binary-control content, no unsupported extensions. CRLF/CR become LF and outer whitespace is trimmed. The numbered source in each completed transcript is the authoritative excerpt, not guaranteed original file page or line numbering. Model requests and replies still fit the existing 4,000-character saved-message limit. Completed document responses may be shortened to 3,600 characters to reserve space for a deterministic reference status.

## Interface and instructions

1. Open the AI workspace and choose AI Documents in the tool selector.
2. Choose an analysis action and English or Khmer output. Compare sources asks the model to identify agreement, differences and missing information; Ask a question requires a nonempty single-line question of at most 300 characters.
3. Select one to three approved files or paste a short excerpt. Multiple files are combined in selection order with generic Source 1, Source 2, Source 3 headings; the headings count toward the shared text and line limits. CSV/JSON are read as raw text, not parsed, executed, validated as datasets or used to run queries. DOCX/XLSX/PPTX and text-based PDF are extracted locally as text, not rendered as complete documents. Check the excerpt counter and use Clear sources to discard the unsent sources and question. No source information enters chat history until a completed turn. An invalid selection clears the old excerpt and does not load any partial result, preventing accidental submission of stale source text. Review it. An unsupported/invalid file is not silently converted or partially accepted. No file content or inference request is sent on selection. PDF.js may load its fixed same-origin static library and worker assets.
4. Run only when you have an available selected model and permission to process the source. Web sends the excerpt to the private hosted engine, not an offline client. Desktop sends only to the local Ollama daemon; no web login, API or shared service. Stop retains draft, complete answers save through the existing history and export controls.
5. Compare model claims against the saved numbered source. [L1] refers to line 1 of that excerpt. The application checks whether bracketed L-references identify real nonblank lines and warns about invalid/missing citations; it does not validate each factual claim, citation completeness, or source truthfulness. A model can ignore instructions or fabricate information. Do not rely on the response for high-stakes conclusions without human review.

No permanent copy of the original binary file, actual filename or filesystem path is uploaded or saved by this feature. Generic source headings and numbered worksheet/slide/PDF-page parts can appear in the excerpt. The extracted text, explicit question (when applicable) and answer ARE saved in the applicable chat store when the turn completes; web retention/backups follow existing policy. Use no sensitive examples in staging and remember private files may contain instructions intended to manipulate an AI. The app treats source as text and does not execute code, invoke tools, follow links or fetch external resources. Explicit Assistant follow-ups may use recent saved context. Leaving AI Documents clears the unsent excerpt and question rather than carrying it into a different tool.

## QA / release gates

- Compiler contract: reject unexpected action/language/question fields, require a bounded single-line question only for Ask, oversized input, invalid control characters, more than 80 lines; bound compiled and final response; verify source numbering and valid/out-of-range/blank/malformed/missing reference marks.
- Web: auth, owner checks, existing inference flag, no request before Run, encrypted saved history, private routes and cancellation; fixture HTTP/Chromium desktop/mobile with both modes, en/km, correct disabled file states. No backend upload or new migration.
- Office: test stored/deflated/descriptor ZIPs, name and header validation, missing/oversized/corrupted entries, CRC mismatch, XML DTD/entity rejection, content-type mismatch, exact mixed Word/Excel/PowerPoint excerpt, formula omission, no request on selection, clear/reimport and no original filename in the submitted text. Maintain byte-identical parser copies in the web and native packages; independently bundled, never loaded from another app.
- Native: independent Node tests, Electron smoke with no website/model and loopback fixture smoke including valid/invalid chosen files, multi-source comparison and Q&A, and reference status; macOS arm64/x64 and Windows x64 native packages. Exact audited PDF.js lock and license; no mandatory paid API, no release version bump.
- Fixtures prove workflow and boundaries, not genuine AI output quality. Real approved local model, representative English/Khmer samples, physical-device/network-blocked testing, security and accessibility review, production staging/backup/restore and user approval remain mandatory.

## Phase 5B2A: bounded Office extraction

The file picker accepts only ordinary transitional OOXML .docx, .xlsx and .pptx text parts. It does not use an installed Office application, a cloud conversion API, a new web endpoint or a filesystem temp file. The extractor runs in the existing browser or sandboxed native renderer, with the browser XML parser and streaming raw deflate. Browsers without these APIs fail closed. Raw files are never sent to Ollama.

| Format | Extracted | Not extracted or evaluated |
| --- | --- | --- |
| DOCX | Main-body Word paragraphs and table paragraph text; tab and break separators normalized | Formatting, layouts, pages, images, embedded objects, header/footer/footnotes and comments |
| XLSX | Standard numbered worksheet parts, cell addresses, inline/shared strings and raw stored values | Formulas (shown as [formula omitted], including cached formula results), calculations, charts, dates/number formatting, workbook display names and sheet order |
| PPTX | DrawingML paragraph text in standard numbered slide parts | Layout, speaker notes, imagery, animation, embedded objects, display order |

Numbered worksheet/slide labels refer to archive part numbers, not authoritative page or slide order. Standard numbered parts may include hidden sheets/slides; the preview is editable, so remove private or irrelevant content before Run. Source labels and line numbers identify the edited excerpt, not the original file. Large, encrypted, legacy binary Office formats, ZIP64, macro-enabled formats, scanned/image-only documents and password-protected PDFs remain unsupported. Empty or unsupported-only content fails instead of fabricating output.

Security design: accept at most 2 MiB compressed selection, a maximum 512 ZIP entries per archive, 8 MiB aggregate declared expanded bytes per archive, 512 KiB per read XML member, verified decompressed length and CRC32, at most 20,000 XML elements/depth 64 per part. Validate ZIP central/local consistency, reject traversal and overlapping entries, unknown compression, encryption and ambiguous names, and bound output to 2,500 Unicode characters/80 lines including labels. No DTD/entity definitions or non-declaration processing instructions, no relationships followed, no network calls, no executing formulas or macros, no dynamic HTML insertion. Ignored ZIP members are not decompressed. No partial acceptance or silent truncation; oversize extracted text is rejected; make a smaller source copy or paste an excerpt. This is a constrained feature, not general-purpose archive/XML security certification. Review a representative Office corpus, independently security-test malicious archives, and manually verify the Khmer experience before production rollout.

## Phase 5B2B1: bounded PDF text extraction

The web and desktop distributions independently bundle the exact pinned Mozilla PDF.js npm dependency, version 6.5.438 (Apache-2.0). The library and dedicated worker are copied unmodified at build time from each platform's own lockfile, accompanied by its license and a SHA-256 manifest. The web deployment package includes the static assets; macOS and Windows packages include independent local copies. No CDN or runtime package download, PDF conversion service, server upload or dependence on samithai.com for native extraction. For a development checkout, run `npm ci --ignore-scripts` and `npm run prepare:pdf` before serving Laravel; the normal build also prepares the assets. Desktop npm start, smoke and packaging commands prepare their own copies. Never substitute an arbitrary remote PDF.js URL. Reaudit both locks for updates before release.

- Accept PDF files with a PDF header in the existing total 2 MiB selection, up to 20 pages per PDF. All text and labels together remain capped at 2,500 Unicode characters and 80 lines. No silent truncation. If a larger document is rejected, select a smaller excerpt or separate PDF copy.
- Use only PDF.js streamed text extraction, preserving PDF page-number markers and normalized line breaks; page text order may differ from visual reading order, especially multi-column layouts, complex scripts and PDFs lacking proper text mappings.
- Reject protected or encrypted PDFs, malformed files, pure XFA documents, over-limit results and image-only/empty PDFs; explicitly show OCR is unavailable when no selectable text exists. Blank pages in an otherwise readable PDF are labeled as having no extractable text, not summarized as if read. Mixed files are accepted atomically.
- A dedicated same-origin worker is required; no fake-worker fallback. Disable XFA, worker-side fetching, system fonts, WASM, range/stream fetches and worker rendering. No annotations/actions, page rendering, OCR, link navigation, remote assets or embedded-file extraction. Abort and terminate worker on timeout (12 seconds per PDF), stale selection or completion. Bound text items to 20,000. These measures reduce risk but do not constitute an OS-level memory sandbox or comprehensive security certification. Validate a malicious PDF corpus and representative multilingual samples before production release.
- Review the editable excerpt before explicitly running analysis. The original file and filename are not submitted; the text and page labels are saved by the same independent conversation flow. PDF page numbers identify extracted PDF pages; [L#] remains the real numbered excerpt reference, not proof of factual grounding.

QA: exact source parity and package integrity; unit collector and bounds tests; synthetic readable, blank, protected/encrypted, over-limit and damaged PDFs; dedicated worker browser acceptance including compact mobile review, mixed text/PDF, and no external/turn request before submission; native fixture extraction and submission on each target. Real-world Office/PDF compatibility, Khmer PDF text quality, RTL/multi-column fidelity and physical-device acceptance remain pending.

## Next Phase 5B2B2 / 5C

Phase 5B3A implements literal conversation search, draft reuse and portable conversation exports (see WORKSPACE_HISTORY.md). It does not index original files or claim retrieval-augmented generation. OCR dependencies were evaluated separately; no OCR code or language model dependency is included in this change.

Evaluate offline OCR engines and Khmer language resources, license/security review, bounded page-image decoding, measured CPU/memory/time, explicit consent and cleanup. Then design chunking and retrieval/indexing for larger sources, private per-user or per-device storage, deletion/retention and factual citation evaluation. Do not claim image-only PDF or arbitrary larger document support until implemented and verified. No automatic cloud upload or cross-app dependency; keep v0.0.1.

Save reviewed text for reuse in the [Private knowledge library](KNOWLEDGE_LIBRARY.md). Loading a saved source is an unsent, explicitly selected draft, not an automatic inference or semantic retrieval request.

Phase 5C2: select up to three private-library excerpts, with labeled source headings and shared limits, then explicitly run Compare or another supported action. See [selection workflow and privacy](KNOWLEDGE_LIBRARY.md#phase-5c2-reviewed-multi-source-comparison).

## Phase 5C3E — research reports

Select **Research report** in AI Documents, paste or import reviewed text, choose English or Khmer, and explicitly press Run. The prompt asks for an executive summary, findings, disagreements or gaps, and limitations, using only the existing numbered excerpt and individual references such as [L1]. The same 2,500-character / 80-line input, 4,000-character compiled turn, 3,600-character reply body limits, consent, history and cancellation rules apply. This is a requested report structure, not a guarantee that a model follows it.

A completed saved report-format turn exposes **Inspect cited source lines** under the reply. Only references with existing nonblank line numbers appear as source text; malformed or out-of-range tokens appear separately with a warning. The checks do not establish factual correctness, relevance, completeness, model identity or provenance. No extra inference, file access or retrieval occurs during inspection.

Use the conversation's export format selector **Latest report (.md)** or **Latest report (.json)**, then Export. The file contains the conversation title, exact saved report text (including reference warnings, if present), exact numbered excerpt snapshot and a deterministic unique reference check. JSON schema 1 also includes answer language. Markdown fences arbitrary content; it does not render user/model HTML or execute code. These formats select the most recent recognized completed report-format pair, not other conversation messages or the original uploaded file. Recognition of the exact persisted prompt format is not authenticated provenance; a copied prompt can look like a report turn. The format selector falls back to text when no saved report is available. Files are private, unencrypted, and should be protected separately.

Web uses owner-scoped saved history and browser-generated download. Desktop reads its own local saved history and exports through its native save dialog. No new schema, API, dependency, cloud service or increased model context. Real English/Khmer report quality and factual evidence matching still require separately approved model evaluation.

Phase 5C3F: review coverage and exact uncited nonblank source lines in saved reports; export the same coverage in Markdown/JSON. This is a mechanical measure, never a fact score. For developer-only synthetic report benchmark instructions and manual bilingual factual-citation assessment, see [Report evaluation](REPORT_EVALUATION.md).

### Phase 5C3G — staged selectable-text PDF review

For a PDF whose complete text exceeds the direct Documents budget, use the
knowledge library's **Review larger text and PDF files** workflow. It reads
up to 2 MiB / 20 pages with a separate review-only cap of 65,536 extracted
Unicode code points, 20,000 items, 100 review entries and the same 12-second
dedicated local worker deadline. Only a selected, nonempty bounded section
is loaded and explicitly saved as an editable excerpt. Textless pages remain
visible but cannot be saved as evidence. Entirely textless, protected or
malformed PDFs fail closed, as do over-limit documents. No OCR, rendering,
silent truncation, external resources, automatic save or model request.
The direct Documents import, 2,500-character / 80-line prompt and Ollama
context settings are unchanged. See [Knowledge library](KNOWLEDGE_LIBRARY.md)
and [OCR feasibility](OCR_FEASIBILITY.md).
