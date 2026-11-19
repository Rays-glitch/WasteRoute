<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollectorLocation extends Model
{
    protected $fillable = [
        'collector_id',
        'collection_schedule_id',
        'latitude',
        'longitude',
        'accuracy',
        'is_active',
        'last_updated_at',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'accuracy' => 'integer',
            'is_active' => 'boolean',
            'last_updated_at' => 'datetime',
        ];
    }

    public function collector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'collector_id');
    }

    public function collectionSchedule(): BelongsTo
    {
        return $this->belongsTo(CollectionSchedule::class);
    }
}
