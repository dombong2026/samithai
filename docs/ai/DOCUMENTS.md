# AI Documents — Phase 5A–5B2A (v0.0.1)

## Scope

Bounded text-oriented document analysis in the independent Web, macOS and Windows applications. This is a real structured tool using the existing selected Ollama model, not a PDF reader or a prompt starter. It is an implementation preview, not proof of model quality, OCR, complete Office compatibility or production availability.

| Function | Web | macOS / Windows |
| --- | --- | --- |
| Select up to three UTF-8 TXT/MD/Markdown/CSV/JSON or DOCX/XLSX/PPTX files, or paste text | Browser File API (no upload on selection) | Bundled local renderer File API |
| Review, edit and run excerpt | Existing authenticated hosted inference, gated off by default | Independently configured local-only Ollama |
| Summarize, key findings, decisions/action items, compare, ask | Fixed server-validated analysis modes | Fixed native-main validated modes |
| Answer language | English or Khmer | English or Khmer |
| Reference check | PHP checks final answer against numbered input | Independent Node check against numbered input |
| History / copy / export / delete | Existing per-user encrypted completed conversation | Existing local JSON completed conversation; OS file permissions, not app-level encryption |

Limits: 2 MiB total for selected files (maximum three), including at most 12,000 bytes of plain-text files, 2,500 Unicode characters, at most 80 lines after normalization, no empty/binary-control content, no unsupported extensions. CRLF/CR become LF and outer whitespace is trimmed. The numbered source in each completed transcript is the authoritative excerpt, not guaranteed original file page or line numbering. Model requests and replies still fit the existing 4,000-character saved-message limit. Completed document responses may be shortened to 3,600 characters to reserve space for a deterministic reference status.

## Interface and instructions

1. Open the AI workspace and choose AI Documents in the tool selector.
2. Choose an analysis action and English or Khmer output. Compare sources asks the model to identify agreement, differences and missing information; Ask a question requires a nonempty single-line question of at most 300 characters.
3. Select one to three approved files or paste a short excerpt. Multiple files are combined in selection order with generic Source 1, Source 2, Source 3 headings; the headings count toward the shared text and line limits. CSV/JSON are read as raw text, not parsed, executed, validated as datasets or used to run queries. DOCX/XLSX/PPTX are extracted locally as text, not rendered as Office documents. Check the excerpt counter and use Clear sources to discard the unsent sources and question. No source information enters chat history until a completed turn. An invalid selection clears the old excerpt and does not load any partial result, preventing accidental submission of stale source text. Review it. An unsupported/invalid file is not silently converted or partially accepted. No network is called by file selection.
4. Run only when you have an available selected model and permission to process the source. Web sends the excerpt to the private hosted engine, not an offline client. Desktop sends only to the local Ollama daemon; no web login, API or shared service. Stop retains draft, complete answers save through the existing history and export controls.
5. Compare model claims against the saved numbered source. [L1] refers to line 1 of that excerpt. The application checks whether bracketed L-references identify real nonblank lines and warns about invalid/missing citations; it does not validate each factual claim, citation completeness, or source truthfulness. A model can ignore instructions or fabricate information. Do not rely on the response for high-stakes conclusions without human review.

No permanent copy of the original binary file, actual filename or filesystem path is uploaded or saved by this feature. Generic source headings and numbered worksheet/slide parts can appear in the excerpt. The extracted text, explicit question (when applicable) and answer ARE saved in the applicable chat store when the turn completes; web retention/backups follow existing policy. Use no sensitive examples in staging and remember private files may contain instructions intended to manipulate an AI. The app treats source as text and does not execute code, invoke tools, follow links or fetch external resources. Explicit Assistant follow-ups may use recent saved context. Leaving AI Documents clears the unsent excerpt and question rather than carrying it into a different tool.

## QA / release gates

