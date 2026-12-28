# OCR third-party sources

Tesseract.js-core 7.0.0 (Apache-2.0) is installed from the independently
locked npm packages. The packaged compiler glue is unmodified. The WASM
memory section is changed at build time solely to cap its maximum linear
memory to 256 MiB; this is a Samith AI modification, not upstream output.
The npm core LICENSE is copied alongside these notices.

Official Tesseract tessdata_fast 4.1.0 English and Khmer data (Apache-2.0):
https://github.com/tesseract-ocr/tessdata_fast/tree/65727574dfcd264acbb0c3e07860e4e9e9b22185
The release tag resolves to that commit; the data bytes are unchanged and
distributed in a generated base64 JavaScript transport. Tessdata-fast.txt is
the exact upstream license.

Core source https://github.com/naptha/tesseract.js-core/tree/v7.0.0
lists the following exact third_party gitlinks. The corresponding upstream
notices are retained verbatim (README used where it contains the license).

- GIFLIB: https://github.com/mirrorer/giflib/tree/fa37672085ce4b3d62c51627ab3c8cf2dda8009a (COPYING)
- Leptonica: https://github.com/DanBloomberg/leptonica/tree/4af068b56a9674da915debea4ed7e1b9885b17e8 (leptonica-license.txt)
- Libjpeg: https://github.com/LuaDist/libjpeg/tree/6c0fcb8ddee365e7abc4d332662b06900612e923 (README)
- Libpng: https://github.com/glennrp/libpng/tree/a37d4836519517bdce6cb9d956092321eca3e73b (LICENSE)
- Libtiff: https://gitlab.com/libtiff/libtiff/-/tree/b51bb157123264e26d34c09cc673d213aea61fc7 (COPYRIGHT)
- Libwebp: https://github.com/webmproject/libwebp/tree/20ef03ee351d4ff03fc5ff3ec4804a879d1b9d5c (COPYING, PATENTS)
- Openlibm: https://github.com/JuliaMath/openlibm/tree/ae2d91698508701c83cab83714d42a1146dccf85 (LICENSE.md)
- Tesseract fork: https://github.com/Balearica/tesseract/tree/2a9c1c49c360462733c386d2a44fcd22c4e21411 (LICENSE)
- Zlib: https://github.com/madler/zlib/tree/21767c654d31d2dccdde4330529775c6c5fd5389 (README)

This is a source-license inventory, not an independent legal or vulnerability
audit of compiled native code. Validate upstream compiled-library security
and license completeness before a production or signed native release.
