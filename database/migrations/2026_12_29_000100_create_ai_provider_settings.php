<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('ai_provider_settings', function (Blueprint $table): void {
            $table->string('slot', 40)->primary();
            $table->boolean('enabled')->default(false);
            $table->boolean('verified')->default(false);
            $table->text('credential')->nullable();
            $table->string('model', 150)->nullable();
            $table->string('account_id', 32)->nullable();
            $table->boolean('paid_enabled')->default(false);
            $table->unsignedInteger('daily_paid_limit')->default(0);
            $table->date('budget_date')->nullable();
            $table->unsignedInteger('budget_used')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_provider_settings');
    }
};
