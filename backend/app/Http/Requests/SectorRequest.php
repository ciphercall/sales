<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SectorRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'name' => 'required|string|max:255',
            'sectorCode' => [
                'nullable',
                'integer',
                Rule::unique('sectors', 'sectorCode')->ignore($this->route('sector')),
            ],
            'description' => 'nullable|string|max:500',
            // 'isFarm' => 'nullable',
            'isFarm' => 'sometimes|required|integer|in:0,1',
            'isSalesPoint' => 'sometimes|required|integer|in:0,1',
            'feedDepotCost' => 'nullable',
            'chicksDepotCost' => 'nullable',
            'sectorType' => 'nullable',
            'inchargeName' => 'nullable',
            'inchargePhone' => 'nullable',
            'inchargeAddress' => 'nullable',
            'storeType' => 'nullable',
            'status' => 'nullable|string|max:255',
        ];
    }
}