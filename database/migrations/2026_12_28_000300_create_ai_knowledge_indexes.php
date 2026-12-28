<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_knowledge_indexes', function (Blueprint $table): void {
            $table->uuid('source_id')->primary();
            $table->foreign('source_id')->references('id')->on('ai_knowledge_sources')->cascadeOnDelete();
            $table->unsignedInteger('revision');
            $table->uuid('generation');
            $table->string('digest',64);
            $table->unsignedTinyInteger('algorithm')->default(1);
            $table->longText('vectors');
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('ai_knowledge_indexes');
    }
};
