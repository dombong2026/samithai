<?php

// Fixed server-owned destinations and reviewed model selections. No arbitrary
// admin-supplied URLs, request parameters or provider plugins.
return [
    'slots' => [
        'google_ai_studio' => ['label' => 'Google AI Studio', 'url' => 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', 'models' => ['gemma-4-31b-it', 'gemma-4-26b-a4b-it', 'gemma-4-e4b-it', 'gemma-4-e2b-it'], 'tier' => 'free'],
        'groq' => ['label' => 'Groq', 'url' => 'https://api.groq.com/openai/v1/chat/completions', 'models' => ['openai/gpt-oss-120b'], 'tier' => 'free'],
        'openrouter' => ['label' => 'OpenRouter', 'url' => 'https://openrouter.ai/api/v1/chat/completions', 'models' => ['openrouter/free'], 'tier' => 'free'],
        'cloudflare' => ['label' => 'Cloudflare Workers AI', 'url' => null, 'models' => ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/google/gemma-4-26b-a4b-it'], 'tier' => 'free', 'account' => true],
        'google_ai_studio_paid' => ['label' => 'Google Gemini', 'url' => 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', 'models' => ['gemini-helium', 'gemini-4-neon'], 'tier' => 'paid'],
        'groq_paid' => ['label' => 'Groq', 'url' => 'https://api.groq.com/openai/v1/chat/completions', 'models' => ['openai/gpt-oss-120b'], 'tier' => 'paid'],
        'openrouter_paid' => ['label' => 'OpenRouter', 'url' => 'https://openrouter.ai/api/v1/chat/completions', 'models' => ['openai/gpt-oss-120b'], 'tier' => 'paid'],
        'cloudflare_paid' => ['label' => 'Cloudflare Workers AI', 'url' => null, 'models' => ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/google/gemma-4-26b-a4b-it'], 'tier' => 'paid', 'account' => true],
        'openai_paid' => ['label' => 'OpenAI', 'url' => 'https://api.openai.com/v1/chat/completions', 'models' => ['gpt-6.1-terra'], 'tier' => 'paid'],
    ],
];
