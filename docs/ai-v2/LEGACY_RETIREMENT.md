# Owner decision: retire the previous storefront (2026-12-28)

Version: **v0.0.1**. Applies to the Samith AI repository only, superseding earlier marketplace-parity roadmap statements. The owner requested removal on main. This is a source change; it is not a production deployment authorization or an inference/payment release.

## Active scope

- Public homepage and locale aliases show the AI-first workspace and honest hosted-engine availability.
- Existing account and staff sign-in, registration, recovery, tasks, support, account settings, media, CMS, role, security, language, system and legal functions remain.
- Public prompt catalog/details/categories (including locale routes), cart/checkout, prompt bookmarks, creator onboarding/submission/reviews/moderation/QA and old footer editor are not active product features. Retired routes fail closed, irrespective of old database settings. Old presentation copy and footer links are not rendered; new auth/policy copy uses separate editable keys.
- Existing private licensed snapshots and order records remain available to their authorized users; historical finance/audit records remain available to staff. No new order or entitlement can be created through retired web routes. Historical content/roles are not erased. Legal and user-authored CMS records must not be silently rewritten; if live content still markets the old product, review and unpublish or revise through the CMS with owner approval before deployment.
- Former source and tests remain in the repository to support compatibility, maintenance of archived entitlements, and verifiable historical regressions. Isolated compatibility mode requires both SAMITH_LEGACY_MARKETPLACE_TEST_MODE=true and APP_ENV=testing or ci-legacy; it cannot re-enable the store in production. Never set these values on a hosted or distributable app. Full source deletion requires an independent data/dependency review when archive obligations are confirmed.

## Validation and infrastructure

No schema migration, no deletion, no expiry changes and no new provider. No cross-app dependency. No desktop runtime/package changes. Existing hosted inference, mail and payment restrictions remain unchanged. Standard historical tests run in isolated compatibility mode; retirement-specific feature/browser assertions run with the store off. Validate all 13 locale entry paths, blocked GET/POST/mutations, authentic licensed snapshots, unauthorized access, retained account/support/admin actions and active homepage responsive light/dark behavior. Browser installer tests exercise the retired product mode.

The prior restricted rollout in RELEASE_GATES.md was scoped to exact PR #9 runtime bytes, with marketplace parity. It does not authorize deploying this retirement. Obtain separate explicit deployment approval and run the same independent backup, restore, upgrade, security, host, role, current CI, visual and rollback gates against this new scope; substitute expected 404s for deliberately retired routes, and verify intact historical records. Retain original release for rollback, do not run destructive reset or install over a nonempty database. Existing full-release gates remain fail-closed.

## Following development

Continue the original premium EN/KM workspace and bounded document analysis, local model setup, Windows/macOS independent packaging and actual physical-device acceptance. Never change v0.0.1 for ordinary development. Follow AGENTS.md and STATUS.md.
