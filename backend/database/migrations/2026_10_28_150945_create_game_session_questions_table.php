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
        
Schema::create('game_session_questions', function (Blueprint $table) {
    $table->id();

    $table->foreignId('game_session_id')
        ->constrained('game_sessions')
        ->cascadeOnDelete();

    $table->foreignId('game_question_id')
        ->constrained('game_questions')
        ->cascadeOnDelete();

    $table->unsignedInteger('question_order');

    $table->timestamps();

    $table->unique(
        ['game_session_id', 'game_question_id'],
        'session_question_unique'
    );

    $table->unique(
        ['game_session_id', 'question_order'],
        'session_question_order_unique'
    );
});

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('game_session_questions');
    }
};
