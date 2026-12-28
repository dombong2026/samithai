<?php

return [
    // Developer access is a separate deployment gate from the WebUI.
    'enabled' => (bool) env('SAMITH_DEVELOPER_API_ENABLED', false),
];
