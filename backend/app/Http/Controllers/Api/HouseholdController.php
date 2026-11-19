<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Resources\HouseholdResource;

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
