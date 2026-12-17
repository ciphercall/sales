<?php

namespace App\Http\Resources\SuspenseSettlement;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SuspenseIssueResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
       return [
            'id'              => $this->id,
             'company' => [
                'id' => $this->company->id ?? null,
                'nameEn' => $this->company->nameEn ?? null,
            ],
             'sector' => [
                'id' => $this->sector->id ?? null,
                'name' => $this->sector->name ?? null,
            ],
            'employee' => [
                'id' => optional($this->employee)->id,
                'employeeId' => optional($this->employee)->employeeId,
                'employeeName' => optional($this->employee)->employeeName,
            ],
            'accountLedgerName' => [
                'id' => $this->accountLedgerName->id ?? null,
                'name' => $this->accountLedgerName->name ?? null,
            ],
            'bank' => [
                'id' => $this->bank->id ?? null,
                'name' => $this->bank->name ?? null,
            ],
            'voucher_number'  => $this->voucher_number,
            'trip_id'  => $this->trip_id,
            'issue_date'      => $this->issue_date,
            'requested_amount'  => $this->requested_amount,
            'approved_amount'  => $this->approved_amount,
            'payment_method'  => $this->payment_method,
            'payment_reference'  => $this->payment_reference,
            'purpose'         => $this->purpose,
            'note'            => $this->note,
            'rejection_reason'  => $this->rejection_reason,
            'cr_by' => $this->createdBy ? $this->createdBy->name : null,
            'app_by' => $this->approvedBy ? $this->approvedBy->name : null,
            'status'          => $this->status,
            'settled_amount'  => $this->settled_amount,
            'remaining_amount'=> $this->remaining_amount,
            'settled_at'=> $this->settled_at,
            'approved_at'      => $this->approved_at?->format('Y-m-d H:i'),
            'rejected_at'      => $this->rejected_at?->format('Y-m-d H:i'),
            'paid_at'      => $this->paid_at?->format('Y-m-d H:i'),
        ];
    }
}
