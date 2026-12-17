<?php

namespace App\Http\Resources\EggTender;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EggBidResource extends JsonResource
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

            'tenderItemId' => $this->tenderItemId,

            'productId' => $this->whenLoaded(
                'tenderItem',
                fn() => $this->tenderItem?->productId
            ),

            'productName' => $this->whenLoaded(
                'tenderItem',
                fn() => $this->tenderItemProduct()?->productName
            ),

            'shortName' => $this->whenLoaded(
                'tenderItem',
                fn() => $this->tenderItemProduct()?->shortName
            ),

            'dealerId' => $this->dealerId,

            'dealerName' => $this->whenLoaded(
                'dealer',
                fn() => $this->dealer?->tradeName
            ),

            'dealerCode' => $this->whenLoaded(
                'dealer',
                fn() => $this->dealer?->dealerCode
            ),

            'dealerPhone' => $this->whenLoaded(
                'dealer',
                fn() => $this->dealer?->phone
            ),

            'smsMessageId' => $this->smsMessageId,

            'smsMessage' => $this->whenLoaded('smsMessage', fn() => $this->smsMessage ? [
                'id' => $this->smsMessage->id,
                'mobile' => $this->smsMessage->mobile,
                'message' => $this->smsMessage->message,
                'timeMo' => $this->smsMessage->timeMo?->format('Y-m-d H:i:s'),
            ] : null),

            'offerQuantity' => (float) $this->offerQuantity,
            'unitOfferPrice' => (float) $this->unitOfferPrice,
            'bidQuantity' => (float) $this->bidQuantity,
            'unitBidPrice' => (float) $this->unitBidPrice,
            'totalBidPrice' => (float) $this->totalBidPrice,

            'status' => $this->status,
            'sale' => (bool) $this->sale,
            'salePrice' => (float) $this->salePrice,
            'isLatest' => (bool) $this->isLatest,

            'parseSource' => $this->parseSource,
            'parseConfidence' => $this->parseConfidence === null
                ? null
                : (int) $this->parseConfidence,
            'parseNotes' => $this->decodeJson($this->parseNotes),

            'needsReview' => (bool) $this->needsReview,
            'rawReply' => $this->rawReply,

            'addedBy' => $this->addedBy,
            'editedBy' => $this->editedBy,

            'createdAt' => $this->created_at?->format('Y-m-d H:i:s'),
            'updatedAt' => $this->updated_at?->format('Y-m-d H:i:s'),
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
