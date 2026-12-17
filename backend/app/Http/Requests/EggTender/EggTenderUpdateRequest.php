<?php

namespace App\Http\Requests\EggTender;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EggTenderUpdateRequest extends FormRequest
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
            'tenderDate' => 'required|date',
            'categoryId' => 'nullable|integer|exists:categories,id',
            'sectorId' => 'required|integer|exists:sectors,id',
            'bidStartAt' => 'required|date',
            'bidEndAt' => 'required|date|after:bidStartAt',
            'contactTimeFrom' => 'required|string|max:10',
            'contactTimeTo' => 'required|string|max:10',
            'replyTo' => 'nullable|string|max:20',
            'status' => 'nullable|in:draft,pending,running,closed',
            'smsBody' => 'nullable|string|max:2000',
            'showUpcoming' => 'nullable|boolean',

            'dealerIds' => 'sometimes|required|array|min:1',
            'dealerIds.*' => [
                'required',
                'integer',
                // Any active dealer may be tendered, not only the Egg group.
                Rule::exists('dealers', 'id')->where(fn ($query) => $query->where('status', 'active')),
            ],

            'items' => 'sometimes|required|array|min:1',
            'items.*.productId' => 'required|integer|exists:products,id',
            'items.*.unitOfferPrice' => 'required|numeric|gt:0|max:999999999999',
            'items.*.quantity' => 'required|numeric|gt:0|max:999999999999',
            'items.*.unitId' => 'nullable|integer|exists:units,id',
        ];
    }
}
