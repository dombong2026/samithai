<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('site_contents', function (Blueprint $table): void {
            $table->id();
            $table->string('kind', 16);
            $table->string('locale', 8);
            $table->string('slug', 120);
            $table->string('title', 200);
            $table->longText('body');
            $table->string('summary', 500)->nullable();
            $table->string('category', 32)->nullable();
            $table->string('jurisdiction', 120)->nullable();
            $table->date('effective_date')->nullable();
            $table->string('status', 16)->default('draft');
            $table->unsignedInteger('revision')->default(0);
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->unique(['kind', 'locale', 'slug']);
            $table->index(['kind', 'locale', 'status', 'published_at']);
        });
        Schema::create('site_content_versions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('content_id')->constrained('site_contents')->cascadeOnDelete();
            $table->unsignedInteger('revision');
            $table->json('snapshot');
            $table->timestamp('created_at');
            $table->unique(['content_id','revision']);
        });
        Schema::create('site_integration_settings', function (Blueprint $table): void {
            $table->string('slot', 32)->primary();
            $table->json('settings');
            $table->text('credential')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('site_integration_settings');
        Schema::dropIfExists('site_content_versions');
        Schema::dropIfExists('site_contents');
    }
};
