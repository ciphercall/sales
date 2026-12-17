<?php

namespace App\Http\Resources\Report;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SalesTargetPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'companyId' => $this->company_id,

            'targetCode' => $this->target_code,
            'targetName' => $this->target_name,
            'periodType' => $this->period_type,

            'year' => $this->year,
            'month' => $this->month,

            'fromDate' => $this->from_date?->format('Y-m-d'),
            'toDate' => $this->to_date?->format('Y-m-d'),

            'status' => $this->status,

            'createdBy' => $this->created_by,
            'approvedBy' => $this->approved_by,
            'approvedAt' => $this->approved_at?->format(
                'Y-m-d H:i:s'
            ),

            'remarks' => $this->remarks,

            'createdAt' => $this->created_at?->format(
                'Y-m-d H:i:s'
            ),

            'updatedAt' => $this->updated_at?->format(
                'Y-m-d H:i:s'
            ),

            'zones' => SalesTargetLineResource::collection(
                $this->whenLoaded('zoneLines')
            ),
        ];
    }
}
