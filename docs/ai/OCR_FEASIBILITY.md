# Local OCR feasibility — Samith AI v0.0.1

## Current evidence (Phase 5C3G, 2026-12-28)

The existing local PDF.js pipeline extracts selectable text; it does not
render page images or recognize scans. The staged review change improves
text PDFs only. Local source-workspace Tesseract CLI 5.5.0 is available with
Leptonica 1.84.1; `tesseract --list-langs` reports only `eng` and `osd`.
A purpose-created, non-private 1000 × 360 pixel monochrome text-image fixture
containing the three lines "Synthetic OCR test", "12 schools in March" and
"June review planned" was recognized exactly using:

```sh
tesseract synthetic-english.png stdout -l eng --psm 6
```

This proves that a CLI in this development environment can read one clean
English image, not that Web, macOS or Windows can perform OCR or Khmer
recognition. The fixture is original synthetic text, not user data.
No CLI, binary, language-data, extra dependency or new permissions have
been added to the products. Previous Tesseract.js 7.0.0 and language-data
package feasibility remains insufficient: traineddata distribution origin,
license notices and security review are not yet verified. Do not rely on
system Tesseract being present on end-user devices.

## Acceptance gates before implementation

1. Review exact engine and English/Khmer traineddata version, redistribution
   rights and notices, artifact hashes, upstream origin and vulnerability
   status. Use independently locked Web/native assets with no CDN or remote
   OCR service. No user-uploaded engine or arbitrary command execution.
2. Design a dedicated, sandboxed worker with tight MIME/header/dimension,
   compressed byte, decoded pixel, output, memory and wall-clock limits.
   If WebAssembly is needed, isolate the minimum worker policy; do not
   weaken the page-wide CSP or native renderer isolation. Test network
   denial, cancellation, cleanup and malformed/adversarial image/PDF fixtures.
3. Pilot explicit local image OCR first with user review; allow image-only
   PDFs only after PDF page rasterization and per-page limits are independently
   validated. Image/scan bytes remain on the device. No implicit AI request
   or upload; save only manually reviewed bounded text.
4. Test actual English and Khmer handwriting/printed, noisy, rotated, low-
   contrast and multi-column samples with a Khmer-speaking reviewer. Measure
   character/word error, latency, memory and cancellation on each independent
   platform. Document limitations and do not claim reliable OCR for scans
   until real acceptance completes.
5. Larger LLM context is a separate capacity gate. Run the isolated
   [report benchmark](REPORT_EVALUATION.md), then review measured CPU/GPU/RAM
   and model quality on each platform. The existing 4,096/512 token and
   2,500-code-point/80-line limits remain unchanged in Phase 5C3G.

## Phase 5C3H1 — isolated English/Khmer engine probe (2026-12-28)

