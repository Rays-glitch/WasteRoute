<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HouseholdResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'address' => $this->address,
            'barangay' => $this->barangay,
            'xp' => $this->xp,
            'eco_points' => $this->eco_points,
            'level' => $this->level,

            'household_size' => $this->when(
                $request->boolean('include_household_size'),
                $this->household_size
            ),

            'waste_reports' => $this->when(
                $request->boolean('include_waste_reports'),
                WasteReportResource::collection(
                    $this->whenLoaded('wasteReports')
                )
            ),
        ];
    }
}