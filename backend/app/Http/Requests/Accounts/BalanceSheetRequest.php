<?php

namespace App\Http\Requests\Accounts;

use Illuminate\Foundation\Http\FormRequest;

class BalanceSheetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'include_zero' => filter_var(
                $this->input('include_zero', false),
                FILTER_VALIDATE_BOOLEAN
            ),

            /*
            |--------------------------------------------------------------------------
            | Previous Revenue - Expense equity-
            |--------------------------------------------------------------------------
            |
            | Year closing entries value -> previous profit normally zero
            |
            */
            'include_prior_profit' => filter_var(
                $this->input('include_prior_profit', true),
                FILTER_VALIDATE_BOOLEAN
            ),
        ]);
    }

    public function rules(): array
    {
        return [
            'from_date' => [
                'required',
                'date_format:Y-m-d',
            ],

            'to_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:from_date',
            ],

            'company_id' => [
                'nullable',
                'integer',
            ],

            'sector_id' => [
                'nullable',
                'integer',
            ],

            'include_zero' => [
                'nullable',
                'boolean',
            ],

            'include_prior_profit' => [
                'nullable',
                'boolean',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'from_date.required' =>
                'From date is required.',

            'from_date.date_format' =>
                'From date must be in Y-m-d format.',

            'to_date.required' =>
                'To date is required.',

            'to_date.date_format' =>
                'To date must be in Y-m-d format.',

            'to_date.after_or_equal' =>
                'To date must be equal to or after from date.',
        ];
    }
}
