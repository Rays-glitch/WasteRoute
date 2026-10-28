<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GameQuestion;
use Illuminate\Http\JsonResponse;
use App\Models\GameSession;
use Illuminate\Http\Request;
use App\Models\GameAnswer;
use Illuminate\Support\Facades\DB;

class GameController extends Controller
{
    public function questions(): JsonResponse
    {
        $questions = GameQuestion::with('wasteCategory:id,name,slug,bin_color,icon')
            ->where('is_active', true)
            ->inRandomOrder()
            ->get()
            ->map(function ($question) {
                return [
                    'id' => $question->id,
                    'question' => $question->question,
                    'waste_item' => $question->waste_item,
                    'image' => $question->image,
                    'difficulty' => $question->difficulty,
                    'points' => $question->points,
                    'category' => [
                        'id' => $question->wasteCategory->id,
                        'name' => $question->wasteCategory->name,
                        'slug' => $question->wasteCategory->slug,
                        'bin_color' => $question->wasteCategory->bin_color,
                        'icon' => $question->wasteCategory->icon,
                    ],
                ];
            });

        return response()->json([
            'message' => 'Game questions retrieved successfully.',
            'data' => $questions,
        ]);
    }
    
public function start(Request $request): JsonResponse
{
    $user = $request->user();

    $session = GameSession::create([
        'household_id' => $user->id,
        'total_questions' => GameQuestion::where('is_active', true)->count(),
        'correct_answers' => 0,
        'total_points' => 0,
        'status' => 'in_progress',
        'started_at' => now(),
    ]);

    return response()->json([
        'message' => 'Game session started successfully.',
        'data' => $session,
    ], 201);
}

public function submitAnswer(Request $request): JsonResponse
{
    $validated = $request->validate([
        'game_session_id' => 'required|integer|exists:game_sessions,id',
        'game_question_id' => 'required|integer|exists:game_questions,id',
        'selected_category_id' => 'required|integer|exists:waste_categories,id',
    ]);

    $user = $request->user();

    $session = GameSession::where('id', $validated['game_session_id'])
        ->where('household_id', $user->id)
        ->where('status', 'in_progress')
        ->firstOrFail();

    $question = GameQuestion::where('id', $validated['game_question_id'])
        ->where('is_active', true)
        ->firstOrFail();

    $correct = $question->waste_category_id
        === (int) $validated['selected_category_id'];

    $points = $correct ? $question->points : 0;

    $answer = DB::transaction(function () use (
        $session,
        $question,
        $validated,
        $correct,
        $points
    ) {
        $answer = GameAnswer::create([
            'game_session_id' => $session->id,
            'game_question_id' => $question->id,
            'selected_category_id' => $validated['selected_category_id'],
            'is_correct' => $correct,
            'points_earned' => $points,
            'answered_at' => now(),
        ]);

        $session->increment('total_questions');
        
        if ($correct) {
            $session->increment('correct_answers');
            $session->increment('total_points', $points);
        }

        return $answer;
    });

    return response()->json([
        'message' => 'Answer submitted successfully.',
        'data' => [
            'is_correct' => $answer->is_correct,
            'points_earned' => $answer->points_earned,
            'explanation' => $question->explanation,
            'total_points' => $session->fresh()->total_points,
        ],
    ]);
}


}
