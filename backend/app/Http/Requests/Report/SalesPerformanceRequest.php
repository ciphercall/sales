<?php

namespace App\Http\Requests\Report;

use Illuminate\Foundation\Http\FormRequest;

class SalesPerformanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'start' => ['required', 'date'],
            'end' => ['required', 'date', 'after_or_equal:start'],

            'types' => ['nullable', 'array'],
            'types.*' => ['in:egg,feed,chicks'],

            'group_by' => 'nullable|in:total,monthly',

            // single
            'categoryId' => ['nullable', 'integer'],

            // multi
            'categoryIds' => ['nullable', 'array'],
            'categoryIds.*' => ['integer'],
        ];
    }

    public function filters(): array
    {
        $types = $this->input('types', ['egg', 'feed', 'chicks']);
        if (empty($types)) {
            $types = ['egg', 'feed', 'chicks'];
        }

        $categoryIds = $this->input('categoryIds', []);
        $single = $this->input('categoryId');

        if (!is_array($categoryIds)) {
            $categoryIds = [];
        }

        if (!is_null($single)) {
            $categoryIds[] = (int) $single;
        }

        $categoryIds = array_values(array_unique(array_map('intval', $categoryIds)));

        // group_by default total
        $groupBy = $this->input('group_by', 'total');
        $groupBy = in_array($groupBy, ['total', 'monthly'], true) ? $groupBy : 'total';

        return [
            'start' => $this->input('start'),
            'end' => $this->input('end'),
            'types' => $types,
            'category_ids' => $categoryIds,
            'group_by' => $groupBy,
        ];
    }
}