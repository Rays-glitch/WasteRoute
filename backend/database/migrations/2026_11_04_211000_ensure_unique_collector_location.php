<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $index = 'collector_location_collector_unique';
        if (! Schema::hasIndex('collector_locations', $index, 'unique')) {
            Schema::table('collector_locations', function (Blueprint $table) use ($index): void {
                $table->unique('collector_id', $index);
            });
        }
    }

    public function down(): void
    {
        Schema::table('collector_locations', function (Blueprint $table): void {
            $table->dropUnique('collector_location_collector_unique');
        });
    }
};
