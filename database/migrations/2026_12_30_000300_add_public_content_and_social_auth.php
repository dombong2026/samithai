<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('site_contents', function (Blueprint $table) {
            $table->string('post_category',100)->nullable();
            $table->string('author_name',100)->nullable();
            $table->string('featured_media',190)->nullable();
        });
        Schema::create('site_post_feedback', function (Blueprint $table) {
            $table->id();
            $table->foreignId('content_id')->constrained('site_contents')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->boolean('helpful');
            $table->string('note',1000)->nullable();
            $table->timestamps();
            $table->unique(['content_id','user_id']);
        });
        Schema::create('social_identities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('provider',30);
            $table->string('subject',191);
            $table->timestamps();
            $table->unique(['provider','subject']);
            $table->unique(['user_id','provider']);
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('social_identities');
        Schema::dropIfExists('site_post_feedback');
        Schema::table('site_contents', fn (Blueprint $table) => $table->dropColumn(['post_category','author_name','featured_media']));
    }
};
