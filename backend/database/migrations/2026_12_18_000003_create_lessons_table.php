<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('topic_id')->constrained('topics')->restrictOnDelete();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->text('description')->nullable();
            $table->string('thumbnail', 255)->nullable();
            $table->json('objectives')->nullable()->comment('["Mục tiêu 1", ...]');
            $table->json('theory_content')->nullable()->comment('[{heading, body}]');
            $table->json('tools_materials')->nullable()->comment('["Dụng cụ 1", ...]');
            $table->json('activities')->nullable()->comment('[{title, description, simulation_key}]');
            $table->boolean('is_published')->default(false);
            $table->unsignedInteger('order_index')->default(0);
            $table->timestamps();

            $table->index(['topic_id', 'order_index']);
            $table->index(['topic_id', 'is_published']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
