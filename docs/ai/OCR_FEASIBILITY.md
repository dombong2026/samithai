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
