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
