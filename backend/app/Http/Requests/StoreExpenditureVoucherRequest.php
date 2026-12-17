<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreExpenditureVoucherRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true
        ;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
         return [
            'companyId' => ['required', 'integer', 'min:1'],
            'sectorId' => ['nullable', 'integer', 'min:1'],

            // 'voucherNo' => [
            //     'required', 'string', 'max:50',
            //     'unique:expenditure_vouchers,voucherNo'
            // ],
            'voucherDate' => ['required', 'date_format:Y-m-d'],

            'partyType' => ['nullable', 'string', 'max:50'],
            'partyId' => ['nullable', 'integer', 'min:1'],

            'invoiceNo' => ['nullable', 'string', 'max:100'],
            'invoiceDate' => ['nullable', 'date_format:Y-m-d'],

            'paymentType' => ['nullable', 'string', 'max:50'],

            'discountAmount' => ['nullable', 'numeric', 'min:0'],
            'purpose' => ['nullable', 'string'],
            'remarks' => ['nullable', 'string'],

            'items' => ['required', 'array', 'min:1'],
            'items.*.ledgerId' => ['required', 'integer', 'min:1'],
            'items.*.description' => ['nullable', 'string'],

            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.rate' => ['required', 'numeric', 'min:0'],

            'items.*.vatAmount' => ['nullable', 'numeric', 'min:0'],
            'items.*.taxAmount' => ['nullable', 'numeric', 'min:0'],

            'items.*.departmentId' => ['nullable', 'integer', 'min:1'],
            'items.*.costCenterId' => ['nullable', 'integer', 'min:1'],
            'items.*.vehicleId' => ['nullable', 'integer', 'min:1'],
            'items.*.farmId' => ['nullable', 'integer', 'min:1'],
            'items.*.flockId' => ['nullable', 'integer', 'min:1'],
            'items.*.employeeId' => ['nullable', 'integer', 'min:1'],
            'items.*.projectId' => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'At least one expense item is required.',
            'items.min' => 'At least one expense item is required.',
            'items.*.ledgerId.required' => 'Expense ledger is required.',
            'items.*.qty.gt' => 'Quantity must be greater than zero.',
            'voucherNo.unique' => 'Voucher number already exists.',
        ];
    }
}
