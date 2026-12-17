<?php

namespace App\Http\Controllers\Api\Integration\WeightTransactions;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTransactionImageRequest;
use App\Http\Requests\UpdateTransactionImageRequest;
use App\Http\Resources\WeightScale\TransactionImageResource;
use App\Models\TransactionImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class TransactionImageController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | List
    |--------------------------------------------------------------------------
    */
    public function index(Request $request)
    {
        try {
            $limit = (int) $request->get('limit', 100);
            $limit = max(1, min($limit, 500));

            $query = TransactionImage::query();

            if ($request->filled('transaction_id')) {
                $query->where(
                    'transaction_id',
                    $request->transaction_id
                );
            }

            if ($request->filled('camera_no')) {
                $query->where(
                    'camera_no',
                    $request->camera_no
                );
            }

            if ($request->filled('weighing_id')) {
                $query->where(
                    'weighing_id',
                    $request->weighing_id
                );
            }

            if ($request->filled('sector_id')) {
                $query->where(
                    'sector_id',
                    $request->sector_id
                );
            }

            if ($request->filled('mode')) {
                $query->where(
                    'mode',
                    $request->mode
                );
            }

            if ($request->filled('ingest_status')) {
                $query->where(
                    'ingest_status',
                    $request->ingest_status
                );
            }

            if ($request->filled('start_date')) {
                $query->whereDate(
                    'captured_at',
                    '>=',
                    $request->start_date
                );
            }

            if ($request->filled('end_date')) {
                $query->whereDate(
                    'captured_at',
                    '<=',
                    $request->end_date
                );
            }

            $rows = $query
                ->orderByDesc('captured_at')
                ->orderByDesc('id')
                ->paginate($limit);

            return TransactionImageResource::collection($rows);
        } catch (\Throwable $e) {

            Log::error('Transaction Image List Error', [
                'error' => $e->getMessage(),
            ]);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */
    public function store(StoreTransactionImageRequest $request)
    {
        DB::beginTransaction();

        try {
            $data = $request->validated();

            // Request field only, DB column না
            unset($data['image']);

            /*
            |--------------------------------------------------------------------------
            | Image upload থাকলে automatic metadata generate
            |--------------------------------------------------------------------------
            */
            if ($request->hasFile('image')) {

                $file = $request->file('image');

                $disk = $request->input(
                    'storage_backend',
                    'public'
                );

                $checksum = hash_file(
                    'sha256',
                    $file->getRealPath()
                );

                $size = $file->getSize();
                $contentType = $file->getMimeType();

                $folder = 'transaction-images/' .
                    now()->format('Y/m/d');

                $path = $file->store(
                    $folder,
                    $disk
                );

                $data['image_path'] = $path;
                $data['storage_backend'] = $disk;
                $data['content_type'] = $contentType;
                $data['size_bytes'] = $size;
                $data['checksum_sha256'] = $checksum;

                if (empty($data['ingest_status'])) {
                    $data['ingest_status'] = 'stored';
                }
            }

            /*
            |--------------------------------------------------------------------------
            | Defaults
            |--------------------------------------------------------------------------
            */
            $data['captured_at'] =
                $data['captured_at'] ?? now();

            $data['ingest_status'] =
                $data['ingest_status'] ?? 'pending';

            $row = TransactionImage::create($data);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Transaction image created successfully.',
                'data' => new TransactionImageResource(
                    $row->fresh()
                ),
            ], 201);
        } catch (\Throwable $e) {

            DB::rollBack();

            Log::error('Transaction Image Store Error', [
                'error' => $e->getMessage(),
            ]);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Transaction image could not be created.', 500);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Show
    |--------------------------------------------------------------------------
    */
    public function show($id)
    {
        try {
            $row = TransactionImage::findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => new TransactionImageResource($row),
            ], 200);
        } catch (\Throwable $e) {

            return response()->json([
                'success' => false,
                'message' => 'Transaction image not found.',
            ], 404);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */
    public function update(
        UpdateTransactionImageRequest $request,
        $id
    ) {
        DB::beginTransaction();

        try {
            $row = TransactionImage::findOrFail($id);

            $data = $request->validated();

            unset($data['image']);

            $oldPath = null;
            $oldDisk = null;

            /*
            |--------------------------------------------------------------------------
            | New image upload হলে
            |--------------------------------------------------------------------------
            */
            if ($request->hasFile('image')) {

                $file = $request->file('image');

                $disk = $request->input(
                    'storage_backend',
                    $row->storage_backend ?: 'public'
                );

                $oldPath = $row->image_path;
                $oldDisk = $row->storage_backend;

                $checksum = hash_file(
                    'sha256',
                    $file->getRealPath()
                );

                $folder = 'transaction-images/' .
                    now()->format('Y/m/d');

                $path = $file->store(
                    $folder,
                    $disk
                );

                $data['image_path'] = $path;
                $data['storage_backend'] = $disk;
                $data['content_type'] = $file->getMimeType();
                $data['size_bytes'] = $file->getSize();
                $data['checksum_sha256'] = $checksum;
                $data['ingest_status'] =
                    $data['ingest_status'] ?? 'stored';
            }

            $row->update($data);

            DB::commit();

            /*
            |--------------------------------------------------------------------------
            | DB successful হওয়ার পর old file delete
            |--------------------------------------------------------------------------
            */
            if (
                $oldPath &&
                $oldDisk &&
                $oldPath !== $row->image_path
            ) {
                try {
                    Storage::disk($oldDisk)->delete($oldPath);
                } catch (\Throwable $e) {
                    Log::warning(
                        'Old transaction image delete failed',
                        [
                            'path' => $oldPath,
                            'error' => $e->getMessage(),
                        ]
                    );
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Transaction image updated successfully.',
                'data' => new TransactionImageResource(
                    $row->fresh()
                ),
            ], 200);
        } catch (\Throwable $e) {

            DB::rollBack();

            Log::error('Transaction Image Update Error', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Transaction image could not be updated.', 500);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Delete
    |--------------------------------------------------------------------------
    */
    public function destroy($id)
    {
        try {
            $row = TransactionImage::findOrFail($id);

            $imagePath = $row->image_path;
            $disk = $row->storage_backend;

            $row->delete();

            if ($imagePath && $disk) {
                try {
                    Storage::disk($disk)->delete($imagePath);
                } catch (\Throwable $e) {
                    Log::warning(
                        'Transaction image file delete failed',
                        [
                            'path' => $imagePath,
                            'error' => $e->getMessage(),
                        ]
                    );
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Transaction image deleted successfully.',
            ], 200);
        } catch (\Throwable $e) {

            return response()->json([
                'success' => false,
                'message' => 'Transaction image not found.',
            ], 404);
        }
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'ingest_status' => 'required|string|in:pending,stored,failed',
        ]);

        try {
            $row = TransactionImage::findOrFail($id);

            $oldStatus = $row->ingest_status;
            $newStatus = $request->ingest_status;

            // Same status হলে unnecessary update বন্ধ
            if ($oldStatus === $newStatus) {
                return response()->json([
                    'success' => true,
                    'message' => 'Status is already ' . $newStatus . '.',
                    'data' => [
                        'id' => $row->id,
                        'ingest_status' => $row->ingest_status,
                    ],
                ], 200);
            }

            $row->ingest_status = $newStatus;
            $row->save();

            return response()->json([
                'success' => true,
                'message' => 'Transaction image status updated successfully.',
                'data' => [
                    'id' => $row->id,
                    'transaction_id' => $row->transaction_id,
                    'ingest_status' => $row->ingest_status,
                ],
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {

            return response()->json([
                'success' => false,
                'message' => 'Transaction image not found.',
            ], 404);
        } catch (\Throwable $e) {

            \Log::error('Transaction Image Status Update Error', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Status update failed.', 500);
        }
    }
}
