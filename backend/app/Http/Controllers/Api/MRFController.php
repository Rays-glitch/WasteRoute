<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MRF;
use App\Models\MRFSuggestion;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Http\Request;

class MRFController extends Controller
{
    public function mySuggestions(Request $request)
    {
        $household = $request->user()->household;
        abort_unless($household, 404, 'Household profile not found.');

        return response()->json(['data' => $household->mrfSuggestions()->latest()->get()]);
    }

    public function suggest(Request $request)
    {
        $household = $request->user()->household;
        abort_unless($household, 404, 'Household profile not found.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'barangay' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string', 'max:1000'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $suggestion = $household->mrfSuggestions()->create($validated);

        return response()->json([
            'message' => 'MRF suggestion sent to MENRO for verification.',
            'data' => $suggestion,
            'points_on_approval' => 20,
        ], 201);
    }

    public function suggestions()
    {
        $suggestions = MRFSuggestion::with('household.user:id,name')
            ->latest()
            ->get();

        return response()->json(['data' => $suggestions]);
    }

    public function reviewSuggestion(Request $request, MRFSuggestion $suggestion)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
        ]);

        $result = DB::transaction(function () use ($request, $suggestion, $validated) {
            $locked = MRFSuggestion::query()->lockForUpdate()->findOrFail($suggestion->id);
            if ($locked->status !== 'pending') {
                return ['conflict' => true];
            }

            $pointsAwarded = 0;
            $mrfId = null;
            if ($validated['status'] === 'approved') {
                $mrf = MRF::create([
                    'name' => $locked->name,
                    'barangay' => $locked->barangay,
                    'address' => $locked->address,
                    'latitude' => $locked->latitude,
                    'longitude' => $locked->longitude,
                    'description' => $locked->description,
                    'status' => 'active',
                    'created_by' => $request->user()->id,
                ]);
                $mrfId = $mrf->id;
                $pointsAwarded = 20;
                $household = $locked->household()->lockForUpdate()->firstOrFail();
                $household->increment('eco_points', $pointsAwarded);
                $household->increment('xp', $pointsAwarded);
                $household->refresh();
                $household->update(['level' => max(1, (int) floor($household->xp / 100) + 1)]);
            }

            $locked->update([
                'status' => $validated['status'],
                'reviewed_by' => $request->user()->id,
                'mrf_id' => $mrfId,
                'points_awarded' => $pointsAwarded,
                'reviewed_at' => now(),
            ]);

            return ['suggestion' => $locked->fresh(), 'points_awarded' => $pointsAwarded];
        });

        if ($result['conflict'] ?? false) {
            return response()->json(['message' => 'This suggestion has already been reviewed.'], 409);
        }

        return response()->json([
            'message' => $validated['status'] === 'approved'
                ? 'Suggestion approved, added to the active MRF directory, and 20 eco points awarded.'
                : 'Suggestion rejected.',
            'data' => $result['suggestion'],
            'points_awarded' => $result['points_awarded'],
        ]);
    }

    // MENRO: View all MRF locations
    public function index()
    {
        $this->authorize('viewAny', MRF::class);

        $mrfs = MRF::with('creator:id,name')
            ->latest()
            ->get();

        return response()->json([
            'message' => 'MRF locations retrieved successfully.',
            'data' => $mrfs,
        ]);
    }

    // Household: View active MRF locations
    public function active()
    {
        $this->authorize('viewActive', MRF::class);

        $mrfs = MRF::where('status', 'active')
            ->get();

        return response()->json([
            'message' => 'Active MRF locations retrieved successfully.',
            'data' => $mrfs,
        ]);
    }

    // MENRO: Create MRF location
    public function store(Request $request)
    {
        $this->authorize('create', MRF::class);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'barangay' => 'required|string|max:255',
            'address' => 'required|string',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'contact_person' => 'nullable|string|max:255',
            'contact_number' => 'nullable|string|max:20',
            'description' => 'nullable|string',
            'status' => 'sometimes|in:active,inactive',
        ]);

        $validated['created_by'] = $request->user()->id;

        $mrf = MRF::create($validated);

        return response()->json([
            'message' => 'MRF location created successfully.',
            'data' => $mrf,
        ], 201);
    }

    // MENRO: View one MRF location
    public function show(MRF $mrf)
    {
        $this->authorize('view', $mrf);

        return response()->json([
            'data' => $mrf,
        ]);
    }

    // MENRO: Update MRF location
    public function update(Request $request, MRF $mrf)
    {
        $this->authorize('update', $mrf);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'barangay' => 'sometimes|required|string|max:255',
            'address' => 'sometimes|required|string',
            'latitude' => 'sometimes|required|numeric|between:-90,90',
            'longitude' => 'sometimes|required|numeric|between:-180,180',
            'contact_person' => 'nullable|string|max:255',
            'contact_number' => 'nullable|string|max:20',
            'description' => 'nullable|string',
            'status' => 'sometimes|required|in:active,inactive',
        ]);

        $mrf->update($validated);

        return response()->json([
            'message' => 'MRF location updated successfully.',
            'data' => $mrf->fresh(),
        ]);
    }

    // MENRO: Replace an MRF resource.
    public function replace(Request $request, MRF $mrf)
    {
        $this->authorize('update', $mrf);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'barangay' => ['required', 'string', 'max:255'],
            'address' => ['required', 'string'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'contact_person' => ['present', 'nullable', 'string', 'max:255'],
            'contact_number' => ['present', 'nullable', 'string', 'max:20'],
            'description' => ['present', 'nullable', 'string'],
            'status' => ['required', 'in:active,inactive'],
        ]);

        $mrf->update($validated);

        return response()->json([
            'message' => 'MRF location replaced successfully.',
            'data' => $mrf->fresh(),
        ]);
    }

    // MENRO: Delete MRF location
    public function destroy(MRF $mrf)
    {
        $this->authorize('delete', $mrf);

        $mrf->delete();

        return response()->json([
            'message' => 'MRF location deleted successfully.',
        ]);
    }
}
