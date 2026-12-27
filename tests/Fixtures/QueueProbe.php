<?php

namespace Tests\Fixtures;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Cache;

final class QueueProbe implements ShouldQueue
{
    public function handle(): void
    {
        Cache::put('samith-ci-queue-handled', true, 60);
    }
}
