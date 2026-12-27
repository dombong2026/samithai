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
if (in_array('--inventory', $argv, true)) {
    // Canonicalize structural metadata and row digests, rather than comparing
    // transport-format SQL which can change when restored into another schema.
    $tables = DB::select("SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME");
    $inventory = [];
    foreach ($tables as $table) {
        $name = $table->name;
        if (!preg_match('/^[a-zA-Z0-9_]+$/D', $name)) throw new RuntimeException('Unexpected fixture table name');
        $definition = array_values((array) DB::selectOne('SHOW CREATE TABLE `'.$name.'`'))[1];
        $definition = preg_replace('/ AUTO_INCREMENT=\d+/', '', $definition);
        $records = DB::table($name);
        if ($name === 'migrations' && in_array('--after-migration', $argv, true)) {
            if (DB::table('migrations')->where('migration','2026_12_28_000100_create_account_support_tables')->count() !== 1) {
                throw new RuntimeException('Expected exactly one new migration ledger entry');
            }
            $records->where('migration','!=','2026_12_28_000100_create_account_support_tables');
        }
        $rows = $records->get()->map(static fn ($row) => hash('sha256',json_encode((array) $row, JSON_THROW_ON_ERROR)))->all();
        sort($rows, SORT_STRING);
        $inventory[$name] = ['schema_sha256'=>hash('sha256',$definition),'count'=>count($rows),'rows_sha256'=>hash('sha256',implode("\n",$rows))];
    }
    echo json_encode($inventory, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT)."\n";
    exit(0);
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
