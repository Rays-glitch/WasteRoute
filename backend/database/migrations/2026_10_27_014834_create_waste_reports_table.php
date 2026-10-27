<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('waste_reports', function (Blueprint $table) {
            $table->id();

            
            $table->foreignId('household_id')
                ->constrained('households')
                ->cascadeOnDelete();

            
            $table->string('waste_type', 50);
            $table->decimal('quantity_kg', 8, 2);
            $table->text('description')->nullable();

            // Review ng MENRO
            $table->string('status', 20)->default('pending');
            $table->text('menro_remarks')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('waste_reports');
    }
};
