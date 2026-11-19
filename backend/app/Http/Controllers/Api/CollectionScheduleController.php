<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CollectionSchedule;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CollectionScheduleController extends Controller
{
    // MENRO: dito ko mababago ang mga schedule na ginawa ng MENRO at makikita rin dito ang mga schedule na naka-assign sa collector
    public function index()
    {
        $this->authorize('viewAny', CollectionSchedule::class);

        $schedules = CollectionSchedule::with([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ])
            ->orderBy('collection_date')
            ->orderBy('collection_time')
            ->get();

        return response()->json([
            'message' => 'Schedules retrieved successfully.',
            'data' => $schedules,
        ]);
    }

    // MENRO: View one schedule
    public function show(CollectionSchedule $collectionSchedule)
    {
        $this->authorize('view', $collectionSchedule);

        $collectionSchedule->load([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ]);

        return response()->json([
            'message' => 'Schedule retrieved successfully.',
            'data' => $collectionSchedule,
        ]);
    }

    // MENRO: Create a schedule
    public function store(Request $request)
    {
        $this->authorize('create', CollectionSchedule::class);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'barangay' => ['required', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:255'],
            'collection_date' => ['required', 'date'],
            'collection_time' => ['nullable', 'date_format:H:i'],
            'collector_id' => [
                'nullable',
                Rule::exists('users', 'id')->where('role', 'collector'),
            ],
            'status' => [
                'sometimes',
                Rule::in(['scheduled', 'completed', 'cancelled']),
            ],
        ]);

        // Use the authenticated MENRO as the creator.
        $validated['created_by'] = $request->user()->id;

        $schedule = CollectionSchedule::create($validated);

        $schedule->load([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ]);

        return response()->json([
            'message' => 'Schedule created successfully.',
            'data' => $schedule,
        ], 201);
    }

    // MENRO: Update a schedule
    public function update(
        Request $request,
        CollectionSchedule $collectionSchedule
    ) {
        $this->authorize('update', $collectionSchedule);

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'barangay' => ['sometimes', 'required', 'string', 'max:100'],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'collection_date' => ['sometimes', 'required', 'date'],
            'collection_time' => [
                'sometimes',
                'nullable',
                'date_format:H:i',
            ],
            'collector_id' => [
                'sometimes',
                'nullable',
                Rule::exists('users', 'id')->where('role', 'collector'),
            ],
            'status' => [
                'sometimes',
                Rule::in(['scheduled', 'completed', 'cancelled']),
            ],
        ]);

        $collectionSchedule->update($validated);

        $collectionSchedule->load([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ]);

        return response()->json([
            'message' => 'Schedule updated successfully.',
            'data' => $collectionSchedule,
        ]);
    }

    public function replace(Request $request, CollectionSchedule $collectionSchedule)
    {
        $this->authorize('update', $collectionSchedule);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['present', 'nullable', 'string'],
            'barangay' => ['required', 'string', 'max:100'],
            'address' => ['present', 'nullable', 'string', 'max:255'],
            'collection_date' => ['required', 'date'],
            'collection_time' => ['present', 'nullable', 'date_format:H:i'],
            'collector_id' => [
                'present',
                'nullable',
                Rule::exists('users', 'id')->where('role', 'collector'),
            ],
            'status' => [
                'required',
                Rule::in(['scheduled', 'completed', 'cancelled']),
            ],
        ]);

        $collectionSchedule->update($validated);

        $collectionSchedule->load([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ]);

        return response()->json([
            'message' => 'Schedule replaced successfully.',
            'data' => $collectionSchedule,
        ]);
    }

    // MENRO: Delete a schedule
    public function destroy(CollectionSchedule $collectionSchedule)
    {
        $this->authorize('delete', $collectionSchedule);

        $collectionSchedule->delete();

        return response()->json([
            'message' => 'Schedule deleted successfully.',
        ]);
    }

    // Collector: View only assigned schedules
    public function assigned(Request $request)
    {
        $this->authorize('viewAssigned', CollectionSchedule::class);

        $schedules = CollectionSchedule::with('creator:id,name,email,role')
            ->where('collector_id', $request->user()->id)
            ->orderBy('collection_date')
            ->orderBy('collection_time')
            ->get();

        return response()->json([
            'message' => 'Assigned schedules retrieved successfully.',
            'data' => $schedules,
        ]);
    }
}
