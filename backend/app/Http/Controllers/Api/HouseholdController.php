<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Household;
use App\Http\Resources\HouseholdResource;

class HouseholdController extends Controller
{
    public function leaderboard(Request $request)
    {
        $household = $request->user()->household;

        if (!$household) {
            return response()->json(['message' => 'Household not found.'], 404);
        }

        $this->authorize('view', $household);

        $ranking = Household::query()
            ->where('barangay', $household->barangay)
            ->with('user:id,name')
            ->orderByDesc('eco_points')
            ->orderByDesc('xp')
            ->orderBy('user_id')
            ->get(['id', 'user_id', 'barangay', 'eco_points', 'xp', 'level']);

        $entries = $ranking->values()->map(function (Household $entry, int $index) use ($household) {
            $nameParts = preg_split('/\s+/', trim($entry->user?->name ?? 'Eco Neighbor')) ?: [];
            $firstName = $nameParts[0] ?? 'Eco';
            $lastInitial = count($nameParts) > 1
                ? ' '.mb_strtoupper(mb_substr((string) end($nameParts), 0, 1)).'.'
                : '';

            return [
                'rank' => $index + 1,
                'display_name' => $firstName.$lastInitial,
                'eco_points' => (int) $entry->eco_points,
                'xp' => (int) $entry->xp,
                'level' => (int) $entry->level,
                'is_current_user' => (int) $entry->user_id === (int) $household->user_id,
            ];
        });

        $currentUser = $entries->firstWhere('is_current_user', true);

        return response()->json([
            'data' => [
                'barangay' => $household->barangay,
                'current_user_rank' => $currentUser['rank'] ?? null,
                'total_households' => $entries->count(),
                'entries' => $entries->take(10)->values(),
            ],
        ]);
    }

    public function show(Request $request)
{
    $household = $request->user()->household;

    if (!$household) {
        return response()->json([
            'message' => 'Household not found.',
        ], 404);
    }

    $this->authorize('view', $household);

    if ($request->boolean('include_waste_reports')) {
        $household->load('wasteReports');
    }

    return response()->json([
        'household' => new HouseholdResource($household),
    ]);
}

    public function replace(Request $request)
    {
        $validated = $request->validate([
            'address' => ['required', 'string', 'max:255'],
            'barangay' => ['required', 'string', 'max:100'],
            'household_size' => ['required', 'integer', 'min:1'],
        ]);

        $household = $request->user()->household;

        if (!$household) {
            return response()->json([
                'message' => 'Household profile not found.',
            ], 404);
        }

        $this->authorize('update', $household);

        $household->update($validated);

        return response()->json([
            'message' => 'Household profile replaced successfully.',
            'household' => $household->fresh(),
        ]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'address' => ['sometimes', 'required', 'string', 'max:255'],
            'barangay' => ['sometimes', 'required', 'string', 'max:100'],
            'household_size' => ['sometimes', 'required', 'integer', 'min:1'],
        ]);

        $household = $request->user()->household;

        if (!$household) {
            return response()->json([
                'message' => 'Household profile not found.',
            ], 404);
        }

        $this->authorize('update', $household);

        $household->update($validated);

        return response()->json([
            'message' => 'Household profile updated successfully.',
            'household' => $household->fresh(),
        ]);
    }
}
