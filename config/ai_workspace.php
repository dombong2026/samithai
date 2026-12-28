<?php

return [
    // Development/staging opt-in only. Never enable before independent release gates.
    'index_enabled' => (bool) env('SAMITH_AI_V2_INDEX_ENABLED', false),
    'semantic_enabled' => (bool) env('SAMITH_AI_V2_SEMANTIC_ENABLED', false),
    'enabled' => (bool) env('SAMITH_AI_V2_ENABLED', false),
    'models' => array_values(array_unique(array_filter(array_map('trim', explode(',', (string) env('SAMITH_AI_V2_MODELS', '')))))),
];
