<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WasteReport extends Model
{
    protected $fillable = [
        'household_id',
        'waste_type',
        'quantity_kg',
        'description',
        'latitude',
        'longitude',
        'status',
        'menro_remarks',
    ];

    protected function casts(): array
    {
        return [
            'quantity_kg' => 'decimal:2',
            'latitude' => 'float',
            'longitude' => 'float',
        ];
    }

    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }
}
