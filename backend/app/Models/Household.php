<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Household extends Model
{
    protected $fillable = [
        'user_id',
        'address',
        'barangay',
        'household_size',
        'latitude',
        'longitude',
        'xp',
        'eco_points',
        'level',
    ];

    protected function casts(): array
    {
        return [
            'household_size' => 'integer',
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'xp' => 'integer',
            'eco_points' => 'integer',
            'level' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function wasteReports(): HasMany
    {
        return $this->hasMany(WasteReport::class);
    }

    public function gameSessions(): HasMany
    {
        return $this->hasMany(GameSession::class, 'household_id', 'user_id');
    }
}
