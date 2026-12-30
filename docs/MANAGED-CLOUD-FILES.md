# Managed cloud files — Web v0.0.1

The Admin Dashboard → Settings → Cloud storage → Cloud files page manages
new private objects in a verified R2, S3 or Google Cloud Storage connection.
Existing conversations, knowledge files and application uploads remain local.
The application never enumerates or deletes unrelated bucket objects.

Use restricted read/write/delete credentials on the application-owned
`samith-ai-files/` prefix (and `samith-ai-probes/` for connection tests).
Storage may incur provider operation and data-transfer charges.
Never make a bucket public for this feature.

A new additive migration records object metadata and ownership. Uploads
reserve a UUID before transfer; failed uploads retain a cleanup record when
remote deletion cannot be confirmed. Downloads are authenticated,
attachment-only and checked against the stored SHA-256 and byte count.
A destination or credential removal is blocked while files remain in it.
Credential rotation at the same destination is supported; retest afterwards.

Default quotas: 5 MiB per file, 20 objects per owner, 100 total (including
pending cleanup). These are application bounds, not a provider spending cap.
Allowed types: PDF, plain text, CSV, Markdown, PNG, JPEG, WebP.
There is no automatic attachment to a conversation, file indexing, migration,
or public sharing. Administrators can manage all recorded files.

## Developer API
With an approved bearer token:
- GET /api/v1/capabilities — upload availability, limits, account usage
- GET /api/v1/files — paginated owned files
- POST /api/v1/files — multipart form field `file`; HTTP 201
- GET /api/v1/files/{id} — metadata
- GET /api/v1/files/{id}/download — verified private attachment
- DELETE /api/v1/files/{id} — HTTP 204 after confirmed object deletion

Developer uploads default to off until admin chooses a verified provider.
Existing owned files remain manageable when new uploads are disabled.
Existing per-account and IP API rate limits still apply. API tokens and
credentials are never returned by file endpoints.

## Production acceptance
Back up new AI-only data and verify an independent restore before deployment.
Rehearse the additive migration on an isolated database. Actual provider
acceptance requires an administrator to explicitly test a synthetic upload,
download and delete on a scoped bucket. Do not enable developer uploads
or change active CAPTCHA during deployment. Keep the current APP_KEY.

If the feature is rolled back after files have been uploaded, retain the
metadata table and credentials; do not roll back the migration or remote
objects will lose their management records.
