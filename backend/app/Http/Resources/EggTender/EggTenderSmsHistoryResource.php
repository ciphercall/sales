<?php

namespace App\Http\Resources\EggTender;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EggTenderSmsHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenderId' => $this->tenderId,

            'tenderCode' => $this->whenLoaded(
                'tender',
                fn() => $this->tender?->tenderCode
            ),

            'dealerId' => $this->dealerId,

            'dealerName' => $this->whenLoaded(
                'dealer',
                fn() => $this->dealer?->tradeName
            ),

            'smsToMobile' => $this->smsToMobile,
            'message' => $this->message,
            'status' => $this->status,

            'sentBy' => $this->sentBy,

            'sentByName' => $this->whenLoaded(
                'sentByUser',
                fn() => $this->sentByUser?->name
            ),

            'createdAt' => $this->created_at?->format('Y-m-d H:i:s'),
        ];
    }

}
