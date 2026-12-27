# Samith AI — release gates (v0.0.1)

This is not a production acceptance certificate. Automated success indicates the evaluated code path, not an independent host or security audit.

## Source-level acceptance

GitHub workflows:
- .github/workflows/tests.yml: PHP syntax, framework routes, compiled Blade views, Laravel feature tests, Tailwind production build.
- .github/workflows/browser-mysql.yml: isolated MySQL 8 migrations, Playwright desktop/mobile emulation, HTTP first-run web installer, and post-restart administrator sign-in.
- .github/workflows/package.yml: release ZIP with vendor/, frontend assets, private .env excluded, checksum artifact.

## Security and correctness boundaries

- Media files are stored on the private local disk. Public reads require linking to published content or configured branding; otherwise owner or admin only.
- SVG, HTML files and executable uploads are not accepted. Media file limits and allowed MIME types are enforced server-side.
- Markdown/HTML CMS is sanitized on the server; raw scripts, forms and event handlers are stripped. Production security review remains.
- Creators manage their own media/prompts, while administrators manage CMS and role changes.
- Customer prompt entitlement content is snapshotted at checkout and cannot be replaced by creator editing.
- Audit events do not intentionally contain passwords or full financial credentials.
- Paid checkout remains disabled. Transactions are not to be fabricated; a real authorized processor and verified provider callbacks are required for paid entitlements.

## External acceptance not yet performed

1. Genuine provider sandbox onboarding, legally eligible merchant accounts, webhook signature/idempotency/reconciliation, verified refunds, chargebacks and payout approval.
2. Applicable digital-goods tax, invoicing, FX, creator royalty contract, consumer cancellation/refund rules and independent legal review.
3. Full native-language UI/policy review across en, zh, ko, ja, de, km, vi, th, id, ms, ar, fr and es; translation completeness.
4. Clean and upgrade installer acceptance on real cPanel and aaPanel, with SSL, backup, interruption/retry recovery and restoration tests.
5. Real iPhone/Android/tablet desktop browser acceptance, performance/load testing, malware/file validation and penetration testing.
6. Transactional SMTP, secure account recovery, email verification, merchant and customer communications.
7. Release operator approval, documented support boundaries, migration and rollback plan.

## Operational rule

Do not deploy to samithai.com or enable real payments on the strength of GitHub CI alone.


## New source controls and unresolved external dependencies

- Recovery/reset routes are implemented, with password tokens never delivered to log/array mail transports. Actual outbound SMTP/inbox verification is untested.
- Signed verification and optional mandatory verification are implemented; both remain explicitly disabled until a real provider works.
- A provider-agnostic internal fulfillment boundary validates exact amounts, order IDs, currency and idempotency, but *no production provider adapter or payment callback exists*.
- Versioned legal terms require an operator-recorded external approval reference. This does not certify external professional legal review.
- Source content has reviewable translations, but the 13 languages have not received complete native-language validation.
- GitHub CI fresh-installs to a disposable MySQL DB, yet real cPanel, aaPanel, recovery, backups and physical devices remain untested.
- Composer and npm dependency lockfiles are now committed, while independent dependency supply-chain assessment and customer package verification remain release requirements.


## External evidence ledger — mandatory before full product public release

