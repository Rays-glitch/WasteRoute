<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MRF;
use Illuminate\Http\Request;

class MRFController extends Controller
{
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
