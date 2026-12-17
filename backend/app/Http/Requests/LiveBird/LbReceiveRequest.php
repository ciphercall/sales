<?php

namespace App\Http\Requests\LiveBird;

use Illuminate\Foundation\Http\FormRequest;

class LbReceiveRequest extends FormRequest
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
            // 'transferId' => 'required|integer',
            'transferFrom' => 'required|integer',
            'recHead' => 'required|string',
            'recStore' => 'required|integer',
            'chalanNo' => 'required|string',
            'date' => 'required|date',
            'remarks' => 'nullable|string|max:500',
            'unLoadBy' => 'nullable|integer|exists:labour_infos,id',
            'labourGroupId' => 'nullable',
            'labourBill' => 'nullable',
            'isLabourBill' => 'nullable',
            'details' => 'required|array',
            'details.*.productId' => 'required|integer',
            // 'details.*.trQty' => 'required|integer',
            //'details.*.rQty' => 'required|integer',
            // 'details.*.deviationQty' => 'required|integer',
            'details.*.batchNo' => 'nullable|string',
            'details.*.note' => 'nullable|string',
        ];
    }
}
