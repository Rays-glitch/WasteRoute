<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('collector_locations')) {
            Schema::create('collector_locations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('collector_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('collection_schedule_id')->constrained()->cascadeOnDelete();
                $table->decimal('latitude', 10, 7);
                $table->decimal('longitude', 10, 7);
                $table->unsignedSmallInteger('accuracy')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamp('last_updated_at');
                $table->timestamps();
            });
        }

        $index = 'collector_loc_sched_active_updated_idx';
        if (! Schema::hasIndex('collector_locations', $index)) {
            Schema::table('collector_locations', function (Blueprint $table) use ($index): void {
                $table->index(['collection_schedule_id', 'is_active', 'last_updated_at'], $index);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('collector_locations');
    }
};
