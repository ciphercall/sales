<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class TrImageResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        // Do not hand out a URL that 404s: a missing storage:link or a deleted
        // file otherwise renders as a broken image with no diagnosis.
        $exists = $this->imagePath
            ? \App\Support\StorageGuard::exists($this->imagePath)
            : false;

        return [
            'id' => $this->id,

            'trType' => $this->trType,
            'trId' => $this->trId,
            'trfId' => $this->trfId,

            'image' => $this->image,
            'imageId' => $this->imageId,
            'imagePath' => $this->imagePath,

            'imageUrl' => $exists
                ? asset('storage/' . $this->imagePath)
                : null,
            'imageMissing' => filled($this->imagePath) && ! $exists,

            'date' => $this->date?->format('Y-m-d'),

            'crBy' => $this->crBy,
            'appBy' => $this->appBy,

            'status' => $this->status,

            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
            'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
        ];
    }
}
