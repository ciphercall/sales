<?php

namespace App\Http\Requests;

// use Illuminate\Foundation\Http\FormRequest;

class UpdateExpenditureVoucherRequest extends  StoreExpenditureVoucherRequest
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
       // Reuse Store Request validation rules
        $rules = parent::rules();

        // Voucher number is auto-generated.
        // Do not require a new voucher number during update.
        unset($rules['voucherNo']);

        return $rules;
    }
}
