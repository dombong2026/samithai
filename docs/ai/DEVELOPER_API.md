# Developer portal and API pilot · v0.0.1

This is an independent Web-only change. The production WebUI, desktop builds, existing users, APP_KEY, private history and hosted Ollama settings are not modified by this source phase. The developer API is disabled by default through `SAMITH_DEVELOPER_API_ENABLED=false` and additionally requires the existing hosted-inference gate. Do not activate the API merely because tests pass.

## Account and key lifecycle

- Authenticated users visit `/developer` to request access. Staff review requests under `/dashboard/developers`; no user can approve their own request without the administrator role.
- Approved users must re-enter their current account password and may create at most three simultaneously active keys, with 30- or 90-day expiry and a bounded 50 lifetime key records. Keys are independent credentials, not paid tokens or token balances. Each random 256-bit key is displayed once in a no-store HTML response, not in a redirect/session or URL. Only its SHA-256 hash and a short display prefix are stored. Protect keys on a trusted server; never embed them in browser/mobile public client code, email or logs.
- Users can revoke only their own keys. Disabling access revokes all current keys; reapproval never restores revoked keys. An in-flight request admitted before revocation may finish. If email verification is enabled, issuance and API access honor that existing gate.
- Usage displays aggregate authenticated/admitted request counts and last-use time (including validation or upstream-failed requests after admission), **not** model token usage, success counts, billing or prompt/reply history. API requests do not create conversations. No raw key or prompt/reply logging.

## Requests

Use validated HTTPS only. Do not put credentials in URLs. Supply Authorization: Bearer YOUR_API_KEY and JSON Content-Type for POST. The fixed V1 routes are:

```
GET /api/v1/models
GET /api/v1/usage
POST /api/v1/chat
```

Usage returns account-scoped aggregate admitted request count, number of active keys, total key records and last-used timestamp. It includes admitted usage queries and failed requests, never key secrets, hashes, prompt history or another account. This is not billed token usage. Models returns `{"models":["APPROVED_LOCAL_MODEL"]}` using the same WebUI allowlist and local installed model checks. Use a model actually returned by that endpoint. Chat request example:

```json
{"model":"APPROVED_LOCAL_MODEL","messages":[{"role":"user","content":"Hello"}]}
```

Chat returns `{"message":{"role":"assistant","content":"Actual model reply"}}` from the same bounded hosted inference service. Alternating user and assistant messages only, last role user, max 11 messages, max 4,000 characters per message and 16,000 total, max 64 KiB JSON request; no system/tool role, arbitrary options, streaming, model downloads, external upstream or API compatibility claim. The existing output/timeout bounds and one global inference lock are unchanged. This is a small pilot contract, not a full public LLM platform.

When the upstream provides valid integer counters within our existing context/output limits, chat additionally returns `"usage":{"prompt_tokens":21,"completion_tokens":7,"total_tokens":28}` (illustrative counts only). Counts are exact upstream metadata for that response; the field is omitted if unavailable or out of bounds. No token estimate, cumulative token ledger or billing is fabricated. The optional Khmer acceptance gate and bounded output review apply equally to API chat; a blocked Khmer response does not contact the engine, or if already generated but rejected is not returned.

Status codes: 401 missing/invalid/expired/revoked credential; 422 malformed or unsupported model/messages; 415 wrong content type; 413 oversized JSON; 429 capacity/rate limit; 503 feature disabled or local engine unavailable. A disabled service does not contact Ollama or issue tokens.

## Capacity and activation requirements

30 requests/minute per request IP, additionally 10 combined model-list/usage and two chat requests/minute per approved account (all keys share the same quota) and the same shared cache-based global inference lock as WebUI. This conservative pilot does not increase the machine's Ollama limits. IP-based policy uses the application's existing trusted-proxy boundary; review actual Cloudflare/proxy behavior before activation. Account rate limits and global lock do not rely on public IP. Verify no bearer credentials in application, worker, proxy or Cloudflare logging and no shared caching for portal or API responses.

The migration adds two dedicated tables. Before a later production upgrade, preserve all existing data, APP_KEY, and private files, verify a data-only recovery copy and run additive migration on an isolated restored clone. Do not run migrate:fresh, reset, or rollback against production; for code rollback disable the API and retain developer tables. A production activation needs independent authentication, abuse/security, actual hosted load, proxy timeout, log/redaction, TLS, role and responsive English/Khmer acceptance. Existing WebUI remains independent. No changes to other vhosts, Cloudflare or the raw Ollama port.

## Deferred

Scoped/rotating project keys beyond the pilot, persistent real-token accounting, quota windows, usage charts, streaming/SDK compatibility and optional billing are further separately reviewed phases. Never fabricate token statistics or expose the upstream port.

