<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GameQuestion;

use App\Models\GameSession;
use App\Models\GameSessionQuestion;
use App\Models\GameAnswer;
use App\Models\WasteCategory;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class GameController extends Controller
{
    public function questions(Request $request): JsonResponse
{
    $validated = $request->validate([
        'game_session_id' => 'required|integer|exists:game_sessions,id',
    ]);

    $user = $request->user();

    $session = GameSession::where('id', $validated['game_session_id'])
        ->where('household_id', $user->id)
        ->firstOrFail();

    $categories = WasteCategory::where('is_active', true)
        ->get(['id', 'name', 'slug', 'bin_color', 'icon']);

    $questions = $session->sessionQuestions()
        ->with('gameQuestion.wasteCategory')
        ->get()
        ->map(function ($sessionQuestion) use ($categories) {
            $question = $sessionQuestion->gameQuestion;

            return [
                'id' => $question->id,
                'question_order' => $sessionQuestion->question_order,
                'question' => $question->question,
                'waste_item' => $question->waste_item,
                'image' => $question->image,
                'difficulty' => $question->difficulty,
                'points' => $question->points,
                'categories' => $categories,
            ];
        });

    return response()->json([
        'message' => 'Game questions retrieved successfully.',
        'data' => [
            'game_session_id' => $session->id,
            'total_questions' => $session->total_questions,
            'questions' => $questions,
        ],
    ]);
}

public function start(Request $request): JsonResponse
{
    $user = $request->user();

    $questions = GameQuestion::where('is_active', true)
        ->inRandomOrder()
        ->get();

    if ($questions->isEmpty()) {
        return response()->json([
            'message' => 'No active game questions available.',
        ], 404);
    }

    $session = DB::transaction(function () use ($user, $questions) {
        $session = GameSession::create([
            'household_id' => $user->id,
            'total_questions' => $questions->count(),
            'correct_answers' => 0,
            'total_points' => 0,
            'status' => 'in_progress',
            'started_at' => now(),
        ]);

        foreach ($questions as $index => $question) {
            GameSessionQuestion::create([
                'game_session_id' => $session->id,
                'game_question_id' => $question->id,
                'question_order' => $index + 1,
            ]);
        }

        return $session;
    });

    return response()->json([
        'message' => 'Game session started successfully.',
        'data' => [
            'id' => $session->id,
            'total_questions' => $questions->count(),
            'status' => $session->status,
            'started_at' => $session->started_at,
            'questions' => $questions->map(function ($question, $index) {
                return [
                    'id' => $question->id,
                    'question_order' => $index + 1,
                    'question' => $question->question,
                    'waste_item' => $question->waste_item,
                    'image' => $question->image,
                    'difficulty' => $question->difficulty,
                    'points' => $question->points,
                    'categories' => WasteCategory::where('is_active', true)
                        ->get(['id', 'name', 'slug', 'bin_color', 'icon']),
                ];
            }),
        ],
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

    $sessionQuestion = GameSessionQuestion::where(
        'game_session_id',
        $session->id
    )
        ->where('game_question_id', $validated['game_question_id'])
        ->firstOrFail();

    $question = GameQuestion::where('id', $sessionQuestion->game_question_id)
        ->where('is_active', true)
        ->firstOrFail();

    $alreadyAnswered = GameAnswer::where('game_session_id', $session->id)
        ->where('game_question_id', $question->id)
        ->exists();

    if ($alreadyAnswered) {
        return response()->json([
            'message' => 'This question has already been answered.',
        ], 409);
    }

    $correct = (int) $question->waste_category_id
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

        $session->increment('correct_answers', $correct ? 1 : 0);
        $session->increment('total_points', $points);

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
public function finish(Request $request): JsonResponse
{
    $validated = $request->validate([
        'game_session_id' => 'required|integer|exists:game_sessions,id',
    ]);

    $user = $request->user();

    $session = GameSession::where('id', $validated['game_session_id'])
        ->where('household_id', $user->id)
        ->where('status', 'in_progress')
        ->firstOrFail();

    $answers = GameAnswer::where('game_session_id', $session->id)
        ->get();

    $totalAnswered = $answers->count();
    $correctAnswers = $answers->where('is_correct', true)->count();
    $totalPoints = $answers->sum('points_earned');

    $session->update([
        'correct_answers' => $correctAnswers,
        'total_points' => $totalPoints,
        'status' => 'completed',
        'completed_at' => now(),
    ]);

    return response()->json([
        'message' => 'Game completed successfully.',
        'data' => [
            'game_session_id' => $session->id,
            'total_questions' => $session->total_questions,
            'total_answered' => $totalAnswered,
            'correct_answers' => $correctAnswers,
            'incorrect_answers' => $totalAnswered - $correctAnswers,
            'total_points' => $totalPoints,
            'status' => $session->status,
            'started_at' => $session->started_at,
            'completed_at' => $session->completed_at,
        ],
    ]);
}

}
