# AI Documents — Phase 5A (v0.0.1)

## Scope

Bounded text-oriented document analysis in the independent Web, macOS and Windows applications. This is a real structured tool using the existing selected Ollama model, not a fake PDF reader or a prompt starter. It is an implementation preview, not proof of model quality, OCR, document parsing or production availability.

| Function | Web | macOS / Windows |
| --- | --- | --- |
| Select UTF-8 TXT/MD/Markdown or paste text | Browser File API (no upload on selection) | Bundled local renderer File API |
| Review, edit and run excerpt | Existing authenticated hosted inference, gated off by default | Independently configured local-only Ollama |
| Summarize, key findings, decisions/action items | Fixed server-validated analysis modes | Fixed native-main validated modes |
| Answer language | English or Khmer | English or Khmer |
| Reference check | PHP checks final answer against numbered input | Independent Node check against numbered input |
| History / copy / export / delete | Existing per-user encrypted completed conversation | Existing local JSON completed conversation; OS file permissions, not app-level encryption |

Limits: 12,000 bytes for selected files, 2,500 Unicode characters, at most 80 lines after normalization, no empty/binary-control content, no unsupported extensions. CRLF/CR become LF and outer whitespace is trimmed. The numbered source in each completed transcript is the authoritative excerpt, not guaranteed original file page or line numbering. Model requests and replies still fit the existing 4,000-character saved-message limit. Completed document responses may be shortened to 3,600 characters to reserve space for a deterministic reference status.

## Interface and instructions

1. Open the AI workspace and choose AI Documents in the tool selector.
2. Choose an analysis action and English or Khmer output.
3. Select an approved text/Markdown file or paste a short excerpt. Review it. An unsupported/invalid file is not silently converted or partially accepted. No network is called by file selection.
4. Run only when you have an available selected model and permission to process the source. Web sends the excerpt to the private hosted engine, not an offline client. Desktop sends only to the local Ollama daemon; no web login, API or shared service. Stop retains draft, complete answers save through the existing history and export controls.
5. Compare model claims against the saved numbered source. [L1] refers to line 1 of that excerpt. The application checks whether bracketed L-references identify real nonblank lines and warns about invalid/missing citations; it does not validate each factual claim, citation completeness, or source truthfulness. A model can ignore instructions or fabricate information. Do not rely on the response for high-stakes conclusions without human review.

No permanent copy of the original binary file, filename or filesystem path is uploaded or saved by this feature. The extracted text and answer ARE saved in the applicable chat store when the turn completes; web retention/backups follow existing policy. Use no sensitive examples in staging and remember private files may contain instructions intended to manipulate an AI. The app treats source as text and does not execute code, invoke tools, follow links or fetch external resources. Explicit Assistant follow-ups may use recent saved context. Leaving AI Documents clears the unsent excerpt rather than carrying it into a different tool.

## QA / release gates

- Compiler contract: reject unexpected action/language fields, oversized input, invalid control characters, more than 80 lines; bound compiled and final response; verify source numbering and valid/out-of-range/blank/malformed/missing reference marks.
- Web: auth, owner checks, existing inference flag, no request before Run, encrypted saved history, private routes and cancellation; fixture HTTP/Chromium desktop/mobile with both modes, en/km, correct disabled file states. No backend upload or new migration.
- Native: independent Node tests, Electron smoke with no website/model and loopback fixture smoke including valid/invalid chosen files and reference status; macOS arm64/x64 and Windows x64 native packages. No new dependency, no mandatory paid API, no release version bump.
- Fixtures prove workflow and boundaries, not genuine AI output quality. Real approved local model, representative English/Khmer samples, physical-device/network-blocked testing, security and accessibility review, production staging/backup/restore and user approval remain mandatory.

## Next Phase 5B

Review PDF and Office parsing dependency licenses/security, implement bounded sandboxed text extraction with page numbers, scanned-document OCR on reviewed independent engines, file size/page/time limits, explicit consent and temporary storage cleanup, tenant isolation, retrieval/indexing, deletion and factual citation quality tests. Do not accept PDFs or large files until implemented and verified. No automatic cloud upload or cross-app dependency. Follow the independent build rules and keep v0.0.1.

