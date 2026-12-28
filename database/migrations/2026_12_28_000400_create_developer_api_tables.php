<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('developer_accounts', function (Blueprint $table): void {
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->string('status', 16)->default('requested')->index();
            $table->timestamps();
        });
        Schema::create('developer_api_tokens', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('label', 80);
            $table->string('prefix', 12);
            $table->char('token_hash', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamp('revoked_at')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->unsignedBigInteger('request_count')->default(0);
            $table->timestamps();
            $table->index(['user_id', 'revoked_at', 'expires_at'], 'developer_tokens_owner_state');
        });
    }

    public function down(): void
    {
        // Disable the feature and retain developer records on rollback.
        // Existing user and developer data must not be destructively removed.
    }
};