A separate temporary npm project installed Tesseract.js 7.0.0,
tesseract.js-core 7.0.0 and `@tesseract.js-data/{eng,khm}@1.0.0`.
Its npm audit reported zero known vulnerabilities at the time of the probe.
The upstream package identifies the `naptha/tessdata` repository and its
[language-data documentation](https://github.com/naptha/tessdata/blob/gh-pages/README.md)
identifies `4.0.0_best_int` as integerized Tessdata Best, LSTM-only.
The [Tesseract upstream language-data project](https://github.com/tesseract-ocr/tessdata)
states its data is Apache-2.0; the npm data wrappers declare MIT but did not
contain standalone license notices. Package metadata and an origin description
are not a complete redistribution review. Confirm transformed data provenance,
notices and permitted redistribution before bundling these exact files.

| Local compressed traineddata | SHA-256 |
| --- | --- |
| eng | `45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91` |
| khm | `f3aab6301b2570ee7cd6cd051094e1c4f075a0a7eeeb4ff111e7e67a9bc012c9` |

On this Linux source environment, the local NPM engine ran the 1000×340
original synthetic Noto Sans images in LSTM mode with page segmentation 6 and
an explicit local language path (cache disabled). NFC-normalized code-point
edit distances, including internal newlines, were:

| Sample | Edits / expected code points | CER | Engine confidence | Init + recognition |
| --- | ---: | ---: | ---: | ---: |
| English | 0 / 65 | 0% | 94 | 650 ms |
| Khmer | 1 / 45 | 2.22% | 79 | 370 ms |

The Khmer word `កម្ពុជា` was read as `កម្ពជា` in the first line; remaining
lines matched. These are one clean synthetic image per language and
single-run timings, not representative accuracy or cross-platform results.
Engine confidence is not an independently calibrated accuracy percentage.
No private user input was used and no package was added to either product.

### Reproduce the development-only experiment

On a disposable developer machine with Node 24, Python Pillow with libraqm,
and installed Noto Sans / Noto Sans Khmer fonts, install pinned tooling in an
**external** temporary directory, not the Samith AI Web or native package:

```sh
LAB="$(mktemp -d)"
(cd "$LAB" && npm init -y && npm install --ignore-scripts --save-exact \
  tesseract.js@7.0.0 tesseract.js-core@7.0.0 \
  @tesseract.js-data/eng@1.0.0 @tesseract.js-data/khm@1.0.0 && \
  npm audit --audit-level=high)
python scripts/ocr-fixtures.py "$LAB/fixtures" --fonts /usr/share/fonts/truetype/noto
# Disconnect network or use a network-denied sandbox before recognition.
node scripts/evaluate-ocr.cjs "$LAB" "$LAB/fixtures"
```

The harness verifies versions and compressed traineddata hashes; it only
reads the two explicitly generated fixture filenames. Keep all test images
synthetic and never feed private documents to the lab. Test isolated worker
initialization, cancellation, no remote fallback, CSP, memory/latency on
actual macOS/Windows/Web, and diverse human-reviewed Khmer/English cases before
product OCR. Phase 5C3H1 delivers image preview/manual transcription meanwhile;
there is no automatic text extraction or scanned-PDF rendering.

## Phase 5C3H2 — experimental local OCR candidate

The ambiguous npm-traineddata packages were not added to either product.
Both independent locks now pin **tesseract.js-core 7.0.0** only. Official
tessdata_fast **4.1.0** is retrieved at build time from immutable upstream
commit `65727574dfcd264acbb0c3e07860e4e9e9b22185` (the verified annotated
tag resolves to this commit). The official data and license hashes are:

| File | SHA-256 |
|---|---|
| eng.traineddata | `7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2` |
| khm.traineddata | `47f110575341b322052f3becbefee61a3ecf1ef549352b5d4d33d28afe30d099` |
| LICENSE | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` |

The source license inventory and exact gitlinks are in
`third_party/ocr-notices/SOURCES.md`; core and official data use Apache-2.0.
The package contains the upstream notices (this software is based in part on
the work of the Independent JPEG Group). Before a live or signed release,
review compiled transitive libraries and toolchain notices with an independent
security/legal review. Npm audit reports package advisories, not all native
libraries embedded in WebAssembly.

The build script verifies the exact portable LSTM core JS and WASM SHA-256;
it changes only the WebAssembly memory section (264 minimum pages, maximum
32768 → 4096 pages = 256 MiB). It validates the expected source memory layout
and fails closed on any changed binary. Generated script assets encode the
capped binary and unchanged official language bytes. The worker is served
with its own CSP, permits only same-origin scripts and WASM compilation,
no fetch/XHR, nested worker or object, no arbitrary source URLs. The desktop
allowlist is fixed and all HTTP(S)/WS renderer requests remain denied.
No WASM permission has been added to the application page. The worker accepts
one validated grayscale pixel buffer, synthesizes PGM, times out after 30 s,
and is terminated on completion, error, cancellation or clear. Only the
reviewed textual excerpt is explicitly saved through the existing library.

### Local browser evidence

Actual isolated Chromium recognition using the capped worker and official
data read both original thresholded 1000×340 synthetic fixtures. English
matched 65/65 code points. Khmer missed one code point out of 45
(`កម្ពុជា` → `កម្ពជា`), the same limitation as the earlier probe.
The browser fixture exercised cancellation, loading an unsaved draft,
correction, explicit text-only save, local cleanup, and English desktop dark
and Khmer mobile light layouts, with no non-loopback requests. Source tests
verify the exact WASM memory-section modification and source parity.

This is an experimental preview, not a full physical-device or security
acceptance. Measure actual total/native memory and timings, malicious input
cases and human-reviewed real multilingual accuracy separately. The exact
Web CI and native jobs must pass; neither a fixture nor npm audit proves
production readiness. Image-only PDF recognition remains a separate next
phase (per-page local rasterization, checked dimensions, bounded worker).


## Phase 5C3H3 — simple scanned PDF pilot

Reuses the exact pinned PDF.js and Tesseract bundles independently installed
on Web and native. A disposable module worker uses a second local PDF.js
parser worker, validates the document/page count and decoded raster sizes,
then composites only approved image-placement operators. It does not
instantiate a PDF viewer, load external resources, execute PDF actions, or
render text/vector layouts. No WebAssembly exception for the scan worker.

Local Chromium synthetic fixture: two 1000 × 340 1-bit images from the
existing original English/Khmer OCR fixtures, embedded into separate PDF
pages; a third vector-only page is intentionally rejected. Preview rendered
at 2000 × 680. Expected English lines recognized exactly. Khmer recognized
the expected test phrases but still missed a code point in the first line
(see earlier lab). Navigation clears old recognition; cancellation releases
the worker; no external requests. No claim about real-world PDF accuracy.
Actual GitHub Web and OS-specific smoke jobs, physical device memory tests,
production proxy behavior, and legal/security release gates are separate.


## Phase 5C3H4 — actual bundled engine reliability benchmark

Recognition options map only to fixed Tesseract segmentation modes:
uniform text block (6, unchanged default), automatic page segmentation
(3, without a separate orientation model), single text line (7).
The user explicitly applies preview rotation, contrast and/or inverted
grayscale luminance. New options do not change the pinned model,
256 MiB WASM linear-memory cap, 4 MP image limit or 30-second deadline.
Changing the options invalidates old recognition.

### Measured synthetic cases (2026-12-28)

The developer-only harness `scripts/evaluate-local-ocr.cjs` served **each
independently prepared bundle** on a disposable loopback-only static server
with the dedicated OCR CSP. Chromium 158.0.8127.0 on Linux x64, Tesseract
core 7.0.0 and the exact official pinned tessdata_fast commit from 5C3H2.
The same original synthetic English/Khmer images were transformed into
JPEG color, sideways, negative and low-contrast fixtures; each was decoded
by the actual image review adapter, then recognized by its actual
disposable worker. A first-line crop tested line mode; two copies of the
English page separated by a wide gap tested column reading order. Counts
use NFC-normalized Unicode code-point edits (including line separators);
a 100% exact match to one synthetic sample is not population accuracy.

| Variant | EN edits / reference | KM edits / reference | Applied options |
|---|---:|---:|---|
| Clean PNG | 0/65 | 1/45 | Block |
| Color JPEG | 0/65 | 1/45 | Block |
| Sideways JPEG | 0/65 | 1/45 | Rotate upright, block |
| Negative JPEG | 0/65 | 1/45 | Invert, block |
| Low-contrast JPEG | 0/65 | 1/45 | High contrast, block |
| Single line | 0/25 | 0/14 | Line |
| Two columns | 71/132 (53.79% CER) | Not tested | Block |
| Two columns | 72/132 (54.55% CER) | Not tested | Automatic page |

Both bundle tests returned the same counts. All 28 operations completed
without errors; measured recognition including initialization was 256–776
ms in this one local environment. There is no benchmark of total process
memory here; the 256 MiB limit is WASM only, not measured RAM. The known
Khmer first-line miss is still present in block recognition; the cropped
line alone matched this synthetic reference. Automatic page segmentation
did **not** reliably preserve this synthetic reading order. Do not
automatically select a mode, promise improved real-document accuracy, or
interpret edit rates as confidence or calibrated accuracy.

Reproduce from a development checkout using the existing prepared assets
and the Playwright tooling already used by Web browser CI:

```sh
npm ci --ignore-scripts
npm run prepare:assets
npm --prefix apps/desktop ci --ignore-scripts
npm --prefix apps/desktop run prepare:assets
npm install --no-save @playwright/test
npx playwright install chromium
# Disconnect external networking after asset/tool preparation.
node scripts/evaluate-local-ocr.cjs web
node scripts/evaluate-local-ocr.cjs desktop
```

The harness verifies generated core/data checksums against the manifest,
serves only fixed paths, prevents any external requests, and prints
aggregate synthetic metrics (not recognized text). It uses local Chromium
for both bundles, not installed Electron or physical operating-system
performance. The native CI uses the actual Electron app for the rotated
negative single-line workflow; Web CI uses the actual Laravel UI. Real
printed and photographed documents with consent and human Khmer review,
diverse typefaces/noise/handwriting/layouts, RSS/peak memory and latency
under concurrent device workloads remain release gates.

## Phase 5C3H5 — selected-area pilot

The source rectangle is validated against the current oriented canvas and
only that bounded pixel rectangle is copied to the existing disposable OCR
worker. The selection overlay is a separate UI layer; it is never
rasterized into the OCR input. There is no change to model data, worker
permissions, timeouts, source limits or storage.

Repeated the actual local Chromium benchmark independently for Web and
desktop: 17 synthetic cases per bundle (34 total), with zero external
requests. The three new cases matched their NFC-normalized references
exactly in both bundles:

| Selected synthetic area | Web edits / code points | Desktop edits / code points |
|---|---:|---:|
| English left column | 0 / 65 | 0 / 65 |
| English right column | 0 / 65 | 0 / 65 |
| Khmer first line | 0 / 14 | 0 / 14 |

The benchmark also retains the prior imperfect full-page/column cases.
Local interactive Chromium review separately exercised adjacent English
and Khmer blocks, selecting only the intended column, and a rotated RGB
JPEG scan where the selected English line matched exactly. Coordinate
entry, reverse drag, cancel, zoom, rotation reset, review-only draft and
no external requests were checked. These are original controlled
synthetic fixtures, not real-document accuracy or physical-device
acceptance. Khmer full-block recognition still needs human review.
The new automated Web and native fixture flows must pass on CI.

## Phase 5C3H6 — manual multi-region review

No engine/data or worker-limit change. Local Chromium recognition of
original synthetic adjacent EN/KM areas and separate scanned PDF pages
was staged into a temporary text-only queue. The order was changed,
duplicate and over-limit entries were rejected (unit tests), cancelled
clear/file replacement/draft replacement retained the queue, and loading
the reordered combined text produced exactly the selected OCR outputs
with separators. The unsupported third scan page retained the two
previously staged sections without producing any additional text.
The combined draft was not saved or sent to inference. Desktop dark
and mobile Khmer light review layouts were inspected. This verifies
review behavior, not improved recognition accuracy. Real printed,
photographed and handwriting samples, consent, human language review
and physical-device total process memory/latency remain outstanding.

## Phase 5C3H7 — local correction and consented excerpt evaluation

The reviewed-text editor supports explicit literal correction and
one-step undo, with exact matching and existing draft limits. Independent
local Chromium tests exercised synthetic English and Khmer OCR results:
selected/all replacement, Khmer literal correction, undo, a case-sensitive
miss and invalidation on manual editing. Desktop dark and Khmer mobile
light layouts were inspected. This is human correction assistance, not
an improved OCR engine, automated proofreading or real-document result.

For an offline, developer-only quality comparison, prepare regular
UTF-8 text files outside the repository: a human-verified reference,
the original OCR output, and optionally a human-corrected output. Use only
original or otherwise authorized documents with explicit permission and
exclude personal or sensitive documents from shared fixtures/commits.
Each excerpt is capped at 20,000 input bytes, 2,500 normalized Unicode
code points and 80 lines; a reference must be nonempty.

```sh
node scripts/evaluate-ocr-review.cjs --consented eng /path/to/reference.txt /path/to/recognized.txt /path/to/corrected.txt
# Use khm for Khmer; omit corrected.txt for an OCR-only comparison.
```

The command compares NFC/LF/trim-normalized strings and reports only
aggregate exact-match status, code-point edit distance/error rate,
whitespace-token edit distance/error rate and whole-line sequence edit
distance/error rate. Whitespace-delimited tokens are not linguistic Khmer
words; line edits conflate content and order differences, so inspect actual
reading order separately. Error rates can exceed 1 for insertions.
The fixture-only CLI test with one substitution in a 37-code-point
English reference reported 1/37 (0.027) before correction and 0/37 after;
this is synthetic validation, not an OCR accuracy or improvement claim.
No document text, filenames or hashes are printed, stored or sent.
Run outside production with network disconnected. The tool is not bundled
as a product UI or invoked automatically. Real printed/photographed
references, native-reader review and physical-host memory/latency are
still required; no private documents were accessed in this phase.

## Phase 5C3H8 — bounded sampled luminance and elapsed time

An explicit check creates at most 147,456 sampled pixels (384 × 384),
reads only that small temporary RGBA canvas, and computes histograms using
the existing OCR luminance transform. It resets the temporary canvas even
on failure. The source preview and original-file bounds, worker deadline
and 256 MiB WASM cap are unchanged. This bounds the diagnostic pixel
buffers, not total renderer, decoder or GPU process memory.

The 17 original synthetic benchmark cases per Web and desktop bundle now
include sampled diagnostic values, sample dimensions and separate diagnostic
elapsed milliseconds. Actual local Chromium 158.0.8127.0, Linux x64, run
concurrently for the two bundles: all 34 cases completed without errors.
Observed diagnostic times 1–48 ms; recognition 308–1,114 ms. A second
full 34-case validation with explicit diagnostic bounds/trend assertions
passed; diagnostic times 1–15 ms and recognition 398–1,217 ms. These are
single-environment observations, not a physical-host SLA. Both bundles
produced identical sampled values on the original fixtures:

| Synthetic image | Original span | Adjusted span | Original median | Adjusted median |
| --- | ---: | ---: | ---: | ---: |
| English negative JPEG | 233 | 233 | 17 | 238 |
| Khmer negative JPEG | 228 | 228 | 17 | 238 |
| English low-contrast JPEG | 43 | 78 | 190 | 240 |
| Khmer low-contrast JPEG | 40 | 72 | 190 | 240 |

Negative images used inversion; low-contrast images used High contrast.
The Khmer block recognition error remained one code point on these
synthetic variants. These measurements show pixel transforms, not improved
real-document accuracy. Sparse text may fall outside the percentile span.
The actual renderer was also exercised with a rotated negative line,
two separately selected low-contrast/blank areas, clear/cancel invalidation,
and desktop dark/mobile Khmer light layouts; no external requests or
writes. Existing original source fixtures only. Consented real printed/
photographed samples, native-language reference review, physical devices,
total process memory under concurrent workloads, and hosted Web acceptance
remain outstanding.

## Phase 5C3H9A — opt-in in-app text review

The developer-only consented CLI and independently bundled renderer now use
the same bounded edit-count implementation (two reusable 16-bit rows, no
full distance matrix). The CLI loads the CommonJS desktop source mirror;
this is a source-checkout tool, not a Web or native runtime dependency.
The maximum normalized 2,500 code points bound each code-point comparison
to 6.25 million distance cells; before/after comparison uses at most two
such passes plus bounded token and line passes. No changes to OCR workers,
original file handling, model, language data, or knowledge storage.

The in-app panel accepts only a manually supplied reference and optional
explicit before-edit capture, presents aggregate counts and normalized
match status, and invalidates stale counts immediately. The reference and
baseline never enter the saved source payload. Synthetic deliberately
edited references test comparison mechanics, not recognition quality.
Real consented samples, independently verified human transcriptions,
Khmer native-reader review, physical-device resources and actual hosted
browser acceptance remain outstanding.

Source validation: 74 desktop unit tests (including exact-limit evaluator
cases), asset parity/source-boundary checks and Web build passed. An actual
local Chromium 158 renderer run using bundled OCR on synthetic English and
Khmer areas validated staged text, before/current comparison, correction
invalidation, 2,500-code-point and 80-line rejection, temporary-state
cleanup, and English dark desktop / Khmer light 390 px mobile screenshots.
It used mocked local storage transport, no source writes, model calls,
external requests or private documents. All physical OS, real hosted Web
and real-document claims remain gated on dedicated acceptance.
