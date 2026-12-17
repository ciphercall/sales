<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreTransactionImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (
            $this->has('extra_meta') &&
            is_string($this->extra_meta)
        ) {
            $decoded = json_decode($this->extra_meta, true);

            if (json_last_error() === JSON_ERROR_NONE) {
                $this->merge([
                    'extra_meta' => $decoded,
                ]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'transaction_id' => 'nullable|string|max:128',
            'camera_no' => 'nullable|string|max:16',

            'captured_at' => 'nullable|date',

            // Actual uploaded image
            'image' => 'nullable|image|max:10240',

            // If image already exists somewhere
            'image_path' => 'nullable|string',
            'storage_backend' => 'nullable|string|max:32',
            'content_type' => 'nullable|string|max:64',

            'size_bytes' => 'nullable|integer|min:0',
            'checksum_sha256' => 'nullable|string|max:64',
            'ingest_status' => 'nullable|string|max:32',

            'extra_meta' => 'nullable|array',

            'weighing_id' => 'nullable|integer',
            'sector_id' => 'nullable|integer',

            'mode' => 'nullable|string|max:255',
        ];
    }
}
