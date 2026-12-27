<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasTable('support_tickets')) {
            Schema::create('support_tickets', function (Blueprint $t) {
                $t->id(); $t->foreignId('user_id')->constrained()->restrictOnDelete();
                $t->string('subject', 160); $t->string('status', 15)->default('open')->index();
                $t->timestamps(); $t->index(['user_id', 'created_at']);
            });
        }
        if (! Schema::hasTable('support_messages')) {
            Schema::create('support_messages', function (Blueprint $t) {
                $t->id(); $t->foreignId('support_ticket_id')->constrained()->cascadeOnDelete();
                $t->foreignId('user_id')->constrained()->restrictOnDelete();
                $t->text('body'); $t->timestamps();
            });
        }
        if (! Schema::hasTable('audit_events')) {
            Schema::create('audit_events', function (Blueprint $t) {
                $t->id(); $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
                $t->string('action', 100); $t->string('subject_type', 80)->nullable();
                $t->unsignedBigInteger('subject_id')->nullable(); $t->string('ip_hash', 64)->nullable();
                $t->json('details')->nullable(); $t->timestamp('created_at')->useCurrent();
                $t->index(['action', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        // Existing installations may own these tables; never drop historical records.
    }
};
