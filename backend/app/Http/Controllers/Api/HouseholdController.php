<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Resources\HouseholdResource;
use App\Models\GameSession;
use App\Models\GameAnswer;
use Illuminate\Validation\Rule;

class HouseholdController extends Controller
{

    public function show(Request $request)
    {
        $household = $request->user()->household;

        if (!$household) {
            return response()->json([
                'message' => 'Household not found.',
            ], 404);
        }

        if ($request->boolean('include_waste_reports')) {
            $household->load('wasteReports');
        }

        $dashboard = null;
        if ($request->boolean('include_dashboard', true)) {
            $completedGames = GameSession::where(
                'household_id',
                $household->user_id
            )
                ->where('status', 'completed')
                ->count();

            $totalCorrectAnswers = GameAnswer::whereHas(
                'gameSession',
                function ($query) use ($household) {
                    $query->where('household_id', $household->user_id);
                }
            )
                ->where('is_correct', true)
                ->count();

            $recentGames = GameSession::where(
                'household_id',
                $household->user_id
            )
                ->where('status', 'completed')
                ->latest('completed_at')
                ->take(5)
                ->get([
                    'id',
                    'total_questions',
                    'correct_answers',
                    'total_points',
                    'game_mode',
                    'status',
                    'started_at',
                    'completed_at',
                ]);

            $dashboard = [
                'xp' => $household->xp,
                'eco_points' => $household->eco_points,
                'level' => $household->level,
                'completed_games' => $completedGames,
                'total_correct_answers' => $totalCorrectAnswers,
                'recent_games' => $recentGames,
            ];
        }

        return response()->json([
            'message' => 'Household dashboard retrieved successfully.',
            'data' => [
                'user' => $request->user()->only(['id', 'name', 'role']),
                'household' => new HouseholdResource($household),
                'dashboard' => $dashboard,
            ],
        ]);
    }

    /**
     * Update household profile.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'address' => [
                'sometimes',
                'required',
                'string',
                'max:255',
            ],

            'barangay' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::in(config('roxas.barangays')),
            ],

            'household_size' => [
                'sometimes',
                'required',
                'integer',
                'min:1',
            ],
        ]);

        $household = $request->user()->household;

        if (!$household) {
            return response()->json([
                'message' => 'Household profile not found.',
            ], 404);
        }

        $household->update($validated);

        return response()->json([
            'message' => 'Household profile updated successfully.',
            'household' => new HouseholdResource(
                $household->fresh()
            ),
        ]);
    }
}
