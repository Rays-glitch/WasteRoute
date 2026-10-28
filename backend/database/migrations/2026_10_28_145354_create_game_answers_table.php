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
        
Schema::create('game_answers', function (Blueprint $table) {
    $table->id();

    $table->foreignId('game_session_id')
        ->constrained('game_sessions')
        ->cascadeOnDelete();

    $table->foreignId('game_question_id')
        ->constrained('game_questions')
        ->cascadeOnDelete();

    $table->foreignId('selected_category_id')
        ->nullable()
        ->constrained('waste_categories')
        ->nullOnDelete();

    $table->boolean('is_correct')->default(false);
    $table->integer('points_earned')->default(0);

    $table->timestamp('answered_at')->nullable();

    $table->timestamps();

    $table->unique(
        ['game_session_id', 'game_question_id'],
        'game_answers_session_question_unique'
    );
});

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('game_answers');
    }
};
