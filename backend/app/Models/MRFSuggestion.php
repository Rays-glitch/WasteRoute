<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MRFSuggestion extends Model
{
    protected $table = 'mrf_suggestions';

    protected $fillable = [
        'household_id', 'name', 'barangay', 'address', 'latitude', 'longitude',
        'description', 'status', 'reviewed_by', 'mrf_id', 'points_awarded', 'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'points_awarded' => 'integer',
            'reviewed_at' => 'datetime',
        ];
    }

    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    public function mrf(): BelongsTo
    {
        return $this->belongsTo(MRF::class);
    }
}
