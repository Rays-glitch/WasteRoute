<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MRF extends Model
{
    protected $table = 'mrfs';

    protected $fillable = [
        'name',
        'barangay',
        'address',
        'latitude',
        'longitude',
        'contact_person',
        'contact_number',
        'description',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}