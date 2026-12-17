<?php

namespace App\Http\Resources\LiveBird;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LbStockAdjustmentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'adjId' => $this->adjId,
            'sector' => [
                'id' => $this->sector->id ?? null,
                'name' => $this->sector->name ?? null,
            ],
            'product' => [
                'id' => $this->product->id ?? null,
                'productName' => $this->product->productName ?? null,
                'shortName' => $this->product->shortName ?? null,
            ],
            'date' => $this->date,
            'initialQty' => $this->initialQty,
            'adjQty' => $this->adjQty,
            'finalQty' => $this->finalQty,
            'initialPcsQty' => $this->initialPcsQty,
            'adjPcsQty' => $this->adjPcsQty,
            'finalPcsQty' => $this->finalPcsQty,
            'adjType' => $this->adjType,
            'adjCategory' => $this->adjCategory,
            'note' => $this->note,
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,
        ];
    }
}
