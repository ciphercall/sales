<?php

namespace App\Http\Resources\EggTender;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EggTenderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $attributes = $this->resource instanceof Model
            ? $this->resource->getAttributes()
            : [];

        return [
            'id' => $this->id,
            'tenderCode' => $this->tenderCode,
            'tenderDate' => $this->tenderDate?->format('Y-m-d'),

            'categoryId' => $this->categoryId,
            'sectorId' => $this->sectorId,

            'sector' => $this->whenLoaded('sector', fn() => $this->sector ? [
                'id' => $this->sector->id,
                'name' => $this->sector->name,
            ] : null),

            'bidStartAt' => $this->bidStartAt?->format('Y-m-d H:i:s'),
            'bidEndAt' => $this->bidEndAt?->format('Y-m-d H:i:s'),

            'contactTimeFrom' => $this->contactTimeFrom,
            'contactTimeTo' => $this->contactTimeTo,
            'replyTo' => $this->replyTo,

            'status' => $this->status,
            'finished' => (bool) $this->finished,

            'closedAt' => $this->closedAt?->format('Y-m-d H:i:s'),
            'closedBy' => $this->closedBy,

            'smsBody' => $this->smsBody,
            'showUpcoming' => (bool) $this->showUpcoming,

            'addedBy' => $this->addedBy,

            'addedByUser' => $this->whenLoaded('addedByUser', fn() => $this->addedByUser ? [
                'id' => $this->addedByUser->id,
                'name' => $this->addedByUser->name,
            ] : null),

            'totalOfferValue' => (float) ($attributes['totalOfferValue']
                ?? $attributes['items_sum_total_offer_price']
                ?? 0),

            'totalQuantity' => (float) ($attributes['totalQuantity']
                ?? $attributes['items_sum_quantity']
                ?? 0),

            'items_count' => $this->whenCounted('items'),
            'dealers_count' => $this->whenCounted('dealers'),

            'items' => EggTenderItemResource::collection(
                $this->whenLoaded('items')
            ),

            'dealers' => $this->whenLoaded('dealers', function () {
                return $this->dealers
                    ->map(function ($tenderDealer) {
                        return [
                            'id' => $tenderDealer->id,
                            'tenderId' => $tenderDealer->tenderId,
                            'dealerId' => $tenderDealer->dealerId,
                            'smsStatus' => $tenderDealer->smsStatus,
                            'notifiedAt' => $tenderDealer->notifiedAt
                                ?->format('Y-m-d H:i:s'),
                            'dealer' => $tenderDealer->relationLoaded('dealer')
                                && $tenderDealer->dealer !== null
                                ? [
                                    'id' => $tenderDealer->dealer->id,
                                    'tradeName' => $tenderDealer->dealer->tradeName,
                                    'dealerCode' => $tenderDealer->dealer->dealerCode,
                                    'phone' => $tenderDealer->dealer->phone,
                                ]
                                : null,
                        ];
                    })
                    ->values()
                    ->all();
            }),

            'bids' => EggBidResource::collection(
                $this->whenLoaded('bids')
            ),

            'createdAt' => $this->created_at?->format('Y-m-d H:i:s'),
            'updatedAt' => $this->updated_at?->format('Y-m-d H:i:s'),
        ];
    }
}
