<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExpenditureVoucherItemResource extends JsonResource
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
            'expenditureVoucherId' => $this->expenditureVoucherId,
            'ledgerId' => $this->ledgerId,
             'ledgerName' => $this->ledger?->name,
            'description' => $this->description,

            'qty' => (float) $this->qty,
            'rate' => (float) $this->rate,
            'amount' => (float) $this->amount,

            'vatAmount' => (float) $this->vatAmount,
            'taxAmount' => (float) $this->taxAmount,
            'netAmount' => (float) $this->netAmount,

            'departmentId' => $this->departmentId,
            'departmentName' => $this->department?->name,
            'costCenterId' => $this->costCenterId,
            'costCenterName' => null,
            'vehicleId' => $this->vehicleId,
            'vehicleName' => $this->vehicle?->vehicleNo,
            'farmId' => $this->farmId,
            'farmName' => null,
            'flockId' => $this->flockId,
            'flockName' => $this->flock?->flockName,
            'employeeId' => $this->employeeId,
            'employeeName' => $this->employee?->employeeName,
            'projectId' => $this->projectId,
            'projectName' => null,
            'paymentMethod' => $this->paymentMethod,
            'paymentHeadId' => $this->paymentHeadId,
            'payableAccountLedgerName' => [
                'id' => $this->payableAccountLedgerName->id ?? null,
                'name' => $this->payableAccountLedgerName->name ?? null,
            ],
            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
