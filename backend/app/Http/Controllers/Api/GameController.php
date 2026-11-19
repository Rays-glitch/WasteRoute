<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GameQuestion;
use App\Models\GameSession;
use App\Models\GameSessionQuestion;
use App\Models\GameAnswer;
use App\Models\WasteCategory;
use App\Models\Household;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class GameController extends Controller
{

    public function questions(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'game_session_id' => 'required|integer|exists:game_sessions,id',
        ]);

        $household = Household::where('user_id', $request->user()->id)->firstOrFail();

        $session = GameSession::where(
            'id',
            $validated['game_session_id']
        )
            ->where('household_id', $household->user_id)
            ->firstOrFail();

        $categories = WasteCategory::where('is_active', true)
            ->get(['id', 'name', 'slug', 'bin_color', 'icon']);

        $questions = $session->sessionQuestions()
            ->with('gameQuestion')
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
                'game_mode' => $session->game_mode,
                'total_questions' => $session->total_questions,
                'questions' => $questions,
            ],
        ]);
    }


    public function start(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mode' => ['required', Rule::in(['easy', 'medium', 'hard'])],
        ]);

        $household = Household::where('user_id', $request->user()->id)->firstOrFail();

        $requiredLevel = [
            'easy' => 1,
            'medium' => 2,
            'hard' => 3,
        ][$validated['mode']];

        if ($household->level < $requiredLevel) {
            return response()->json([
                'message' => 'Reach level ' . $requiredLevel . ' to unlock this challenge.',
            ], 403);
        }

        $questions = GameQuestion::where('is_active', true)
            ->whereHas('wasteCategory', function ($query) {
                $query->where('is_active', true);
            })
            ->where('difficulty', $validated['mode'])
            ->inRandomOrder()
            ->limit(5)
            ->get();

        if ($questions->isEmpty()) {
            return response()->json([
                'message' => 'No active questions are available for this challenge yet.',
            ], 404);
        }

        $categories = WasteCategory::where('is_active', true)
            ->get(['id', 'name', 'slug', 'bin_color', 'icon']);

        $session = DB::transaction(function () use (
            $household,
            $questions,
            $validated
        ) {
            $session = GameSession::create([
                'household_id' => $household->user_id,
                'game_mode' => $validated['mode'],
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
                'mode' => $session->game_mode,
                'total_questions' => $questions->count(),
                'status' => $session->status,
                'started_at' => $session->started_at,
                'questions' => $questions->map(function (
                    $question,
                    $index
                ) use ($categories) {
                    return [
                        'id' => $question->id,
                        'question_order' => $index + 1,
                        'question' => $question->question,
                        'waste_item' => $question->waste_item,
                        'image' => $question->image,
                        'difficulty' => $question->difficulty,
                        'points' => $question->points,
                        'categories' => $categories,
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
            'selected_category_id' => [
                'required_without:selected_bin',
                'nullable',
                'integer',
                'exists:waste_categories,id,is_active,1',
            ],
            'selected_bin' => [
                'sometimes',
                'string',
                Rule::in(['biodegradable', 'recyclable', 'residual', 'special-waste', 'missed']),
            ],
        ]);

        $household = Household::where('user_id', $request->user()->id)->firstOrFail();

        $session = GameSession::where(
            'id',
            $validated['game_session_id']
        )
            ->where('household_id', $household->user_id)
            ->where('status', 'in_progress')
            ->firstOrFail();

        $sessionQuestion = GameSessionQuestion::where(
            'game_session_id',
            $session->id
        )
            ->where('game_question_id', $validated['game_question_id'])
            ->firstOrFail();

        $question = GameQuestion::where(
            'id',
            $sessionQuestion->game_question_id
        )
            ->where('is_active', true)
            ->firstOrFail();

        $alreadyAnswered = GameAnswer::where(
            'game_session_id',
            $session->id
        )
            ->where('game_question_id', $question->id)
            ->exists();

        if ($alreadyAnswered) {
            return response()->json([
                'message' => 'This question has already been answered.',
            ], 409);
        }

        $selectedBin = $validated['selected_bin'] ?? null;
        if ($selectedBin === null) {
            $correct = (int) $question->waste_category_id
                === (int) $validated['selected_category_id'];
        } else {
            $actualSlug = WasteCategory::query()
                ->whereKey($question->waste_category_id)
                ->value('slug');
            $actualBin = match ($actualSlug) {
                'plastic', 'metal', 'paper' => 'recyclable',
                'biodegradable', 'residual', 'special-waste' => $actualSlug,
                default => null,
            };
            $correct = $selectedBin !== 'missed' && $selectedBin === $actualBin;
        }

        $points = $correct ? $question->points : 0;

        $answer = DB::transaction(function () use (
            $session,
            $question,
            $validated,
            $selectedBin,
            $correct,
            $points
        ) {
            $answer = GameAnswer::create([
                'game_session_id' => $session->id,
                'game_question_id' => $question->id,
                'selected_category_id' => $validated['selected_category_id'] ?? null,
                'selected_bin' => $selectedBin,
                'is_correct' => $correct,
                'points_earned' => $points,
                'answered_at' => now(),
            ]);

            $session->increment(
                'correct_answers',
                $correct ? 1 : 0
            );

            $session->increment('total_points', $points);

            return $answer;
        });

        return response()->json([
            'message' => 'Answer submitted successfully.',
            'data' => [
                'is_correct' => $answer->is_correct,
                'selected_bin' => $answer->selected_bin,
                'points_earned' => $answer->points_earned,
                'explanation' => $question->explanation,
                'total_points' => $session->fresh()->total_points,
            ],
        ]);
    }

    /**
     * Finish a game session and update household rewards.
     */
    public function finish(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'game_session_id' => 'required|integer|exists:game_sessions,id',
        ]);

        $household = Household::where('user_id', $request->user()->id)->firstOrFail();

        $result = DB::transaction(function () use (
            $validated,
            $household
        ) {
            $session = GameSession::where(
                'id',
                $validated['game_session_id']
            )
                ->where('household_id', $household->user_id)
                ->where('status', 'in_progress')
                ->lockForUpdate()
                ->firstOrFail();

            $answers = GameAnswer::where(
                'game_session_id',
                $session->id
            )->get();

            $totalAnswered = $answers->count();

            $correctAnswers = $answers
                ->where('is_correct', true)
                ->count();

            $totalPoints = $answers->sum('points_earned');

            $session->update([
                'correct_answers' => $correctAnswers,
                'total_points' => $totalPoints,
                'status' => 'completed',
                'completed_at' => now(),
            ]);

            // Add earned rewards to the household.
            $household->increment('xp', $totalPoints);
            $household->increment('eco_points', $totalPoints);

            // Level increases for every 100 XP.
            $household->refresh();

            $newLevel = max(
                1,
                (int) floor($household->xp / 100) + 1
            );

            $household->update([
                'level' => $newLevel,
            ]);

            return [
                'session' => $session,
                'total_answered' => $totalAnswered,
                'correct_answers' => $correctAnswers,
                'incorrect_answers' => $totalAnswered - $correctAnswers,
                'total_points' => $totalPoints,
                'household_xp' => $household->xp,
                'household_eco_points' => $household->eco_points,
                'household_level' => $household->level,
            ];
        });

        $session = $result['session'];

        return response()->json([
            'message' => 'Game completed successfully.',
            'data' => [
                'game_session_id' => $session->id,
                'total_questions' => $session->total_questions,
                'total_answered' => $result['total_answered'],
                'correct_answers' => $result['correct_answers'],
                'incorrect_answers' => $result['incorrect_answers'],
                'total_points' => $result['total_points'],
                'status' => $session->status,
                'started_at' => $session->started_at,
                'completed_at' => $session->completed_at,
                'household_xp' => $result['household_xp'],
                'household_eco_points' => $result['household_eco_points'],
                'household_level' => $result['household_level'],
            ],
        ]);
    }
}
