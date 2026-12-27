# Composer security remediation — v0.0.1

This is an isolated maintenance increment for the 73 dependency advisories affecting 11 packages reported by PR #7's Laravel and PHP runtime audits on 2026-12-27. It does not change app functionality, product version, security gates, runtime dependencies of macOS/Windows, or any live system.

The read-only candidate workflow resolves the affected packages with Composer on PHP 8.3, preserving the existing manifest and v0.0.1. It does not execute package/project scripts or install candidate packages during resolution. It exports a candidate lock only if Composer's production dependency advisory audit and validation pass. Existing checks remain mandatory: review the exact lock diff and licenses, validate PHP 8.3/8.4/8.5, run Laravel/browser/MySQL, queue and build tests against a committed candidate, and then integrate with PR #7. If resolution or audit fails, inspect the conflicting constraints/advisories; do not ignore security advisories or change the PHP support range without owner approval.

No automated write to main, no deployment, no secrets or live database.
