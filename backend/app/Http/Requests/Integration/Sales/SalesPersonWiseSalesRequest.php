<?php

namespace App\Http\Requests\Integration\Sales;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SalesPersonWiseSalesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /*
         |--------------------------------------------------------------------------
         | GET
         |--------------------------------------------------------------------------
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

                // Depot scope for a depot in-charge: the caller's depots,
                // already resolved to this database's sector ids by HRM's
                // proxy. Absent means every depot (a sales person's own report).
                'salesPointIds' => [
                    'nullable',
                    'array',
                ],

                'salesPointIds.*' => [
                    'integer',
                    'min:1',
                ],
            ];
        }

        /*
         |--------------------------------------------------------------------------
         | POST
         |--------------------------------------------------------------------------
         */
        if ($this->isMethod('post')) {
            $module = $this->input('module');

            $isChicks = $module === 'chicks';

            $requiresCompany = in_array($module, [
                'feed',
                'fertilizer',
                'liveBird',
                'cullBird',
            ], true);

            return [
                'module' => [
                    'required',
                    'string',
                    Rule::in([
                        'egg',
                        'feed',
                        'fertilizer',
                        'chicks',
                        'liveBird',
                        'cullBird',
                    ]),
                ],

                'salesPersonId' => [
                    'required',
                    'integer',
                    'min:1',
                ],

                'dealerId' => [
                    'required',
                    'integer',
                    'exists:dealers,id',
                ],

                'salesPointId' => [
                    'required',
                    'integer',
                    'exists:sectors,id',
                ],

                'companyId' => [
                    Rule::requiredIf($requiresCompany),
                    'nullable',
                    'integer',
                    'exists:companies,id',
                ],

                // only Egg payload
                'saleCategoryId' => [
                    Rule::requiredIf($module === 'egg'),
                    'nullable',
                    'integer',
                ],

                'subCategoryId' => [
                    'nullable',
                    'integer',
                ],

                'childCategoryId' => [
                    'nullable',
                    'integer',
                ],

                'bookingId' => [
                    'nullable',
                    'integer',
                ],

                'saleType' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                'transportType' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                'loadBy' => [
                    'nullable',
                ],

                'isLabourBill' => [
                    'nullable',
                ],

                'transportBy' => [
                    'nullable',
                ],

                'weightScaleId' => [
                    'nullable',
                    'integer',
                ],

                'subTotal' => [
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'totalAmount' => [
                    'required',
                    'numeric',
                    'gt:0',
                ],

                'discount' => [
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'discountType' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                'fDiscount' => [
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'vat' => [
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'invoiceDate' => [
                    'required',
                    'date_format:Y-m-d',
                ],

                'dueDate' => [
                    'nullable',
                    'date_format:Y-m-d',
                ],

                'note' => [
                    'nullable',
                    'string',
                    'max:500',
                ],

                'hNote' => [
                    'nullable',
                    'string',
                    'max:500',
                ],

                'pOverRideBy' => [
                    'nullable',
                ],

                'transportCost' => [
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'depotCost' => [
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'chartOfHeadId' => [
                    'nullable',
                    'integer',
                ],

                'billingAddress' => [
                    'nullable',
                    'string',
                ],

                'deliveryAddress' => [
                    'nullable',
                    'string',
                ],

                'outTransportInfo' => [
                    'nullable',
                    'array',
                ],

                'othersCost' => [
                    'nullable',
                    'array',
                ],

                /*
                 |--------------------------------------------------------------------------
                 | Common details
                 |--------------------------------------------------------------------------
                 */
                'details' => [
                    'required',
                    'array',
                    'min:1',
                ],

                'details.*.productId' => [
                    'required',
                    'integer',
                    'exists:products,id',
                ],

                'details.*.salePrice' => [
                    'required',
                    'numeric',
                    'gt:0',
                ],

                // Egg/Feed/Fertilizer/Live/Cull
                'details.*.tradePrice' => [
                    Rule::requiredIf(!$isChicks),
                    'nullable',
                    'numeric',
                    'gt:0',
                ],

                'details.*.qty' => [
                    Rule::requiredIf(!$isChicks),
                    'nullable',
                    'numeric',
                    'gt:0',
                ],

                'details.*.unitId' => [
                    Rule::requiredIf(!$isChicks),
                    'nullable',
                    'integer',
                ],

                'details.*.unitBatchNo' => [
                    'nullable',
                    'string',
                ],

                'details.*.weightScaleId' => [
                    'nullable',
                    'integer',
                ],

                'details.*.scaleWeight' => [
                    'nullable',
                    'numeric',
                ],

                'details.*.pcsQty' => [
                    'nullable',
                    'numeric',
                ],

                // Chicks details
                'details.*.saleQty' => [
                    Rule::requiredIf($isChicks),
                    'nullable',
                    'numeric',
                    'gt:0',
                ],

                'details.*.trPrice' => [
                    Rule::requiredIf($isChicks),
                    'nullable',
                    'numeric',
                    'min:0',
                ],

                'details.*.batchNo' => [
                    Rule::requiredIf($isChicks),
                    'nullable',
                    'string',
                ],

                'details.*.invoiceName' => [
                    'nullable',
                    'string',
                ],

                /*
                 |--------------------------------------------------------------------------
                 | Chicks delivery
                 |--------------------------------------------------------------------------
                 */
                'isMultiDelivery' => [
                    'nullable',
                ],

                'cZoneId' => [
                    'nullable',
                    'integer',
                ],

                'paymentType' => [
                    'nullable',
                ],

                'routeIds' => [
                    'nullable',
                    'array',
                ],

                'mainDelivery' => [
                    'nullable',
                    'array',
                ],

                'mainDelivery.route' => [
                    'nullable',
                    'integer',
                ],

                'mainDelivery.contactName' => [
                    'nullable',
                    'string',
                ],

                'mainDelivery.contactNumber' => [
                    'nullable',
                    'string',
                ],

                'mainDelivery.contactAddress' => [
                    'nullable',
                    'string',
                ],

                'mainDelivery.remainingProducts' => [
                    'nullable',
                    'array',
                ],

                'subDeliveries' => [
                    'nullable',
                    'array',
                ],
            ];
        }

        return [];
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

            'module.required' =>
                'Sales module is required.',

            'salesPersonId.required' =>
                'Sales person ID is required.',

            'details.required' =>
                'At least one sales detail is required.',

            'details.*.salePrice.gt' =>
                'Sale price must be greater than zero.',

            'details.*.qty.gt' =>
                'Quantity must be greater than zero.',

            'details.*.saleQty.gt' =>
                'Chicks sale quantity must be greater than zero.',
        ];
    }
}
