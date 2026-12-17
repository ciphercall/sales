<?php

namespace App\Http\Resources\Report;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SalesTargetLineResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'salesTargetPlanId' => $this->sales_target_plan_id,

            'kpiType' => $this->kpi_type,
            'targetLevel' => $this->target_level,

            'zoneId' => $this->zone_id,
            'territoryId' => $this->territory_id,
            'employeeId' => $this->employee_id,

            'categoryId' => $this->category_id,
            'subCategoryId' => $this->sub_category_id,
            'productId' => $this->product_id,
            'customerId' => $this->customer_id,
            'unitId' => $this->unit_id,

            'targetQty' => (float) ($this->target_qty ?? 0),
            'targetBagQty' => (float) ($this->target_bag_qty ?? 0),
            'targetWeightKg' => (float) ($this->target_weight_kg ?? 0),
            'targetAmount' => (float) ($this->target_amount ?? 0),

            'parentLineId' => $this->parent_line_id,
            'isSummary' => (bool) $this->is_summary,
            'weightPercent' => (float) ($this->weight_percent ?? 0),
            'sortOrder' => (int) ($this->sort_order ?? 0),
            'remarks' => $this->remarks,

            'children' => SalesTargetLineResource::collection(
                $this->whenLoaded('children')
            ),
        ];
    }
}
