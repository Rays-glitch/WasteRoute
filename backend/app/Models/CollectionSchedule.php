<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollectionSchedule extends Model
{
    protected $fillable = [
        'title',
        'description',
        'barangay',
        'address',
        'collection_date',
        'collection_time',
        'collector_id',
        'status',
        'created_by',
    ];

    protected function casts(): array
{
    return [
        'collection_date' => 'date',
    ];
}

    public function collector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'collector_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
