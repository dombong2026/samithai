<?php

return [
    // Public, official project links only. Unconfigured social networks are not rendered.
    'social_links' => [
        'github' => ['name'=>'GitHub','url'=>env('SAMITH_SOCIAL_GITHUB_URL','https://github.com/dombong2026/samithai')],
        'facebook' => ['name'=>'Facebook','url'=>env('SAMITH_SOCIAL_FACEBOOK_URL')],
        'instagram' => ['name'=>'Instagram','url'=>env('SAMITH_SOCIAL_INSTAGRAM_URL')],
        'linkedin' => ['name'=>'LinkedIn','url'=>env('SAMITH_SOCIAL_LINKEDIN_URL')],
        'youtube' => ['name'=>'YouTube','url'=>env('SAMITH_SOCIAL_YOUTUBE_URL')],
        'x' => ['name'=>'X','url'=>env('SAMITH_SOCIAL_X_URL')],
        'telegram' => ['name'=>'Telegram','url'=>env('SAMITH_SOCIAL_TELEGRAM_URL')],
        'tiktok' => ['name'=>'TikTok','url'=>env('SAMITH_SOCIAL_TIKTOK_URL')],
    ],
];
