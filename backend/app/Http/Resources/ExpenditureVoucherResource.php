<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExpenditureVoucherResource extends JsonResource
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

            'companyId' => $this->companyId,
            'companyName' => $this->company?->nameEn,
            'sectorId' => $this->sectorId,
            'sectorName' => $this->sector?->name,
            'voucherNo' => $this->voucherNo,
            'voucherDate' => $this->voucherDate?->format('Y-m-d'),

            'partyType' => $this->partyType,
            'partyId' => $this->partyId,
            'partyName' => strtolower((string) $this->partyType) === 'dealer'
                ? $this->dealer?->tradeName
                : null,
            'dealerCode' => strtolower((string) $this->partyType) === 'dealer'
                ? $this->dealer?->dealerCode
                : null,

            'invoiceNo' => $this->invoiceNo,
            'invoiceDate' => $this->invoiceDate?->format('Y-m-d'),

            'paymentType' => $this->paymentType,
               'paymentHeadId' => $this->paymentHeadId,
              'payableAccountLedgerName' => [
                'id' => $this->payableAccountLedgerName->id ?? null,
                'name' => $this->payableAccountLedgerName->name ?? null,
            ],

            'grossAmount' => (float) $this->grossAmount,
            'discountAmount' => (float) $this->discountAmount,
            'vatAmount' => (float) $this->vatAmount,
            'taxAmount' => (float) $this->taxAmount,
            'netAmount' => (float) $this->netAmount,

            'purpose' => $this->purpose,
            'remarks' => $this->remarks,
            'status' => $this->status,

            'createdBy' => $this->createdBy,
            'createdByName' => $this->createdByUser?->name,
            'approvedBy' => $this->approvedBy,
            'approvedByName' => $this->approvedByUser?->name,
            'approvedAt' => $this->approvedAt?->toDateTimeString(),

            'transactionId' => $this->transactionId,
            'settlement_id' => $this->settlement_id,


            'items' => ExpenditureVoucherItemResource::collection(
                $this->whenLoaded('items')
            ),

            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
