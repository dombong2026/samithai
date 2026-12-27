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
