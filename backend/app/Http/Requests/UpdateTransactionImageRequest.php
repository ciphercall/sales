<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTransactionImageRequest extends FormRequest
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
            'transaction_id' => 'sometimes|nullable|string|max:128',
            'camera_no' => 'sometimes|nullable|string|max:16',

            'captured_at' => 'sometimes|nullable|date',

            'image' => 'sometimes|nullable|image|max:10240',

            'image_path' => 'sometimes|nullable|string',
            'storage_backend' => 'sometimes|nullable|string|max:32',
            'content_type' => 'sometimes|nullable|string|max:64',

            'size_bytes' => 'sometimes|nullable|integer|min:0',
            'checksum_sha256' => 'sometimes|nullable|string|max:64',
            'ingest_status' => 'sometimes|nullable|string|max:32',

            'extra_meta' => 'sometimes|nullable|array',

            'weighing_id' => 'sometimes|nullable|integer',
            'sector_id' => 'sometimes|nullable|integer',

            'mode' => 'sometimes|nullable|string|max:255',
        ];
    }
}
