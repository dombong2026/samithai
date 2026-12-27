# Composer security remediation — v0.0.1

This maintenance increment addresses the 73 runtime dependency advisories across 11 packages reported by PR #7's Laravel and PHP runtime audits on 2026-12-27. No app source functionality, product version, security gates, desktop dependency, or live system changes.

## Verified candidate
- Read-only [candidate resolution job](https://github.com/dombong2026/samithai/actions/runs/52123910536) on PHP 8.3 completed successfully using exact affected package names plus necessary transitive dependency updates, with --no-scripts --no-plugins --no-install. No write to main.
- Result: **34 updates, no packages added or removed**, no changes to package license identifiers, content-hash, manifest, PHP support range or other lock metadata. Composer audit --locked --no-dev reported **no security vulnerability advisories** and composer validate passed; original root version is still 0.0.1.
- The runner-generated artifact was downloaded and its SHA-256 matched the job log: 8b5b90b9a7c6da5ea65ce822bb08327db407e88d65137d6fc5582a91c59214a6. The committed lock is the unedited runner output, not a hand-edited lock.
- Existing full CI must pass against the committed lock (PHP 8.3/8.4/8.5, Laravel, queue, browser/MySQL/build as applicable). Re-audit on exact release commit; license identifiers are unchanged, not a complete legal review.
- The temporary candidate-only workflow is removed from this PR after generation; existing mandatory release workflows remain untouched. Integration with redesign PR #7 requires review and current CI; no automatic merge or deployment.
