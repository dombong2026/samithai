<?php
return [
    'title'=>'AI engines', 'settings'=>'Provider settings', 'intro'=>'Configure separate free and paid credentials. Local Ollama settings remain managed on the server.',
    'routing'=>'External AI routing', 'paid'=>'Paid AI', 'free'=>'Free AI', 'on'=>'Enabled', 'off'=>'Disabled', 'free_only'=>'Free only',
    'mixed_auto'=>'Free + paid', 'daily_limit'=>'Maximum paid attempts per day (UTC)', 'used_today'=>'Paid attempts today: :used / :limit',
    'cap_notice'=>'This is an attempt limit, not a currency spending cap. Set separate hard billing limits with the provider where supported. Disabling paid AI blocks new paid attempts; an already-started request can still be billed.',
    'billing_ack'=>'I have checked provider billing, disabled unwanted automatic recharge and understand that paid requests may incur charges.',
    'free_notice'=>'Use verified free-only accounts or credentials with billing disabled. Free quotas are not guaranteed; exhausted providers are skipped.',
    'paid_notice'=>'Paid engines are available only when globally enabled, configured, verified and explicitly selected. Free-only requests never use them.',
    'key_saved'=>'Key configured', 'no_key'=>'No key', 'api_key'=>'API key', 'keep_key'=>'Leave blank to keep the existing key',
    'env_key'=>'Existing key comes from server configuration. Saving creates an encrypted dashboard override.',
    'clear_key'=>'Remove stored credential (disable the provider first)', 'model'=>'Model', 'account_id'=>'Cloudflare account ID',
    'verified'=>'Account and billing settings checked', 'no'=>'No', 'yes'=>'Yes', 'status'=>'Provider status', 'save'=>'Save settings',
    'saved'=>'AI provider settings saved.', 'paid_confirmation'=>'Enable routing, set a positive daily paid limit and confirm billing settings.',
    'replace_or_clear'=>'Replace or clear the API key, not both.', 'distinct_keys'=>'Use separate credentials for free and paid slots.',
    'verify_before_enable'=>'A valid key and billing verification are required before enabling this provider.',
    'paid_unavailable'=>'Paid AI is disabled or requires explicit external and paid consent.',
    'paid_consent'=>'This turn may send your prompt, recent conversation context and relevant excerpts to an external AI provider and incur API charges. Continue?',
];
