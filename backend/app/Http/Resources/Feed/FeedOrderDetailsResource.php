<?php

namespace App\Http\Resources\Feed;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FeedOrderDetailsResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $sizeOrWeight = $this->product->sizeOrWeight ?? 0;
        $qty = $this->qty;
        $bagQty = ($sizeOrWeight > 0) ? round($qty / $sizeOrWeight, 2) : null;

        // commission calculation
        $commissionProduct = null;

        if (
            $this->feed &&
            $this->feed->commission &&
            $this->feed->commission->relationLoaded('commissionProducts')
        ) {
            $commissionProduct = $this->feed->commission->commissionProducts
                ->firstWhere('productId', $this->product->id ?? null);
        }

        // $incentiveCashBack   = (float) ($commissionProduct->incentiveCashBack ?? 0);
        // $currentProductAmount = (float) ($commissionProduct->currentProductAmount ?? 0);
        // $incentiveBalance    = $incentiveCashBack - $currentProductAmount;

        $incentiveCashBack    = (float) ($commissionProduct->incentiveCashBack ?? 0);
        $currentProductAmount = (float) ($commissionProduct->currentProductAmount ?? 0);

        //$incentiveBalance     = abs($incentiveCashBack - $currentProductAmount);

        $salePrice = (float) ($this->salePrice ?? 0);

        $incentiveBalance = $salePrice - $incentiveCashBack;


        return [
            'id' => $this->id,
            'feed' => [
                'id' => $this->feed->id ?? null,
                'feedId' => $this->feed->feedId ?? null,
            ],
            'product' => [
                'id' => $this->product->id ?? null,
                'productName' => $this->product->productName ?? null,
                'sizeOrWeight' => $this->product->sizeOrWeight ?? null,
                'shortName' => $this->product->shortName ?? null,
            ],
            'unit' => [
                'id' => $this->unit->id ?? null,
                'name' => $this->unit->name ?? null,
            ],
            'bagQty' => $bagQty,
            'tradePrice' => $this->tradePrice,
            'salePrice' => $this->salePrice,
            'qty' => $this->qty,
            'unitBatchNo' => $this->unitBatchNo,
            'weightScaleId' => $this->weightScaleId ?? null,
            'scaleWeight' => $this->scaleWeight ?? null,
            'pcsQty' => $this->pcsQty ?? null,

            // commission
            'commissionProductId' => $commissionProduct->product->id ?? $this->product->id ?? null,
            'commissionProductName' => $commissionProduct->product->productName ?? $this->product->productName ?? null,
            'incentiveCashBack' => $incentiveCashBack,
            'currentProductAmount' => $currentProductAmount,
            'incentiveBalance' => $incentiveBalance,
        ];
    }
}
