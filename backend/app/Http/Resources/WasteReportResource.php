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
            'status' => $this->status,
            'menro_remarks' => $this->menro_remarks,
        ];
    }
}