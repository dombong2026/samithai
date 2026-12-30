<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('contact_messages')) {
            Schema::create('contact_messages', function (Blueprint $table): void {
                $table->id();
                $table->text('name');
                $table->text('email');
                $table->text('subject');
                $table->text('body');
                $table->string('status', 12)->default('new')->index();
                $table->timestamps();
                $table->index(['status','created_at']);
            });
        }
    }

    public function down(): void
    {
        // Preserve received messages during a code rollback.
    }
};
