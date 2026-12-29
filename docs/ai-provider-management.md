# Free and paid provider management
Admin: /dashboard/ai-providers. Existing local Ollama settings and limits remain server-owned.
The additive ai_provider_settings migration stores encrypted credentials with Laravel APP_KEY;
keep APP_KEY with the protected recovery bundle. Never send keys to a browser or log them.
Use genuinely free-only accounts/projects with billing disabled for free slots. Separate
credentials are required for paid slots. A free account attestation is not a provider-side
billing guarantee, so verify account tier and billing on the provider console.
External routing and paid routing can be switched off independently. Paid defaults off,
with zero reserved attempts. Configure paid credentials, verify billing, set a positive daily
attempt cap (UTC), confirm current password and explicitly enable paid before it is available.
Each paid attempt is reserved transactionally before sending; unsuccessful calls count too.
Edits don't reset the counter. This is not a dollar cap: configure provider-side billing
limits and disable recharge where available. A request already started may still incur charges.
Existing free environment configuration is respected unless overridden in the dashboard.
The free-only mode never calls paid slots. Mixed mode prefers the configured free engines,
then permitted private fallback, then paid. Explicit paid choices prioritize that provider.
Every external turn requires consent; mixed/paid turns additionally require allow_paid.
Developer API accepts provider=auto or auto_mixed (or an allowed named slot),
allow_external=true and, only for mixed/paid, allow_paid=true. Existing token scope,
rate limits, context constraints, and usage recording remain in force. Provider availability
returns safe tier, model, and label metadata, not credentials.
Free ChatGPT is not a free OpenAI API account; use the official API with a separate key,
billing and any applicable credits. Do not use browser sessions, cookies or unofficial proxies.
Run all web CI, confirm backup integrity, restore off-host and rehearse an isolated copy
before deployment. No paid provider may be tested with actual credentials until authorized.
