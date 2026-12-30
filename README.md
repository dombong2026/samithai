# Samith AI · v0.0.1

<img src="public/logo.svg" width="64" height="64" alt="Samith AI Web logo">

An independent, original AI workspace powered by Ollama.

- **Web** — https://samithai.com, a responsive English/Khmer-first interface with secure accounts, streamed chat, private conversation history, AI Writer, AI Developer and AI Translator and bounded multi-source TXT/Markdown/CSV/JSON and DOCX/XLSX/PPTX/PDF text extraction and analysis, comparison and Q&A. Private conversation search, reusable message drafts, and text/Markdown/JSON export are available in the workspace. Hosted Ollama runs separately on a private server; no paid AI API is required.
- **macOS and Windows** — independent native applications with a bundled interface, local history and local Ollama. No website login or runtime dependency.

The website can function with AI generation disabled. It does not fabricate replies or show unapproved models. Real hosted model configuration, capacity testing and native signed installations remain separate milestones.

## Development and deployment

The web application lives at the repository root and uses PHP 8.3+, Laravel, MySQL/SQLite, Blade and static local assets. Desktop source lives under `apps/desktop` with separate native targets. See [installation](INSTALLATION.md), [release gates](RELEASE_GATES.md) and [developer instructions](AGENTS.md), [development handoff](docs/ai/DEVELOPMENT.md) and [document analysis](docs/ai/DOCUMENTS.md) and [history, drafts and exports](docs/ai/WORKSPACE_HISTORY.md).

The owner retains all existing production data. Source cleanup does not authorize deleting or overwriting any database or private file. Website-only release requires exact tested source, secure data-preserving staged deployment and verification; no other websites or shared services may be changed.

Owner: Ton Samith · https://tonsamith.com

Private knowledge library with reviewed multi-source comparison, opt-in meaning search and explicitly built persistent indexes, passage previews and downloadable reviewed evidence and staged larger-text review (Phases 5C1–5C3D): see [scope, privacy and usage](docs/ai/KNOWLEDGE_LIBRARY.md).

Research reports (Phase 5C3E): generate an evidence-referenced report from reviewed excerpts, inspect cited lines and export the latest saved report with its source snapshot in Markdown/JSON. The line check is not fact verification. See [Documents](docs/ai/DOCUMENTS.md).

Report evidence review and bilingual synthetic evaluation (Phase 5C3F): inspect exact cited and uncited lines and export the count; use the source-only [developer evaluation and human review guide](docs/ai/REPORT_EVALUATION.md) to measure isolated real engines without changing application limits.

Phase 5C3G: staged selectable-text PDF review accepts larger extracted text
in bounded page sections within the private library. For simple scans use the separate local scan review; see [scope and usage](docs/ai/KNOWLEDGE_LIBRARY.md).

Phase 5C3H1: local static PNG/JPEG preview, rotation, contrast and actual-size
review with manual transcription into the private library. Automatic OCR was not yet available in this phase. See [Knowledge library](docs/ai/KNOWLEDGE_LIBRARY.md) and
[OCR evaluation](docs/ai/OCR_FEASIBILITY.md).

Phase 5C3H2: experimental, explicit local image OCR for English or Khmer.
Independently bundled official language data and bounded worker; recognized
text is staged for correction before saving. No OCR service or cloud fallback.
Phase 5C3H3: experimental local page-by-page OCR for simple image-only PDFs,
with page navigation, manual review and the same English/Khmer recognizer.
No arbitrary PDF viewer or automatic batch OCR. Production acceptance remains gated.


Phase 5C3H4: explicit uniform-block, experimental automatic-page and single-line
recognition modes; invert colors for negative documents alongside rotation and
contrast. Added a developer-only benchmark of the actual bundled local OCR
engine, with synthetic English/Khmer JPEG, rotated, low-contrast and multicolumn
cases. See [OCR evaluation](docs/ai/OCR_FEASIBILITY.md) for measured limitations.

Phase 5C3H5: select a bounded area in the current image or simple scanned
PDF using a drag rectangle or accessible pixel coordinates. Recognize just
the selected region, with explicit review and save. The existing scan
decoder is also exercised with an original rotated RGB JPEG PDF fixture.

Phase 5C3H6: temporarily stage separately recognized sections from one
image or supported scanned PDF, arrange reading order, remove unwanted
sections, and explicitly load one editable combined draft. The existing
source limits still apply; no automatic batch recognition or file storage.

Phase 5C3H7: local exact-match correction of reviewed drafts with match
preview, line navigation, selected/all replacement and one-step undo.
A source-only consented text-evaluation command compares manually supplied
reference, recognition and corrected excerpts using aggregate error metrics.
No automatic spelling correction or real-document quality claim.

Phase 5C3H8: optional local image-quality indicators for a whole preview
or selected OCR area. Compare sampled luminance before and after contrast
or inversion; inspect actionable hints and successful recognition elapsed
time. These are not text-detection, confidence or document accuracy scores.

Phase 5C3H9A: optional local reference-text comparison for reviewed excerpts.
Capture a draft before corrections, enter a human-verified transcription,
and compare Unicode code-point, whitespace-token and line-sequence edit
counts. The reference and captured draft are temporary; saving the reviewed
source is a separate action. Not a factual or OCR confidence score.


Separate Web-only developer API pilot: authenticated developer access requests, staff approval, one-time hash-only keys with expiration/revocation and bounded bearer-authenticated model listing/chat. Disabled by default until independent acceptance; see [Developer API](docs/ai/DEVELOPER_API.md). No raw Ollama exposure or changes to native applications.


See [Khmer language evaluation and acceptance](docs/ai/KHMER_EVALUATION.md) for the actual-host screening results and honest model-readiness criteria.


See [Web site management](docs/SITE-MANAGEMENT.md) for localized conversation URLs, content publishing, cloud storage settings and CAPTCHA.
