<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // All remote providers are opt-in; verify that the account cannot incur charges.
    'free_ai_router_enabled' => (bool) env('FREE_AI_ROUTER_ENABLED', false),
    'free_ai_providers' => [
        'google_ai_studio' => [
            'url' => 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
            'key' => env('GEMINI_API_KEY'),
            'model' => env('GEMINI_MODEL', 'gemma-4-31b-it'),
            'label' => 'Google AI (Gemma)',
            'free_verified' => (bool) env('GEMINI_FREE_ONLY_VERIFIED', false),
        ],
        'groq' => [
            'url' => 'https://api.groq.com/openai/v1/chat/completions',
            'key' => env('GROQ_API_KEY'),
            'model' => env('GROQ_MODEL', 'openai/gpt-oss-120b'),
            'label' => 'Groq (GPT-OSS)',
            'free_verified' => (bool) env('GROQ_FREE_ONLY_VERIFIED', false),
        ],
        'openrouter' => [
            'url' => 'https://openrouter.ai/api/v1/chat/completions',
            'key' => env('OPENROUTER_API_KEY'),
            'model' => env('OPENROUTER_MODEL', 'openrouter/free'),
            'label' => 'OpenRouter (Free)',
            'free_verified' => (bool) env('OPENROUTER_FREE_ONLY_VERIFIED', false),
        ],
        'cloudflare' => [
            'url' => env('CLOUDFLARE_AI_URL'),
            'key' => env('CLOUDFLARE_API_TOKEN'),
            'model' => env('CLOUDFLARE_MODEL', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'),
            'label' => 'Cloudflare Workers AI',
            'free_verified' => (bool) env('CLOUDFLARE_FREE_ONLY_VERIFIED', false),
        ],
        'private_server' => [
            'url' => env('OLLAMA_API_URL', 'http://127.0.0.1:11434'),
            'key' => env('OLLAMA_API_KEY', 'ollama'),
            'model' => env('OLLAMA_MODEL', 'qwen2.5:0.5b'),
            'label' => 'Private Server Engine',
            'enabled' => (bool) env('PRIVATE_ENGINE_ENABLED', false),
        ],
    ],

];
