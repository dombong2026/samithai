<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('managed_cloud_files', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            // Keep the remote cleanup record even if its original account is deleted.
            $table->unsignedBigInteger('user_id')->index();
            $table->string('provider', 16)->index();
            $table->string('location', 64);
            $table->string('name', 180);
            $table->unsignedInteger('bytes');
            $table->string('sha256', 64);
            $table->string('state', 24);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('managed_cloud_files');
    }
};
