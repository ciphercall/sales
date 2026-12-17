<?php

namespace App\Http\Resources\SuspenseSettlement;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SuspenseSettlementDetailResource extends JsonResource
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
            'settlement_id' => $this->settlement_id,
            'source_type' => $this->source_type,
            'source_id' => $this->source_id,
            'amount' => $this->amount,
            'note' => $this->note,
            // 'created_at' => $this->created_at?->format('Y-m-d H:i'),
            // 'updated_at' => $this->updated_at?->format('Y-m-d H:i'),

            'created_at' => $this->created_at
            ? date('Y-m-d H:i', strtotime($this->created_at))
            : null,

            'updated_at' => $this->updated_at
            ? date('Y-m-d H:i', strtotime($this->updated_at))
            : null,

        ];
    }
}
