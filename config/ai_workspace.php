<?php

return [
    // Development/staging opt-in only. Never enable before independent release gates.
    'enabled' => (bool) env('SAMITH_AI_V2_ENABLED', false),
    'models' => array_values(array_unique(array_filter(array_map('trim', explode(',', (string) env('SAMITH_AI_V2_MODELS', '')))))),
];
