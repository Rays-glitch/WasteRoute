<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Household;
use App\Models\WasteReport;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Http\Resources\WasteReportResource;

class WasteReportController extends Controller
{
    // MENRO: maview ang report ng mga pipolism
    public function index(Request $request)
{
        $this->authorize('viewAny', WasteReport::class);

    $query = WasteReport::with('household.user');

    // Existing filters
    if ($request->filled('status')) {
        $query->where('status', $request->status);
    }

    if ($request->filled('waste_type')) {
        $query->where('waste_type', $request->waste_type);
    }

    // Sorting
    $allowedSortColumns = [
        'created_at',
        'updated_at',
        'status',
        'waste_type',
    ];

    $sortBy = $request->query('sort_by', 'created_at');
    $sortOrder = strtolower(
        $request->query('sort_order', 'desc')
    );

    // Validate sorting column
    if (! in_array($sortBy, $allowedSortColumns, true)) {
        $sortBy = 'created_at';
    }

    // Validate sorting direction
    if (! in_array($sortOrder, ['asc', 'desc'], true)) {
        $sortOrder = 'desc';
    }

    $query->orderBy($sortBy, $sortOrder);

    return WasteReportResource::collection(
        $query->get()
    );
}
    // Household: Submit ang report ng pipol
    public function store(Request $request)
    {
        $this->authorize('create', WasteReport::class);

        $validated = $request->validate([
            'waste_type' => [
                'required',
                Rule::in([
                    'biodegradable',
                    'recyclable',
                    'residual',
                    'hazardous',
                ]),
            ],
            'quantity_kg' => ['required', 'numeric', 'gt:0', 'max:999999'],
            'description' => ['nullable', 'string', 'max:2000'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $household = $request->user()->household;

        if (!$household) {
            return response()->json([
                'message' => 'Household profile not found.',
            ], 404);
        }

        $report = $household->wasteReports()->create($validated);

        return response()->json([
            'message' => 'Waste report submitted successfully.',
            'data' => $report,
        ], 201);
    }

    // Collector: view active reports only in barangays on their assigned routes.
    public function collectorReports(Request $request)
    {
        $this->authorize('viewCollectorReports', WasteReport::class);

        $barangays = $request->user()->assignedCollectionSchedules()
            ->distinct()
            ->pluck('barangay');

        if ($barangays->isEmpty()) {
            return WasteReportResource::collection(collect());
        }

        $reports = WasteReport::with('household.user')
            ->whereIn('status', ['pending', 'approved'])
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->whereHas('household', fn ($query) => $query->whereIn('barangay', $barangays))
            ->latest()
            ->get();

        return WasteReportResource::collection($reports);
    }

    // Household: View sariling report ng pipol
    public function myReports(Request $request)
    {
        $this->authorize('viewOwn', WasteReport::class);

        $household = $request->user()->household;

        if (!$household) {
            return response()->json([
                'message' => 'Household profile not found.',
            ], 404);
        }

        return response()->json(
            $household->wasteReports()->latest()->get()
        );
    }

    // MENRO: edi iview ni admin
    public function review(Request $request, WasteReport $wasteReport)
    {
        $this->authorize('review', $wasteReport);

        $validated = $request->validate([
            'status' => [
                'required',
                Rule::in(['approved', 'rejected']),
            ],
            'menro_remarks' => ['nullable', 'string', 'max:2000'],
        ]);

        $wasteReport->update($validated);

        return response()->json([
            'message' => 'Waste report reviewed successfully.',
            'data' => $wasteReport,
        ]);
    }

    // View waste reports of a specific household
public function householdReports(Request $request, Household $household)
{
    $this->authorize('viewHouseholdReports', $household);

    $query = WasteReport::with('household.user')
        ->where('household_id', $household->id);

    // Filter by status
    if ($request->filled('status')) {
        $query->where('status', $request->status);
    }

    // Filter by waste type
    if ($request->filled('waste_type')) {
        $query->where('waste_type', $request->waste_type);
    }

    $reports = $query->latest()->get();

    return response()->json($reports);
}

    
}
