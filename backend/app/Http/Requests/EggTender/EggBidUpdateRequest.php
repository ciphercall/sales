<?php

namespace App\Http\Requests\EggTender;

use Illuminate\Foundation\Http\FormRequest;

class EggBidUpdateRequest extends FormRequest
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
            'bidQuantity' => 'required|numeric|gt:0|max:999999999999',
            'unitBidPrice' => 'required|numeric|gt:0|max:999999999999',
        ];
    }
}
