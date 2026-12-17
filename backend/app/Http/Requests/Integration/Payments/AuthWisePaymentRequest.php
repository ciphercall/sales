<?php

namespace App\Http\Requests\Integration\Payments;

use Illuminate\Foundation\Http\FormRequest;

class AuthWisePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /*
         |-----------------------------------------
         | GET: Auth-wise payment list
         |-----------------------------------------
         */
        if ($this->isMethod('get')) {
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
            ];
        }

        /*
         |-----------------------------------------
         | POST: Auth-wise payment store
         |-----------------------------------------
         */
        if ($this->isMethod('post')) {
            return [
                'employeeId' => [
                    'required',
                    'integer',
                    //'exists:users,employeeId',
                    'exists:sales_employees_flat,employeeId',
                ],

                'payments' => [
                    'required',
                    'array',
                    'min:1',
                ],

                'payments.*.companyId' => [
                    'required',
                    'integer',
                    'exists:companies,id',
                ],

                'payments.*.recType' => [
                    'required',
                    'integer',
                    'in:1,2',
                ],

                'payments.*.receiverId' => [
                    'required',
                    'integer',
                ],

                'payments.*.amount' => [
                    'required',
                    'numeric',
                    'gt:0',
                ],

                'payments.*.recDate' => [
                    'required',
                    'date_format:Y-m-d',
                ],

                'payments.*.paymentType' => [
                    'required',
                    'integer',
                ],

                'payments.*.paymentMode' => [
                    'required',
                    'integer',
                ],

                'payments.*.paymentFor' => [
                    'required',
                    'integer',
                ],

                'payments.*.invoiceType' => [
                    'required',
                    'integer',
                    'in:1,2',
                ],

                'payments.*.note' => [
                    'nullable',
                    'string',
                    'max:500',
                ],

                'payments.*.checkNo' => [
                    'nullable',
                    'string',
                    'max:50',
                ],

                'payments.*.checkDate' => [
                    'nullable',
                    'date_format:Y-m-d',
                ],

                'payments.*.trxId' => [
                    'nullable',
                    'string',
                    'max:50',
                ],

                'payments.*.ref' => [
                    'nullable',
                    'string',
                    'max:50',
                ],

                'payments.*.image' => [
                    'nullable',
                    'image',
                    'mimes:jpg,jpeg,png,webp',
                    'max:10240',
                ],
            ];
        }

        return [];
    }

    public function messages(): array
    {
        return [
            // GET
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

            // POST
            'employeeId.required' =>
            'Employee ID is required.',

            'employeeId.exists' =>
            'এই employee-এর কোনো user account পাওয়া যায়নি।',

            'payments.required' =>
            'Payment information is required.',

            'payments.*.amount.gt' =>
            'Payment amount must be greater than zero.',

            // image
            'payments.*.image.image' =>
            'Payment image must be a valid image.',

            'payments.*.image.mimes' =>
            'Payment image must be JPG, JPEG, PNG or WEBP.',

            'payments.*.image.max' =>
            'Payment image must not exceed 10 MB.',
        ];
    }
}