<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GameQuestion extends Model
{
    protected $fillable = [
        'waste_category_id',
        'question',
        'waste_item',
        'image',
        'explanation',
        'difficulty',
        'points',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'points' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function wasteCategory(): BelongsTo
    {
        return $this->belongsTo(
            WasteCategory::class,
            'waste_category_id'
        );
    }
}