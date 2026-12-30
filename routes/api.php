<?php

use App\Http\Controllers\DeveloperApiController;
use App\Http\Middleware\DeveloperApiAuth;
use Illuminate\Support\Facades\Route;

Route::name('developer.api.')->middleware(['throttle:30,1,developer-ip', DeveloperApiAuth::class])->group(function (): void {
    Route::get('/models', [DeveloperApiController::class, 'models'])->name('models');
    Route::get('/providers', [DeveloperApiController::class, 'providers'])->name('providers');
    Route::get('/usage', [DeveloperApiController::class, 'usage'])->name('usage');
    Route::get('/tasks', [DeveloperApiController::class, 'tasks'])->name('tasks');
    Route::post('/chat', [DeveloperApiController::class, 'chat'])->name('chat');
});
