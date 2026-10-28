<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GameSessionQuestion extends Model
{
    protected $fillable = [
        'game_session_id',
        'game_question_id',
        'question_order',
    ];

    protected function casts(): array
    {
        return [
            'question_order' => 'integer',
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
}