- Compiler contract: reject unexpected action/language/question fields, require a bounded single-line question only for Ask, oversized input, invalid control characters, more than 80 lines; bound compiled and final response; verify source numbering and valid/out-of-range/blank/malformed/missing reference marks.
- Web: auth, owner checks, existing inference flag, no request before Run, encrypted saved history, private routes and cancellation; fixture HTTP/Chromium desktop/mobile with both modes, en/km, correct disabled file states. No backend upload or new migration.
- Office: test stored/deflated/descriptor ZIPs, name and header validation, missing/oversized/corrupted entries, CRC mismatch, XML DTD/entity rejection, content-type mismatch, exact mixed Word/Excel/PowerPoint excerpt, formula omission, no request on selection, clear/reimport and no original filename in the submitted text. Maintain byte-identical parser copies in the web and native packages; independently bundled, never loaded from another app.
- Native: independent Node tests, Electron smoke with no website/model and loopback fixture smoke including valid/invalid chosen files, multi-source comparison and Q&A, and reference status; macOS arm64/x64 and Windows x64 native packages. No new dependency, no mandatory paid API, no release version bump.
- Fixtures prove workflow and boundaries, not genuine AI output quality. Real approved local model, representative English/Khmer samples, physical-device/network-blocked testing, security and accessibility review, production staging/backup/restore and user approval remain mandatory.

## Phase 5B2A: bounded Office extraction

The file picker accepts only ordinary transitional OOXML .docx, .xlsx and .pptx text parts. It does not use an installed Office application, a cloud conversion API, a new web endpoint or a filesystem temp file. The extractor runs in the existing browser or sandboxed native renderer, with the browser XML parser and streaming raw deflate. Browsers without these APIs fail closed. Raw files are never sent to Ollama.

| Format | Extracted | Not extracted or evaluated |
| --- | --- | --- |
| DOCX | Main-body Word paragraphs and table paragraph text; tab and break separators normalized | Formatting, layouts, pages, images, embedded objects, header/footer/footnotes and comments |
| XLSX | Standard numbered worksheet parts, cell addresses, inline/shared strings and raw stored values | Formulas (shown as [formula omitted], including cached formula results), calculations, charts, dates/number formatting, workbook display names and sheet order |
| PPTX | DrawingML paragraph text in standard numbered slide parts | Layout, speaker notes, imagery, animation, embedded objects, display order |

Numbered worksheet/slide labels refer to archive part numbers, not authoritative page or slide order. Standard numbered parts may include hidden sheets/slides; the preview is editable, so remove private or irrelevant content before Run. Source labels and line numbers identify the edited excerpt, not the original file. Large, encrypted, legacy binary Office formats, ZIP64, macro-enabled formats, scanned documents and PDFs remain unsupported. Empty or unsupported-only content fails instead of fabricating output.

Security design: accept at most 2 MiB compressed selection, a maximum 512 ZIP entries per archive, 8 MiB aggregate declared expanded bytes per archive, 512 KiB per read XML member, verified decompressed length and CRC32, at most 20,000 XML elements/depth 64 per part. Validate ZIP central/local consistency, reject traversal and overlapping entries, unknown compression, encryption and ambiguous names, and bound output to 2,500 Unicode characters/80 lines including labels. No DTD/entity definitions or non-declaration processing instructions, no relationships followed, no network calls, no executing formulas or macros, no dynamic HTML insertion. Ignored ZIP members are not decompressed. No partial acceptance or silent truncation; oversize extracted text is rejected; make a smaller source copy or paste an excerpt. This is a constrained feature, not general-purpose archive/XML security certification. Review a representative Office corpus, independently security-test malicious archives, and manually verify the Khmer experience before production rollout.

## Next Phase 5B2B / 5C

Separately review PDF parsing and OCR dependency licenses/security; implement sandboxed bounded text extraction with reliable page labels, time/resource limits, consent and cleanup. Then design chunking and retrieval/indexing for larger sources, private per-user or per-device storage, deletion/retention and factual citation evaluation. Do not accept PDFs, scanned documents or arbitrary larger documents until implemented and verified. No automatic cloud upload or cross-app dependency; keep v0.0.1.
