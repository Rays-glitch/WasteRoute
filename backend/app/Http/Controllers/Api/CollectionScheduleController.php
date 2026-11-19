<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CollectionSchedule;
use App\Models\CollectorLocation;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CollectionScheduleController extends Controller
{
    public function collectors(): JsonResponse
    {
        return response()->json([
            'data' => User::query()
                ->where('role', 'collector')
                ->orderBy('name')
                ->get(['id', 'name', 'email']),
        ]);
    }

    public function householdIndex(Request $request): JsonResponse
    {
        $household = $request->user()->household;

        if (! $household) {
            return response()->json([
                'message' => 'Household profile not found.',
            ], 404);
        }

        $schedules = CollectionSchedule::query()
            ->with('collector:id,name')
            ->whereRaw('LOWER(TRIM(barangay)) = LOWER(TRIM(?))', [$household->barangay])
            ->orderBy('collection_date')
            ->orderBy('collection_time')
            ->get();

        return response()->json([
            'message' => 'Collection schedules retrieved successfully.',
            'data' => $this->attachLiveLocations($schedules),
        ]);
    }

    // MENRO: dito ko mababago ang mga schedule na ginawa ng MENRO at makikita rin dito ang mga schedule na naka-assign sa collector
    public function index()
    {
        $schedules = CollectionSchedule::with([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ])
            ->orderBy('collection_date')
            ->orderBy('collection_time')
            ->get();

        return response()->json([
            'message' => 'Schedules retrieved successfully.',
            'data' => $this->attachLiveLocations($schedules),
        ]);
    }

    // MENRO: View one schedule
    public function show(CollectionSchedule $collectionSchedule)
    {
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
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'barangay' => ['required', 'string', 'max:100', Rule::in(config('roxas.barangays'))],
            'address' => ['nullable', 'string', 'max:255'],
            'collection_date' => ['required', 'date'],
            'collection_time' => ['nullable', 'date_format:H:i'],
            'collector_id' => [
                'required',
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
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'barangay' => ['sometimes', 'required', 'string', 'max:100', Rule::in(config('roxas.barangays'))],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'collection_date' => ['sometimes', 'required', 'date'],
            'collection_time' => [
                'sometimes',
                'nullable',
                'date_format:H:i',
            ],
            'collector_id' => [
                'sometimes',
                'required',
                Rule::exists('users', 'id')->where('role', 'collector'),
            ],
            'status' => [
                'sometimes',
                Rule::in(['scheduled', 'completed', 'cancelled']),
            ],
        ]);

        $collectorChanged = array_key_exists('collector_id', $validated)
            && (string) $validated['collector_id'] !== (string) $collectionSchedule->collector_id;

        $collectionSchedule->update($validated);

        if (
            (array_key_exists('status', $validated) && $validated['status'] !== 'scheduled')
            || $collectorChanged
        ) {
            CollectorLocation::query()
                ->where('collection_schedule_id', $collectionSchedule->id)
                ->update(['is_active' => false]);
        }

        $collectionSchedule->load([
            'collector:id,name,email,role',
            'creator:id,name,email,role',
        ]);

        return response()->json([
            'message' => 'Schedule updated successfully.',
            'data' => $collectionSchedule,
        ]);
    }

    // MENRO: Delete a schedule
    public function destroy(CollectionSchedule $collectionSchedule)
    {
        $collectionSchedule->delete();

        return response()->json([
            'message' => 'Schedule deleted successfully.',
        ]);
    }

    // Collector: View only assigned schedules
    public function assigned(Request $request)
    {
        $schedules = CollectionSchedule::with('creator:id,name,email,role')
            ->where('collector_id', $request->user()->id)
            ->orderBy('collection_date')
            ->orderBy('collection_time')
            ->get();

        return response()->json([
            'message' => 'Assigned schedules retrieved successfully.',
            'data' => $this->attachLiveLocations($schedules),
        ]);
    }

    public function reportLocation(Request $request, CollectionSchedule $collectionSchedule): JsonResponse
    {
        abort_unless(
            (int) $collectionSchedule->collector_id === (int) $request->user()->id
                && $collectionSchedule->status === 'scheduled',
            404
        );

        $validated = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'integer', 'min:0', 'max:65535'],
        ]);

        $location = CollectorLocation::updateOrCreate(
            ['collector_id' => $request->user()->id],
            [
                'collection_schedule_id' => $collectionSchedule->id,
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
                'accuracy' => $validated['accuracy'] ?? null,
                'is_active' => true,
                'last_updated_at' => now(),
            ]
        );

        return response()->json([
            'message' => 'Your live location is being shared for this collection.',
            'data' => ['last_updated_at' => $location->last_updated_at],
        ]);
    }

    public function stopLocation(Request $request, CollectionSchedule $collectionSchedule): JsonResponse
    {
        CollectorLocation::query()
            ->where('collector_id', $request->user()->id)
            ->where('collection_schedule_id', $collectionSchedule->id)
            ->update(['is_active' => false]);

        return response()->json(['message' => 'Live location sharing stopped.']);
    }

    public function completeAssigned(Request $request, CollectionSchedule $collectionSchedule): JsonResponse
    {
        if ((int) $collectionSchedule->collector_id !== (int) $request->user()->id) {
            return response()->json([
                'message' => 'This collection is not assigned to you.',
            ], 404);
        }

        if ($collectionSchedule->status !== 'scheduled') {
            return response()->json([
                'message' => 'Only scheduled collections can be marked complete.',
            ], 409);
        }

        $collectionSchedule->update(['status' => 'completed']);
        CollectorLocation::query()
            ->where('collector_id', $request->user()->id)
            ->where('collection_schedule_id', $collectionSchedule->id)
            ->update(['is_active' => false]);

        return response()->json([
            'message' => 'Collection marked as completed.',
            'data' => $collectionSchedule->fresh(),
        ]);
    }

    private function attachLiveLocations(EloquentCollection $schedules): EloquentCollection
    {
        $locations = CollectorLocation::query()
            ->whereIn('collection_schedule_id', $schedules->modelKeys())
            ->where('is_active', true)
            ->where('last_updated_at', '>=', now()->subMinutes(2))
            ->get([
                'collection_schedule_id',
                'latitude',
                'longitude',
                'accuracy',
                'last_updated_at',
            ])
            ->keyBy('collection_schedule_id');

        return $schedules->each(function (CollectionSchedule $schedule) use ($locations): void {
            $location = $locations->get($schedule->id);
            $schedule->setAttribute(
                'collector_location',
                $location?->only(['latitude', 'longitude', 'accuracy', 'last_updated_at'])
            );
        });
    }
}
