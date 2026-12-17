<?php

namespace App\Http\Resources\EggTender;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EggTenderItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $attributes = $this->resource instanceof Model
            ? $this->resource->getAttributes()
            : [];

        return [
            'id' => $this->id,
            'tenderId' => $this->tenderId,
            'productId' => $this->productId,

            'productName' => $this->whenLoaded('product', fn() => $this->product?->productName),
            'shortName' => $this->whenLoaded('product', fn() => $this->product?->shortName),
            'batchNo' => $this->whenLoaded('product', fn() => $this->product?->batchNo),

            'unitId' => $this->unitId,
            'unitOfferPrice' => (float) $this->unitOfferPrice,
            'quantity' => (float) $this->quantity,
            'totalOfferPrice' => (float) $this->totalOfferPrice,

            'unitBidAcceptedPrice' => (float) $this->unitBidAcceptedPrice,
            'totalBidPrice' => (float) $this->totalBidPrice,

            'highestBid' => $this->when(
                array_key_exists('highestBid', $attributes),
                (float) ($attributes['highestBid'] ?? 0)
            ),

            'bidsCount' => $this->when(
                array_key_exists('bidsCount', $attributes),
                (int) ($attributes['bidsCount'] ?? 0)
            ),

            'createdAt' => $this->created_at?->format('Y-m-d H:i:s'),
        ];
    }
}