The default \`support/acceptance/pending.json\` is intentionally NOT approved. An operator-controlled private copy must identify the exact release commit and ZIP SHA256, with independently reviewed, timestamped evidence for each of 11 external gates. Validate its structure with \`php support/acceptance/check.php /private/path/manifest.json\`. The validator does not authenticate evidence or grant deployment permission. Source CI asserts the tracked pending ledger cannot accidentally appear complete.

Development ZIPs contain RELEASE_STATUS.txt explicitly stating production release is not approved. Do not treat a package-build green check as customer acceptance. See EXTERNAL_ACCEPTANCE.md and HOST_PROBE.md. The explicit operator-only website scope below is separate; it does not approve distribution of these packages.


## Owner-approved, restricted website-only rollout (2026-12-27)

The owner explicitly approved a separate **samithai.com website-presentation-only** rollout, preserving existing data, accounts, private files, roles, entitlement and marketplace routes. The first target is the already assembled and verified runtime commit `8dcd95a499ae20ccac5de76b782ededf9a4e6d3b` (merged PR #9), still v0.0.1. A docs-only policy commit does not change those runtime bytes. This scoped exception governs only an operator-controlled deployment to the existing Samith AI aaPanel site; it is **not** approval for distributing a customer package, a full AI/marketplace release, other hosts, desktop installation, payment activation or an independent audit.

The website presentation may set `SAMITH_WEBUI_ENABLED=true`. `SAMITH_AI_V2_ENABLED=false` and the existing paid checkout and email verification/recovery activation gates must remain off. Do not configure, start or expose Ollama. No real payments, new paid entitlements, provider onboarding, legal changes or new SMTP service. Keep existing free/account/role/marketplace functions and URLs intact. Clearly identify unavailable AI generation and partial en/km-first design; do not claim all legacy subpages or locales are completely redesigned.

### Mandatory limited-scope gates (all must be evidenced before cutover; live postchecks must pass or roll back)

1. **Source and artifact:** exact approved runtime SHA on main history, all applicable post-merge workflows green, lockfile audits clean, package digest independently verified, no .env or desktop content.
2. **Real data protection:** verified encrypted off-host archive, independent separate-environment decrypted restore with strict inventory match; record exact evidence privately. Just before cutover quiesce only Samith AI writes, capture a fresh checked database and private application/storage backup with retained encryption key, existing site config and inventory. Preserve original release; no installer against nonempty production.
3. **Host and upgrade:** actual aaPanel PHP/MySQL environment and exact package, isolated restored-data clone migration/compatibility, compare original selected table fingerprints/private media and the migration ledger (only explicitly expected additive schema changes); rehearse old code against upgraded clone and a safe config rollback. No destructive migrations, key regeneration, replacement database or session loss. Keep a known-good prior release and fresh backup. Site-specific Nginx document root points only at public/; syntax test before a graceful reload; no edits to other vhosts or shared settings. Abort if host scope is ambiguous.
4. **Website security and functional acceptance:** secure production env and flags, TLS, private .env/storage/vendor exposure blocked, installer locked, unauthenticated access denied/redirected, role authorization and CSRF, prohibited uploads/HTML protections, AI endpoints unavailable, paid checkout disabled. Validate existing guest/customer/creator/admin actions with synthetic isolated accounts and exact runtime. Automated source/browser tests plus real host smoke checks are evidence; do not describe them as independent penetration testing.
5. **Usability and parity:** new homepage/navigation and retained existing account/marketplace roles/routes at priority en/km, both themes, responsive 320/390/768/1024/1440 widths through browser checks, actual desktop review and mobile emulation. Do not fabricate physical-phone/tablet, all-locale native review, inference quality, or accessibility-audit results; those remain full-release work. After cutover check HTTPS, navigation, sign-in, guest access/denials, assets, engine/payment disabled, and visual appearance on the owner's browser. Roll back if core parity or security fails.
6. **Operator scope and rollback:** record private acceptance evidence, exact package digest, owner authorization, site-only config diff, rollback command and window; maintain the live site's role/data/settings security boundaries. During cutover verify the new root, data inventory, no unrelated vhost modifications, and site availability. Any unexpected error, migration/data discrepancy, exposure, TLS/auth failure or serious regression halts cutover and restores prior root/config; do not restore a stale database over later user writes. Keep retained backups outside webroot and protect/remove temporary plaintext test copies according to retention policy.

**2026-12-28 scope update:** the owner requested retirement of the legacy marketplace in source. The prior exact-runtime website-only deployment authorization does not extend to this change. See [retirement contract](docs/ai-v2/LEGACY_RETIREMENT.md). A separate deployment approval and equivalent source, backup/restore, security, host, historical-license and account/role acceptance are required; retired store routes must fail closed. All independent full-release gates stay unchanged.

Full-release external gate records remain unchanged and fail-closed. The separately deferred cPanel installer, real queue supervision, SMTP delivery, payment/tax, legal, all-language native review, real physical-device matrix and independent security review are still required for the full product/customer package and any applicable future activation. A website-only pass does not accept those gates or constitute a general production-readiness certificate. Never turn them on or change other websites to satisfy this scope.


## Corrective AI-first website-only rollout (2026-12-28)

The owner rejected the previous marketplace homepage and requested test/fix/deploy of an original AI-first interface. The root and localized roots must directly render the standalone chat workspace, without store promotion, catalog, cart, search or marketplace chrome. The merged retirement contract supersedes marketplace parity for public commerce routes; archived licenses, orders, user accounts, roles, private media, support and administration must remain available. Retired public and commerce routes must fail closed. Separate retirement deployment approval is required as above. Repeat the mandatory source, exact main artifact, protected backup/restore, isolated host, security, responsive interface, historical-license/account and rollback acceptance on the reconciled runtime before any cutover. No schema changes expected for the corrective presentation patch; no stored records may be removed. Do not configure/start Ollama, activate payments/email, change other sites, or approve independent full-release gates.
