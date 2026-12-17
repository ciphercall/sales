<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TrImageResource;
use App\Models\TrImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class TrImageController extends Controller
{
    /**
     * Display transaction image list.
     */
    public function index0000(Request $request): JsonResponse
    {
        try {
            $query = TrImage::query();

            if ($request->filled('id')) {
                $query->where('id', $request->id);
            }

            if ($request->filled('trType')) {
                $query->where('trType', $request->trType);
            }

            if ($request->filled('trId')) {
                $query->where('trId', $request->trId);
            }

            if ($request->filled('trfId')) {
                $query->where('trfId', $request->trfId);
            }

            if ($request->filled('imageId')) {
                $query->where('imageId', $request->imageId);
            }

            if ($request->filled('date')) {
                $query->whereDate('date', $request->date);
            }

            if ($request->filled('startDate')) {
                $query->whereDate('date', '>=', $request->startDate);
            }

            if ($request->filled('endDate')) {
                $query->whereDate('date', '<=', $request->endDate);
            }

            if ($request->filled('crBy')) {
                $query->where('crBy', $request->crBy);
            }

            if ($request->filled('appBy')) {
                $query->where('appBy', $request->appBy);
            }

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            $limit = min(
                max((int) $request->get('limit', 100), 1),
                500
            );

            $data = $query
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Transaction images fetched successfully.',
                'data' => TrImageResource::collection($data),
            ]);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to fetch transaction images.', 500);
        }
    }

    public function index(Request $request): JsonResponse
    {
        try {
            $query = TrImage::query();

            if ($request->filled('id')) {
                $query->where('id', $request->id);
            }

            if ($request->filled('trType')) {
                $query->where('trType', $request->trType);
            }

            if ($request->filled('trId')) {
                $query->where('trId', $request->trId);
            }

            /*
             * Optional batch filter for index pages.
             *
             * Example:
             * ?trType=Payment%20Receive&trIds=37163,37162,37161
             */
            if ($request->filled('trIds')) {
                $trIds = $request->input('trIds');

                if (is_string($trIds)) {
                    $trIds = explode(',', $trIds);
                }

                $trIds = collect($trIds)
                    ->filter(fn($id) => is_numeric($id))
                    ->map(fn($id) => (int) $id)
                    ->unique()
                    ->values()
                    ->all();

                if (!empty($trIds)) {
                    $query->whereIn('trId', $trIds);
                }
            }

            if ($request->filled('trfId')) {
                $query->where('trfId', $request->trfId);
            }

            if ($request->filled('imageId')) {
                $query->where('imageId', $request->imageId);
            }

            if ($request->filled('date')) {
                $query->whereDate('date', $request->date);
            }

            if ($request->filled('startDate')) {
                $query->whereDate('date', '>=', $request->startDate);
            }

            if ($request->filled('endDate')) {
                $query->whereDate('date', '<=', $request->endDate);
            }

            if ($request->filled('crBy')) {
                $query->where('crBy', $request->crBy);
            }

            if ($request->filled('appBy')) {
                $query->where('appBy', $request->appBy);
            }

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            $limit = min(
                max((int) $request->get('limit', 100), 1),
                500
            );

            $data = $query
                ->orderByDesc('id')
                ->limit($limit)
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Transaction images fetched successfully.',
                'data' => TrImageResource::collection($data),
            ]);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to fetch transaction images.', 500);
        }
    }

    /**
     * Store compressed image.
     */
    /**
     * Store compressed image.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'trType' => 'required|string|max:100',
            'trId' => 'required|integer',
            'trfId' => 'nullable|string|max:255',
            'image' => 'required|image|mimes:jpg,jpeg,png,webp|max:10240',
            'date' => 'nullable|date',
            'crBy' => 'nullable|integer',
            'appBy' => 'nullable|integer',
            'status' => 'nullable|string|max:50',
        ]);

        DB::beginTransaction();

        $storedImage = null;

        try {

            /*
         * imageId remains UUID
         */
            $imageId = (string) Str::uuid();

            /*
         * Actual physical file will also remain UUID based.
         *
         * Example:
         * tr-images/2026/09/
         * c52c3052-fe0d-4867-bd8e-31e7c40d84f2.webp
         */
            $storedImage = $this->compressAndStoreImage(
                $request->file('image'),
                $imageId,
                75
            );

            /*
         * Get generated extension.
         * Normally this will be webp.
         */
            $extension = pathinfo(
                $storedImage['fileName'],
                PATHINFO_EXTENSION
            );

            /*
         * image column format:
         *
         * 1001-P1001.webp
         */
            $imageName = $this->makeTransactionImageName(
                (int) $validated['trId'],
                $validated['trfId'] ?? null,
                $extension
            );

            $trImage = TrImage::create([
                'trType' => $validated['trType'],

                'trId' => $validated['trId'],

                'trfId' => $validated['trfId']
                    ?? null,

                /*
             * Readable image name
             */
                'image' => $imageName,

                /*
             * UUID remains unchanged
             */
                'imageId' => $imageId,

                /*
             * Physical file path remains UUID based
             */
                'imagePath' => $storedImage['imagePath'],

                'date' => $validated['date']
                    ?? now()->toDateString(),

                'crBy' => $validated['crBy']
                    ?? auth()->id(),

                'appBy' => $validated['appBy']
                    ?? null,

                'status' => $validated['status']
                    ?? 'pending',
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Transaction image uploaded successfully.',
                'data' => new TrImageResource($trImage),
            ], 201);
        } catch (\Throwable $e) {

            DB::rollBack();

            /*
         * DB insert failed after physical
         * image was saved.
         */
            if (!empty($storedImage['imagePath'])) {
                Storage::disk('public')
                    ->delete($storedImage['imagePath']);
            }

            if ($e instanceof \App\Support\StorageWriteFailedException
                || $e instanceof \App\Support\StorageUnlinkedException) {
                return \App\Support\ApiError::storage($e);
            }

            if ($e instanceof \App\Support\ImageEngineUnavailableException) {
                return \App\Support\ApiError::from(
                    $e,
                    \App\Support\ApiError::IMAGE_ENGINE_UNAVAILABLE,
                    'The server could not process the image. Please contact support.'
                );
            }

            return \App\Support\ApiError::from($e, 'IMAGE_UPLOAD_FAILED', 'Failed to upload the transaction image.', 500);
        }
    }

    /**
     * Show single image.
     */
    public function show(int $id): JsonResponse
    {
        try {
            $trImage = TrImage::find($id);

            if (!$trImage) {
                return response()->json([
                    'success' => false,
                    'message' => 'Transaction image not found.',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' => 'Transaction image fetched successfully.',
                'data' => new TrImageResource($trImage),
            ]);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to fetch transaction image.', 500);
        }
    }

    /**
     * Update transaction image info / replace image.
     */
    public function update(
        Request $request,
        int $id
    ): JsonResponse {

        $validated = $request->validate([
            'trType' => 'sometimes|required|string|max:100',
            'trId' => 'sometimes|required|integer',
            'trfId' => 'nullable|string|max:255',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
            'date' => 'nullable|date',
            'crBy' => 'nullable|integer',
            'appBy' => 'nullable|integer',
            'status' => 'nullable|string|max:50',
        ]);

        DB::beginTransaction();

        $storedImage = null;

        try {

            $trImage = TrImage::find($id);

            if (!$trImage) {

                DB::rollBack();

                return response()->json([
                    'success' => false,
                    'message' => 'Transaction image not found.',
                ], 404);
            }

            /*
         * Keep old physical path.
         */
            $oldImagePath = $trImage->imagePath;

            /*
         * =====================================
         * Replace physical image if supplied
         * =====================================
         */
            if ($request->hasFile('image')) {

                /*
             * imageId remains UUID
             */
                $imageId = (string) Str::uuid();

                /*
             * Physical image also stays UUID based.
             */
                $storedImage = $this->compressAndStoreImage(
                    $request->file('image'),
                    $imageId,
                    75
                );

                /*
             * Update UUID
             */
                $trImage->imageId = $imageId;

                /*
             * Update actual storage path
             */
                $trImage->imagePath =
                    $storedImage['imagePath'];
            }

            /*
         * =====================================
         * Update normal fields
         * =====================================
         */

            if ($request->has('trType')) {
                $trImage->trType =
                    $validated['trType'];
            }

            if ($request->has('trId')) {
                $trImage->trId =
                    $validated['trId'];
            }

            if ($request->has('trfId')) {
                $trImage->trfId =
                    $validated['trfId'] ?? null;
            }

            if ($request->has('date')) {
                $trImage->date =
                    $validated['date'] ?? null;
            }

            if ($request->has('crBy')) {
                $trImage->crBy =
                    $validated['crBy'] ?? null;
            }

            if ($request->has('appBy')) {
                $trImage->appBy =
                    $validated['appBy'] ?? null;
            }

            if ($request->has('status')) {
                $trImage->status =
                    $validated['status'];
            }

            /*
         * =====================================
         * Generate readable image field
         * =====================================
         *
         * Actual imagePath may be:
         *
         * tr-images/2026/09/
         * 89215ec5-xxxx-xxxx.webp
         *
         * But image column becomes:
         *
         * 1001-P1001.webp
         */

            $extension = pathinfo(
                $trImage->imagePath ?? '',
                PATHINFO_EXTENSION
            );

            /*
         * Safety fallback.
         */
            if (!$extension) {
                $extension = 'webp';
            }

            $trImage->image =
                $this->makeTransactionImageName(
                    (int) $trImage->trId,
                    $trImage->trfId,
                    $extension
                );

            /*
         * Save DB changes.
         */
            $trImage->save();

            DB::commit();

            /*
         * If image replaced successfully,
         * delete old physical image.
         *
         * New image has another UUID path,
         * so there is no overwrite risk.
         */
            if (
                $request->hasFile('image') &&
                $oldImagePath &&
                $oldImagePath !== $trImage->imagePath
            ) {
                Storage::disk('public')
                    ->delete($oldImagePath);
            }

            return response()->json([
                'success' => true,
                'message' => 'Transaction image updated successfully.',
                'data' => new TrImageResource($trImage),
            ]);
        } catch (\Throwable $e) {

            DB::rollBack();

            /*
         * New physical image created,
         * but DB update failed.
         *
         * Delete only new image.
         * Old image remains safe.
         */
            if (!empty($storedImage['imagePath'])) {
                Storage::disk('public')
                    ->delete($storedImage['imagePath']);
            }

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update transaction image.', 500);
        }
    }

    /**
     * Delete image.
     */
    public function destroy(int $id): JsonResponse
    {
        DB::beginTransaction();

        try {
            $trImage = TrImage::find($id);

            if (!$trImage) {
                DB::rollBack();

                return response()->json([
                    'success' => false,
                    'message' => 'Transaction image not found.',
                ], 404);
            }

            $imagePath = $trImage->imagePath;

            $trImage->delete();

            DB::commit();

            if ($imagePath) {
                Storage::disk('public')
                    ->delete($imagePath);
            }

            return response()->json([
                'success' => true,
                'message' => 'Transaction image deleted successfully.',
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to delete transaction image.', 500);
        }
    }

    /**
     * Get images by transaction.
     */
    public function transactionImages(
        string $trType,
        int $trId
    ): JsonResponse {

        try {
            $data = TrImage::query()
                ->where('trType', $trType)
                ->where('trId', $trId)
                ->orderByDesc('id')
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Transaction images fetched successfully.',
                'data' => TrImageResource::collection($data),
            ]);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to fetch transaction images.', 500);
        }
    }

    /**
     * Compress and store image using native PHP GD.
     *
     * No Composer image package required.
     */
    private function compressAndStoreImage(
        UploadedFile $uploadedFile,
        string $imageId,
        int $quality = 75
    ): array {

        if (!extension_loaded('gd')) {
            throw new RuntimeException(
                'PHP GD extension is not enabled.'
            );
        }

        $sourcePath =
            $uploadedFile->getRealPath();

        if (
            !$sourcePath ||
            !is_file($sourcePath)
        ) {
            throw new RuntimeException(
                'Uploaded image temporary file was not found.'
            );
        }

        $imageInfo =
            @getimagesize($sourcePath);

        if (
            !$imageInfo ||
            empty($imageInfo['mime'])
        ) {
            throw new RuntimeException(
                'Invalid image file.'
            );
        }

        $mime =
            strtolower($imageInfo['mime']);

        /*
         * Read source image.
         */
        switch ($mime) {

            case 'image/jpeg':

                $sourceImage =
                    @imagecreatefromjpeg(
                        $sourcePath
                    );

                break;

            case 'image/png':

                $sourceImage =
                    @imagecreatefrompng(
                        $sourcePath
                    );

                break;

            case 'image/webp':

                if (
                    !function_exists(
                        'imagecreatefromwebp'
                    )
                ) {
                    throw new RuntimeException(
                        'This PHP GD build cannot read WebP images.'
                    );
                }

                $sourceImage =
                    @imagecreatefromwebp(
                        $sourcePath
                    );

                break;

            default:

                throw new RuntimeException(
                    'Only JPG, JPEG, PNG and WEBP images are allowed.'
                );
        }

        if (!$sourceImage) {
            throw new RuntimeException(
                'Unable to read uploaded image.'
            );
        }

        $originalWidth =
            imagesx($sourceImage);

        $originalHeight =
            imagesy($sourceImage);

        if (
            $originalWidth <= 0 ||
            $originalHeight <= 0
        ) {
            imagedestroy($sourceImage);

            throw new RuntimeException(
                'Invalid image dimensions.'
            );
        }

        /*
         * Maximum output size.
         *
         * Example:
         * 4000 x 3000
         * becomes approximately
         * 1920 x 1440.
         *
         * Smaller images are NOT enlarged.
         */
        $maxWidth = 1920;
        $maxHeight = 1920;

        $ratio = min(
            1,
            $maxWidth / $originalWidth,
            $maxHeight / $originalHeight
        );

        $newWidth = max(
            1,
            (int) round(
                $originalWidth * $ratio
            )
        );

        $newHeight = max(
            1,
            (int) round(
                $originalHeight * $ratio
            )
        );

        $newImage =
            imagecreatetruecolor(
                $newWidth,
                $newHeight
            );

        if (!$newImage) {

            imagedestroy($sourceImage);

            throw new RuntimeException(
                'Unable to create resized image.'
            );
        }

        /*
         * Preserve transparent background
         * for PNG / WebP.
         */
        if (
            in_array(
                $mime,
                [
                    'image/png',
                    'image/webp'
                ],
                true
            )
        ) {
            imagealphablending(
                $newImage,
                false
            );

            imagesavealpha(
                $newImage,
                true
            );

            $transparent =
                imagecolorallocatealpha(
                    $newImage,
                    0,
                    0,
                    0,
                    127
                );

            imagefilledrectangle(
                $newImage,
                0,
                0,
                $newWidth,
                $newHeight,
                $transparent
            );
        }

        /*
         * Resize image.
         */
        $resampled =
            imagecopyresampled(
                $newImage,
                $sourceImage,

                0,
                0,
                0,
                0,

                $newWidth,
                $newHeight,

                $originalWidth,
                $originalHeight
            );

        if (!$resampled) {

            imagedestroy($sourceImage);
            imagedestroy($newImage);

            throw new RuntimeException(
                'Unable to resize uploaded image.'
            );
        }

        /*
         * Generate compressed image in memory.
         *
         * Prefer WebP.
         */
        ob_start();

        if (
            function_exists('imagewebp')
        ) {

            $extension = 'webp';

            $quality = max(
                0,
                min($quality, 100)
            );

            $success =
                imagewebp(
                    $newImage,
                    null,
                    $quality
                );
        } elseif (
            $mime === 'image/jpeg'
        ) {

            /*
             * Fallback for server without
             * WebP write support.
             */
            $extension = 'jpg';

            $quality = max(
                0,
                min($quality, 100)
            );

            $success =
                imagejpeg(
                    $newImage,
                    null,
                    $quality
                );
        } else {

            /*
             * PNG fallback.
             *
             * PNG compression:
             * 0 = no compression
             * 9 = maximum compression
             */
            $extension = 'png';

            $success =
                imagepng(
                    $newImage,
                    null,
                    6
                );
        }

        $binaryImage =
            ob_get_clean();

        /*
         * Release server memory.
         */
        imagedestroy($sourceImage);
        imagedestroy($newImage);

        if (
            !$success ||
            $binaryImage === false ||
            $binaryImage === ''
        ) {
            throw new RuntimeException(
                'Image compression failed.'
            );
        }

        /*
         * Final file name.
         */
        $fileName =
            $imageId . '.' . $extension;

        /*
         * Folder example:
         *
         * tr-images/2026/09
         */
        $folder =
            'tr-images/' .
            now()->format('Y/m');

        $imagePath =
            $folder . '/' . $fileName;

        /*
         * Save compressed image.
         */
        $saved =
            Storage::disk('public')->put(
                $imagePath,
                $binaryImage
            );

        if (!$saved) {
            throw new RuntimeException(
                'Unable to store compressed image.'
            );
        }

        return [
            'fileName' => $fileName,
            'imagePath' => $imagePath,
        ];
    }


    private function makeTransactionImageName(
        int $trId,
        ?string $trfId,
        string $extension = 'webp'
    ): string {

        /*
         * trId is integer, so it is already safe.
         */
        $fileName = (string) $trId;

        /*
         * trfId optional.
         *
         * Remove unsafe file-name characters.
         */
        if (
            $trfId !== null &&
            trim($trfId) !== ''
        ) {

            $safeTrfId = preg_replace(
                '/[^A-Za-z0-9_-]/',
                '-',
                trim($trfId)
            );

            $fileName .= '-' . $safeTrfId;
        }

        /*
         * Example:
         * 1001-P1001.webp
         */
        return $fileName .
            '.' .
            strtolower($extension);
    }
}
