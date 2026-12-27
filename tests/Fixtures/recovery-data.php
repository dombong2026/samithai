<?php

// Synthetic disposable database only; never use against an actual installation.
require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use App\Models\User;
use App\Models\SupportTicket;

if (!app()->environment('testing') || config('database.default') !== 'mysql' ||
    !in_array(config('database.connections.mysql.database'), ['samith_recovery_source', 'samith_recovery_restored'], true)) {
    throw new RuntimeException('Refusing recovery fixture outside isolated CI');
}
if (in_array('--verify', $argv, true)) {
    if (User::where('email', 'recovery@example.test')->where('role','admin')->count() !== 1 ||
        SupportTicket::where('subject','Synthetic private support')->count() !== 1 ||
        DB::table('archived_records')->where('value','owner history sentinel')->count() !== 1) {
        throw new RuntimeException('Restored private records did not match');
    }
    echo "Disposable data-preservation drill passed\n";
    exit(0);
}
$user = User::factory()->create(['email'=>'recovery@example.test', 'role'=>'admin']);
SupportTicket::create(['user_id'=>$user->id, 'subject'=>'Synthetic private support', 'status'=>'open']);
Schema::create('archived_records', function (Blueprint $t): void { $t->id(); $t->string('value'); });
DB::table('archived_records')->insert(['value'=>'owner history sentinel']);
// Model a previously installed schema with these tables but without the new ledger entry.
DB::table('migrations')->where('migration','2026_12_28_000100_create_account_support_tables')->delete();
