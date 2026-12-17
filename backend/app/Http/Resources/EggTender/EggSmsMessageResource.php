<?php

namespace App\Http\Resources\EggTender;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EggSmsMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'mobile' => $this->mobile,
            'mobileNormalized' => $this->mobileNormalized,
            'message' => $this->message,
            'replyNumber' => $this->replyNumber,
            'timeMo' => $this->timeMo?->format('Y-m-d H:i:s'),

            'price' => $this->price === null ? null : (float) $this->price,
            'qty' => $this->qty === null ? null : (float) $this->qty,

            'tenderId' => $this->tenderId,

            'tenderCode' => $this->whenLoaded(
                'tender',
                fn() => $this->tender?->tenderCode
            ),

            'tenderItemId' => $this->tenderItemId,

            'productName' => $this->whenLoaded(
                'tenderItem',
                fn() => $this->tenderItemProduct()?->productName
            ),

            'dealerId' => $this->dealerId,

            'dealerName' => $this->whenLoaded(
                'dealer',
                fn() => $this->dealer?->tradeName
            ),

            'parseStatus' => $this->parseStatus,
            'parseNotes' => $this->decodeJson($this->parseNotes),
            'parseConfidence' => $this->parseConfidence === null
                ? null
                : (int) $this->parseConfidence,
            'bidId' => $this->bidId,
            'reviewedBy' => $this->reviewedBy,
            'reviewedAt' => $this->reviewedAt?->format('Y-m-d H:i:s'),

            'dealer' => $this->whenLoaded('dealer', fn() => $this->dealer ? [
                'id' => $this->dealer->id,
                'tradeName' => $this->dealer->tradeName,
                'dealerCode' => $this->dealer->dealerCode,
                'phone' => $this->dealer->phone,
            ] : null),

            'tender' => $this->whenLoaded('tender', fn() => $this->tender ? [
                'id' => $this->tender->id,
                'tenderCode' => $this->tender->tenderCode,
            ] : null),

            'tenderItem' => $this->whenLoaded('tenderItem', fn() => $this->tenderItem ? [
                'id' => $this->tenderItem->id,
                'tenderId' => $this->tenderItem->tenderId,
                'productId' => $this->tenderItem->productId,
                'productName' => $this->tenderItemProduct()?->productName,
                'shortName' => $this->tenderItemProduct()?->shortName,
                'unitOfferPrice' => (float) $this->tenderItem->unitOfferPrice,
                'quantity' => (float) $this->tenderItem->quantity,
            ] : null),

            'bid' => $this->whenLoaded('bid', fn() => $this->bid ? [
                'id' => $this->bid->id,
                'tenderId' => $this->bid->tenderId,
                'tenderItemId' => $this->bid->tenderItemId,
                'dealerId' => $this->bid->dealerId,
                'bidQuantity' => (float) $this->bid->bidQuantity,
                'unitBidPrice' => (float) $this->bid->unitBidPrice,
                'totalBidPrice' => (float) $this->bid->totalBidPrice,
                'status' => $this->bid->status,
                'isLatest' => (bool) $this->bid->isLatest,
                'needsReview' => (bool) $this->bid->needsReview,
            ] : null),

            'createdAt' => $this->created_at?->format('Y-m-d H:i:s'),
        ];
    }

    /**
     * Product of the tender item, only when the item and the product are loaded.
     */
    private function tenderItemProduct(): mixed
    {
        if (! $this->resource instanceof Model
            || ! $this->resource->relationLoaded('tenderItem')
            || $this->resource->tenderItem === null) {
            return null;
        }

        $tenderItem = $this->resource->tenderItem;

        return $tenderItem->relationLoaded('product')
            ? $tenderItem->product
            : null;
    }

    /**
     * Decode a JSON column into an array, keeping the raw value when invalid.
     */
    private function decodeJson(mixed $value): mixed
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_array($value)) {
            return $value;
        }

        $decoded = json_decode((string) $value, true);

        return json_last_error() === JSON_ERROR_NONE ? $decoded : $value;
    }
}
