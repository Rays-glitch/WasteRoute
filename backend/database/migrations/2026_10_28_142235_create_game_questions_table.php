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
    Schema::create('game_questions', function (Blueprint $table) {
        $table->id();

        $table->foreignId('waste_category_id')
            ->constrained('waste_categories')
            ->cascadeOnDelete();

        $table->string('question');
        $table->string('waste_item');
        $table->string('image')->nullable();
        $table->text('explanation')->nullable();

        $table->enum('difficulty', [
            'easy',
            'medium',
            'hard',
        ])->default('easy');

        $table->integer('points')->default(10);
        $table->boolean('is_active')->default(true);

        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('game_questions');
    }
};
