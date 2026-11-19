<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('game_answers', function (Blueprint $table): void {
            $table->string('selected_bin', 32)->nullable()->after('selected_category_id');
        });
    }

    public function down(): void
    {
        Schema::table('game_answers', function (Blueprint $table): void {
            $table->dropColumn('selected_bin');
        });
    }
};
