# Samith AI site-management additions (v0.0.1)

The Web app now supports localized chat deep links: /en/c/{conversation UUID}, /km/c/{conversation UUID}, etc. Existing account and administration URLs remain stable. A conversation URL never grants access to another user's messages. The opaque identifier is not a share token.

## Admin routes and publication

- /dashboard/settings/storage — Cloudflare R2, Amazon S3, Google Cloud Storage (XML API HMAC keys).
- /dashboard/settings/captcha — Turnstile or reCAPTCHA v2 checkbox, one active provider at a time.
- /dashboard/policies, /dashboard/pages, /dashboard/posts — list, create, edit, publish immediately, unpublish as draft, archive. Published revisions are retained. Policy jurisdiction and effective date are metadata, not a publication schedule.
- /{locale}/{policies|pages|posts}/{slug} — published content. Existing /privacy remains supported; a published privacy notice for the active locale takes precedence.

Policy categories support privacy, terms, cookies, acceptable use, data rights, AI disclosure and retention. This is a publishing mechanism, not a certification of legal compliance; no legal text is auto-published. Review the content and operational practices applicable to the relevant jurisdictions.

## External services

Default for new installations: no CAPTCHA, no outbound storage requests, no data migration. Existing CAPTCHA policy and credentials are preserved on upgrade. Existing AI storage, provider credentials, models, billing controls, Cloudflare edge rules and Ollama limits are unchanged.

- Create least-privilege credentials restricted to your chosen bucket and the probe prefix. Use an AWS commercial region, a Cloudflare R2 account's S3 endpoint, or an HMAC key for GCS (not the JSON service account credential).
- Storage test writes a synthetic object to samith-ai-probes/, reads it back, then deletes it. Test operations can incur provider charges and provider-side object versioning/retention can preserve old versions. Review the bucket if cleanup fails. These settings do not transfer files or change Laravel's active filesystem disk.
- Configure CAPTCHA site and secret keys for the site's hostname. Test the challenge from the dashboard before enabling. CAPTCHA protects sign-in, registration and password-reset forms; existing rate limits remain in place. This does not change Cloudflare security. If a provider outage would prevent sign-in, an authorized host administrator can disable the application challenge via the Samith AI application's Artisan Tinker: `app(\\App\\Services\\SiteIntegrations::class)->save('captcha_policy', ['provider'=>'none'], null);`. Do not disable the site's Cloudflare protections.
- The site integrations table stores encrypted credentials using the existing Laravel APP_KEY; preserve that key in the deployment and secure recovery process. Never print keys or place them in Git.

Storage setup now uses provider cards. Open the gear to configure a provider, save, then run the card's connection test. Saved credentials are not proof of connectivity: the verified status and timestamp are stored only after an upload, matching read and successful cleanup. Changing settings invalidates the previous test. Failures report a fixed diagnostic category without exposing the credentials, signed request or provider response body. Storage save/testing uses the authenticated administrator session, CSRF protection, existing throttles and audit events; no repeated password is required. CAPTCHA now also uses provider cards with a gear configuration view and separate Test and Enable actions. It uses the authenticated administrator session, CSRF, throttles and audit recording without repeated password entry; enabling still requires a fresh valid challenge. Testing does not change the active provider. AI-provider security confirmation is unchanged.

Managed private cloud uploads and Developer API file endpoints: see [Managed cloud files](MANAGED-CLOUD-FILES.md).


## Administration refinement
- /dashboard and /dashboard/overview display database-backed aggregate counts, account and content distribution, and seven-day account activity. The administrator-only JSON endpoint is private/no-store and refreshed every 30 seconds while visible. No inference or external-service call is made for the metrics.
- Configuration gears open bounded, dismissible dialogs. Auth and security settings edit a single field at a time. A password-authenticated session authorizes sensitive settings for 15 minutes; after expiration, the user confirms once in a separate dialog. The server still checks authorization on every sensitive mutation, and a deliberately supplied incorrect current password is rejected. Password changes and API-key issuance retain separate security controls.
- Content editing uses Markdown, toolbar formatting, and an administrator-only sanitized preview. The source remains the stored format. Existing published content and versions are unchanged. The editor disallows remote image fetches in preview and disables link navigation there.
- The 17 extended policy templates are legal-review drafts only. The template action creates missing drafts and updates only exact, revision-one legacy draft matches; edited, archived and published policies are never automatically replaced. Resolve all verification markers and have appropriate legal review before publishing. No policy draft is automatically published.
- Management table actions retain existing authorization and audit controls. Read-only audit records cannot be edited or deleted. Shared flash and validation messages appear as top-right notices. Workspace progress indicators and explicit third-party inference consent remain in their existing context.
