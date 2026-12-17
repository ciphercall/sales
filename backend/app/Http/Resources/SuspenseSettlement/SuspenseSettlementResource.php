<?php

namespace App\Http\Resources\SuspenseSettlement;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\ExpenditureVoucherResource;
class SuspenseSettlementResource extends JsonResource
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
            'company_id' => $this->company_id,
            'sector_id' => $this->sector_id,
            'sales_employee_id' => $this->sales_employee_id,
            'suspense_id' => $this->suspense_id,
            'company' => $this->whenLoaded('company', fn () => [
                'id' => $this->company?->id, 'nameEn' => $this->company?->nameEn,
            ]),
            'sector' => $this->whenLoaded('sector', fn () => [
                'id' => $this->sector?->id, 'name' => $this->sector?->name,
            ]),
            'employee' => $this->whenLoaded('employee', fn () => [
                'id' => $this->employee?->id,
                'employeeId' => $this->employee?->employeeId,
                'employeeName' => $this->employee?->employeeName,
            ]),
            'suspense' => $this->whenLoaded('suspense', fn () => [
                'id' => $this->suspense?->id,
                'voucher_number' => $this->suspense?->voucher_number,
            ]),
            'settlement_date' => $this->settlement_date?->format('Y-m-d'),
            'advance_amount' => $this->advance_amount,
            'expense_total' => $this->expense_total,
            'used_total' => $this->used_total,
            'return_amount' => $this->return_amount,
            'payable_amount' => $this->payable_amount,
            'cash_return_received' => $this->cash_return_received,
            'cash_paid_to_employee' => $this->cash_paid_to_employee,
            'employee_due_carried' => $this->employee_due_carried,
            'employee_payable_carried' => $this->employee_payable_carried,
            'payment_method' => $this->payment_method,
            'payment_reference' => $this->payment_reference,
            'receive_account_head_id' => $this->receive_account_head_id,
            'payment_head_id' => $this->payment_head_id,
            'expense_head_id' => $this->expense_head_id,
            'payable_id' => $this->payable_id,
            'receivable_id' => $this->receivable_id,
            'accountLedgerName' => $this->ledger('accountLedgerName'),
            'bank' => $this->ledger('bank'),
            'expenseLedger' => $this->ledger('expenseLedger'),
            'payableLedger' => $this->ledger('payableLedger'),
            'receivableLedger' => $this->ledger('receivableLedger'),
            'note' => $this->note,
            'status' => $this->status,
            'cr_by' => $this->cr_by,
            'app_by' => $this->app_by,
            'createdBy' => $this->whenLoaded('createdBy', fn () => $this->createdBy?->name),
            'approvedBy' => $this->whenLoaded('approvedBy', fn () => $this->approvedBy?->name),
            'approved_at' => $this->approved_at?->format('Y-m-d H:i'),
            'created_at' => $this->created_at?->format('Y-m-d H:i'),
            'updated_at' => $this->updated_at?->format('Y-m-d H:i'),
           
'details' => SuspenseSettlementDetailResource::collection(
    $this->whenLoaded('details')
),

// Sales Expense Vouchers
'expenses' => ExpenditureVoucherResource::collection(
    $this->whenLoaded('expenses')
),

// Suspense Issue Details from Settlement Details
'suspenseDetails' => $this->whenLoaded('details', function () {

    return $this->details
        ->where('source_type', 'suspense_issue')
        ->map(function ($detail) {

            $issue = $detail->suspenseIssue;

            return [
                'id' => $issue?->id,
                'voucher_number' => $issue?->voucher_number,

                'company_id' => $issue?->company_id,
                'sector_id' => $issue?->sector_id,
                'sales_employee_id' => $issue?->sales_employee_id,

                'issue_date' => $issue?->issue_date
                    ?->format('Y-m-d'),

                'requested_amount' => $issue?->requested_amount,
                'approved_amount' => $issue?->approved_amount,

                'settled_amount' => $issue?->settled_amount,
                'remaining_amount' => $issue?->remaining_amount,

                'purpose' => $issue?->purpose,
                'status' => $issue?->status,

                // Amount used in this settlement
                'amount' => $detail->amount,
                'note' => $detail->note,
            ];
        })
        ->values();

}),


        ];
    }

    private function ledger(string $name): mixed
    {
        return $this->whenLoaded($name, fn () => [
            'id' => $this->{$name}?->id,
            'name' => $this->{$name}?->name,
        ]);
    }
}
