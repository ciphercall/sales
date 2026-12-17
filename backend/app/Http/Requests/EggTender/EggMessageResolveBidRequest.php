<?php

namespace App\Http\Requests\EggTender;

use Illuminate\Foundation\Http\FormRequest;

class EggMessageResolveBidRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'tenderId' => 'required|integer|exists:egg_tenders,id',
            'tenderItemId' => 'required|integer|exists:egg_tender_items,id',
            'dealerId' => 'required|integer|exists:dealers,id',
            'unitBidPrice' => 'required|numeric|gt:0',
            'bidQuantity' => 'required|numeric|gt:0',
        ];
    }
}
