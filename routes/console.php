<?php

use Illuminate\Support\Facades\Artisan;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

Artisan::command('samith:create-admin {email} {--name=Administrator}', function () {
    $email = strtolower(trim($this->argument('email')));
    if (! filter_var($email, FILTER_VALIDATE_EMAIL) || User::query()->where('email', $email)->exists() || User::query()->exists()) {
        $this->error('Initial admin setup requires a valid email and a new, empty user table.');
        return 1;
    }
    $password = $this->secret('New administrator password (at least 12 characters, letters and numbers)');
    if (! is_string($password) || strlen($password)<12 || ! preg_match('/[A-Za-z]/',$password) || ! preg_match('/[0-9]/',$password)) {
        $this->error('Password requirements were not met. No account created.');
        return 1;
    }
    DB::transaction(function () use ($email,$password) {
        $user = new User(['name'=>$this->option('name'), 'email'=>$email,'password'=>Hash::make($password)]);
        $user->role='admin';
        $user->save();
    });
    $this->info('Initial administrator created.');
    return 0;
})->purpose('Create the first administrator on a new empty database');

Artisan::command('samith:preflight {--document-root= : Actual vhost public path supplied by operator} {--expected-url=https://samithai.com : Expected HTTPS origin} {--expected-sha= : Exact verified release commit} {--restored-clone : Confirm the configured database is an isolated restored clone}', function () {
    $checks = app(\App\Support\ReleasePreflight::class)->inspect(
        $this->option('document-root'),
        (string) $this->option('expected-url'),
        $this->option('expected-sha'),
        (bool) $this->option('restored-clone'),
    );
    $rows = [];
    foreach ($checks as $label => $passed) {
        $rows[] = [$label, $passed === null ? 'NOT CHECKED' : ($passed ? 'PASS' : 'FAIL')];
    }
    $this->table(['Check', 'Result'], $rows);
    $this->line('Read-only CLI checks. Values, secrets and record contents are not displayed.');
    $this->line('The supplied root, commit and clone status are operator assertions; this does not inspect the active vhost or confirm backup/restore, FPM permissions, encryption key identity, TLS, worker policies, or production acceptance.');
    if (in_array(false, $checks, true)) {
        $this->error('Preflight incomplete: resolve failed checks on the isolated candidate; do not migrate or deploy automatically.');
        return 1;
    }
    if (in_array(null, $checks, true)) {
        $this->warn('Preflight incomplete: one or more checks not requested.');
        return 2;
    }
    $this->info('Requested CLI checks passed; manual release gates still apply.');
    return 0;
})->purpose('Inspect a staged Web release and optional restored database clone without modifying data');
