<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GameAnswer extends Model
{
    protected $fillable = [
        'game_session_id',
        'game_question_id',
        'selected_category_id',
        'selected_bin',
        'is_correct',
        'points_earned',
        'answered_at',
    ];

    protected function casts(): array
    {
        return [
            'is_correct' => 'boolean',
            'points_earned' => 'integer',
            'answered_at' => 'datetime',
        ];
    }

    public function gameSession(): BelongsTo
    {
        return $this->belongsTo(GameSession::class);
    }

    public function gameQuestion(): BelongsTo
    {
        return $this->belongsTo(GameQuestion::class);
    }

    public function selectedCategory(): BelongsTo
    {
        return $this->belongsTo(
            WasteCategory::class,
            'selected_category_id'
        );
    }
}
