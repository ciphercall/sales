<?php

namespace App\Http\Resources\WeightScale;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;
use Illuminate\Filesystem\FilesystemAdapter;

class TransactionImageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $imageUrl = null;

        if ($this->image_path && $this->storage_backend) {
            try {
                /** @var FilesystemAdapter $disk */
                $disk = Storage::disk($this->storage_backend);

                $imageUrl = $disk->url($this->image_path);
            } catch (\Throwable $e) {
                $imageUrl = null;
            }
        }

        return [
            'id' => $this->id,

            'transaction_id' => $this->transaction_id,
            'camera_no' => $this->camera_no,

            'captured_at' => $this->captured_at
                ? $this->captured_at->format('Y-m-d H:i:s')
                : null,

            'image_path' => $this->image_path,
            'image_url' => $imageUrl,

            'storage_backend' => $this->storage_backend,
            'content_type' => $this->content_type,
            'size_bytes' => $this->size_bytes,
            'checksum_sha256' => $this->checksum_sha256,
            'ingest_status' => $this->ingest_status,

            'extra_meta' => $this->extra_meta,

            'weighing_id' => $this->weighing_id,
            'sector_id' => $this->sector_id,
            'mode' => $this->mode,

            'created_at' => $this->created_at
                ? $this->created_at->format('Y-m-d H:i:s')
                : null,

            'updated_at' => $this->updated_at
                ? $this->updated_at->format('Y-m-d H:i:s')
                : null,
        ];
    }
}
