<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentPayableInfoResource extends JsonResource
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

            'voucherNo' => $this->voucherNo,
            'company' => [
                'id' => $this->company->id ?? null,
                'nameEn' => $this->company->nameEn ?? null,
            ],
            // 'paidType' => $this->paidType == 1 ? 'Dealer' : 'Employee',
            'paidType' => match ((int) $this->paidType) {
                1 => 'Dealer',
                2 => 'Employee',
                3 => 'Vendor',
                default => 'Unknown',
            },
            'dealer' => $this->paidType == 1 ? [
                'id' => $this->dealer->id ?? null,
                'tradeName' => $this->dealer->tradeName ?? null,
                'dealerCode' => $this->dealer->dealerCode ?? null,
                'contactPerson' => $this->dealer->contactPerson ?? null,
                'phone' => $this->dealer->phone ?? null,
                'zoneName' => $this->dealer->zone->zoneName ?? null,
            ] : null,
            'employee' => $this->paidType == 2 ? [
                'id' => $this->employee->id ?? null,
                'name' => ($this->employee->first_name ?? '') . ($this->employee->last_name ?? ''),
                'code' => $this->employee->emp_id ?? null,
                'email' => $this->employee->email ?? null,
                'phone' => $this->employee->phone_number ?? null,
            ] : null,

            'vendor' => (int) $this->paidType === 3 ? [
                'id' => $this->chartOfHeadId,
                'legalName' =>
                $this->getAttribute('scmVendorName'),

                'vendorCode' =>
                $this->getAttribute('scmVendorCode'),

                'phone' =>
                $this->getAttribute('scmVendorPhone'),

                'email' =>
                $this->getAttribute('scmVendorEmail'),
            ] : null,

            'amount' => $this->amount,
            'paidDate' => $this->paidDate,
            //'paymentType' => $this->paymentType,
            'bank' => [
                'id' => $this->bank->id ?? null,
                'bankName' => $this->bank->bankName ?? null,
                'accountNo' => $this->bank->accountNo ?? null,
            ],
            'paymentMode' => $this->paymentMode,
            //'paymentFor' => $this->paymentFor,
            'pFor' => [
                'id' => $this->pFor->id ?? null,
                'name' => $this->pFor->name ?? null,
            ],
            'invoiceType' => $this->invoiceType == 1 ? 'With Voucher' : 'Without Voucher',
            'checkNo' => $this->checkNo ?? null,
            'checkDate' => $this->checkDate ?? null,
            'trxId' => $this->trxId ?? null,
            'ref' => $this->ref ?? null,
            'note' => $this->note,
            'status' => $this->status,
            'createdBy' => $this->createBy->name ?? null,
            'appBy' => $this->approvedBy->name ?? null,
            'authBy' => $this->authorized->name ?? null,
            'payConcern' => [
                'id' => optional($this->payConcern)->id ?? null,
                'employeeId' => optional($this->payConcern)->employeeId ?? null,
                'employeeName' => optional($this->payConcern)->employeeName ?? null,
            ],

            'payment_payable_invoice_list' => $this->invoiceType == 1 && $this->invoiceWisePaymentPayable
                ? PaymentPayableInvoiceResource::collection($this->invoiceWisePaymentPayable)
                : null,

        ];
    }
}
