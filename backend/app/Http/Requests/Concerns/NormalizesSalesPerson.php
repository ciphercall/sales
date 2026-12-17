<?php

namespace App\Http\Requests\Concerns;

trait NormalizesSalesPerson
{
    protected function prepareForValidation(): void
    {
        if (!$this->has('salesPerson')) {
            return;
        }

        $salesPerson = $this->input('salesPerson');

        if ($salesPerson === null) {
            return;
        }

        if (is_array($salesPerson) || is_object($salesPerson)) {
            return;
        }

        $normalized = trim((string) $salesPerson);

        $this->merge([
            'salesPerson' => $normalized === '' ? null : $normalized,
        ]);
    }
}
