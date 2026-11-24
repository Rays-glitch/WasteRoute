<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WasteReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'waste_type' => $this->waste_type,
            'quantity_kg' => $this->quantity_kg,
            'description' => $this->description,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'status' => $this->status,
            'menro_remarks' => $this->menro_remarks,
            'household_name' => $this->whenLoaded(
                'household',
                fn () => $this->household?->user?->name
            ),
            'barangay' => $this->whenLoaded(
                'household',
                fn () => $this->household?->barangay
            ),
            'created_at' => $this->created_at,
        ];
    }
}
