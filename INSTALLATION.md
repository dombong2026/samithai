# Web installation — Samith AI v0.0.1

Requirements: PHP 8.3+ with PDO MySQL or SQLite, mbstring, dom, fileinfo, xml, openssl; Composer 2; HTTPS; a private database; Node 24+ only for development assets. The Nginx/Apache document root must be **public/**. Never expose .env, vendor, storage, source or database files. Use appropriate filesystem permissions.

## Existing samithai.com data

Use the reviewed, checksum-verified exact web candidate. Do not run a browser installer or a generic reset. Preserve the complete existing database, APP_KEY, private storage and session configuration. Do not generate a replacement key or seed any user. Keep the existing database connection private. Verify required account, audit, support and AI tables against a separate restored-data clone; no production migration is necessary if those tables already exist. A missing table requires an isolated migration rehearsal and owner-reviewed data-preserving upgrade. No unrelated database or vhost may be altered. Use a fresh data-only backup and verify an off-host recovery copy; do not create unnecessary on-server copies of old source. Retain the previous exact source commit in Git and a tested rollback procedure until acceptance is complete.

Set APP_ENV=production, APP_DEBUG=false, APP_URL=https://samithai.com, SESSION_SECURE_COOKIE=true. Keep SAMITH_AI_V2_ENABLED=false, SAMITH_AI_V2_SEMANTIC_ENABLED=false, SAMITH_AI_V2_INDEX_ENABLED=false and SAMITH_EMAIL_DELIVERY_ENABLED=false until separate operator approvals. Run config and view cache checks, secure file permissions, test site-specific Nginx config and HTTPS. Verify root, locales, authentication, account isolation, support and admin, disabled inference and no exposure. Switch only this site after all gates pass.

## New, empty development database

From the repository root:

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan samith:create-admin admin@example.test
php artisan serve
```

The initial-admin command refuses an occupied users table. Never run these initial setup steps on an existing deployment. Use a strong unique administrator password entered privately. Configure MySQL via the environment instead of SQLite for production. WebUI uses bundled local styles and scripts.

## Tests

```bash
php artisan test
composer audit --no-dev
npm ci --ignore-scripts
npm audit --audit-level=high
npm run build
python3 tests/source-boundaries.py
```

GitHub Actions exercise PHP 8.3–8.5, isolated MySQL, responsive WebUI, and streamed conversation transport using a synthetic loopback fixture. These are not claims of real inference, live host acceptance or a legal/privacy audit. Desktop source and npm lockfile are independent.

For a source checkout, run `npm ci --ignore-scripts` then `npm run prepare:assets` before using PDF import or experimental image OCR, or use `npm run build` which includes the preparation. The prebuilt release ZIP includes the pinned local PDF.js library, worker, license and manifest; no Node.js runtime is required on the web server for document extraction.

Phase 5C1 adds only the Web knowledge-source table (rehearse migrations on a restored clone); desktop excerpt storage is independent. See [Knowledge library](docs/ai/KNOWLEDGE_LIBRARY.md).

Phase 5C2 reuses existing knowledge storage without another migration or new dependency.

Phase 5C3A adds opt-in meaning search without a migration or dependency. The separate Web semantic flag defaults to false; review engine privacy, model provenance, local installation and real-device tests in [Knowledge library](docs/ai/KNOWLEDGE_LIBRARY.md) before activation.

Phase 5C3B adds the scoped encrypted index table via additive migration. Rehearse on a verified restored-data clone with the existing APP_KEY; retain all source/account records. Keep the separate index gate false until real-model and privacy verification. See [Knowledge library](docs/ai/KNOWLEDGE_LIBRARY.md) for data lifecycle and downgrade guidance.

Phase 5C3C requires no additional migration or model. Verify passage previews, summary/comparison/Q&A drafts and local Markdown/JSON evidence export; exports contain private text, are not app-encrypted and must be protected independently.

Phase 5C3D adds staged larger text file review (up to 64 KiB, one reviewed excerpt at a time) without any new dependency or migration. No server receives the entire file. Developers can run opt-in synthetic retrieval evaluation from a source checkout on an isolated, approved engine; see [retrieval evaluation](docs/ai/RETRIEVAL_EVALUATION.md).

Phase 5C3E adds bounded research reports, cited-line inspection and portable report exports. No new migration, package, engine or activation flag is required. Existing hosted inference gates stay unchanged.

Phase 5C3F adds local saved-report coverage review and developer-only bilingual report measurement. No new migration, dependency, model setting or runtime flag. A real benchmark must use separately approved isolated engines; see [Report evaluation](docs/ai/REPORT_EVALUATION.md).

Phase 5C3G uses the already locked and locally bundled PDF.js engine for
staged selectable-text PDF review. No new dependency, schema or engine flag.
See [Knowledge library](docs/ai/KNOWLEDGE_LIBRARY.md) and [OCR feasibility](docs/ai/OCR_FEASIBILITY.md).

Phase 5C3H1 adds local bounded PNG/JPEG preview and manual transcription; no
new runtime dependency, permission, schema, model or flag. Users need a browser
supporting createImageBitmap and Canvas. The optional external OCR lab is a
developer-only experiment, not an installation step or a packaged feature.


Phase 5C3H2 development setup: independently run `npm ci --ignore-scripts`
and `npm run prepare:assets` in the Web root or `apps/desktop`.
Build-time curl retrieves only the two official commit-pinned traineddata
files over HTTPS and checks SHA-256. The optional build-only
`SAMITH_OCR_SOURCE_DIR` points to an already downloaded directory with the
same verified bytes; no model download occurs in a desktop app at runtime.
Web ZIP and native packages contain their own core, language assets, manifests
and third-party notices. The signed-release and production gates still apply.

Web: forward exactly GET `/assets/ocr-worker.js` to Laravel (not a public
static file), preserving its Content-Type and dedicated CSP response. Ensure
the package's `/assets/ocr/` files are served with normal JavaScript MIME and
same-origin URLs. Do not add WebAssembly permission to the page CSP, permit
external network or relax any site-wide security setting. Verify actual proxy
behavior on the isolated host before deployment. No production configuration
or hosted inference flag was changed by this source phase.


Phase 5C3H3: forward exactly GET `/assets/scan-worker.js` to Laravel as
well. Preserve the JavaScript MIME and the dedicated CSP (same-origin
scripts/workers, no connect permission, no WASM exception). Do not widen
the page CSP. Standard local Chromium/Electron worker and OffscreenCanvas
support is required; unsupported browsers/pages fail closed. Native
packages include their own scan worker and do not contact the hosted app.


Phase 5C3H4 requires no additional package, migration, traineddata, permission
or runtime service. The separately prepared Web and native bundles contain
the same fixed recognition-layout options. The synthetic benchmark is a
source-only developer tool, not a required installation step.

Phase 5C3H5 uses the same independently installed Web/native runtime and
worker assets; no additional service, package, migration, permissions or
model download is required for region selection. Choose **Select area** in
image/scanned PDF review, drag or enter pixel coordinates, apply, and
recognize locally. Full image restores the previous whole-image workflow.

Phase 5C3H6 needs no new packages, services, migrations, model data or
worker permissions. In image/scanned PDF review, recognize each area or
page manually, choose **Stage section**, arrange the temporary queue,
and choose **Load combined draft**. Correct the draft before explicitly
saving. The queue is local to the current review and is not persisted.

Phase 5C3H7 requires no added packages, storage, model downloads or
permissions. In a reviewed text draft, open **Find and correct text**,
enter exact text and a replacement, navigate matching lines, replace
one/all explicitly, or undo the last tool correction. Save is separate.
The optional developer-only evaluation command is not a runtime feature;
see docs/ai/OCR_FEASIBILITY.md.

Phase 5C3H8 needs no extra runtime dependency, model data, permissions or
service. In image/scanned PDF review choose **Check image quality**
for the whole image or applied selection. Measurements are local and
temporary. Adjust contrast/inversion only if useful; check again after
changing settings. The existing OCR operation and storage limits are unchanged.

Phase 5C3H9A requires no new package, model, migration, permission or service.
In the knowledge editor, open **Compare with verified text**, optionally
capture the draft before corrections, type or paste the human-verified
reference and choose **Compare text**. Correct the draft, then compare again.
Only explicitly saved reviewed text enters the library; temporary reference,
baseline and metrics are cleared on source replacement, successful save,
explicit clear or library close.


## Developer API pilot (separate Web update)

The developer portal uses two additive tables and leaves the API disabled by default (`SAMITH_DEVELOPER_API_ENABLED=false`). Preserve the already installed production key, users, records and configuration; rehearse the additive migration on a restored clone. Keep WebUI inference configuration unchanged. See [developer API scope and gates](docs/ai/DEVELOPER_API.md). Enable only after separately approved actual-host security/capacity acceptance. Never expose the raw local Ollama port or change other websites or Cloudflare settings.
