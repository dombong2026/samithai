<?php
// Explicit CI-only local fixture, never invoke this in an installation.
if (PHP_SAPI !== 'cli' || getenv('SAMITH_BROWSER_FIXTURE') !== '1' || getenv('CI') !== 'true') {
    exit(1);
}
require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$expected = realpath(database_path('database.sqlite'));
if ($expected === false || $app->environment() !== 'local' || config('database.default') !== 'sqlite' ||
    realpath((string) config('database.connections.sqlite.database')) !== $expected) {
    exit(1);
}
$user = \App\Models\User::factory()->create([
    'name' => 'Browser fixture administrator',
    'email' => 'premium-panel-admin@example.test',
    'password' => 'FixtureAdminPassword12345',
]);
$user->forceFill(['role' => 'admin'])->save();
