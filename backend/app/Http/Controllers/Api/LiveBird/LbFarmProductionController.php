<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Resources\LiveBird\LbFarmProductionResource;
use App\Models\LbFarmProduction;
use App\Models\Product;
use App\Http\Controllers\Api\Log;
use App\Http\Requests\LiveBird\LbFarmProductionRequest;
use App\Http\Requests\LbFarmProductionUpdateRequest;
use Illuminate\Support\Facades\DB;
use App\Services\CacheService;
use App\Services\LbProductionLedgerService;
use App\Services\LbStockService;

class LbFarmProductionController extends Controller
{
    protected $feedLedgerService;
    protected $feedStockService;
    protected $cacheService;


    // Inject both LbProductionLedgerService and LbStockService
    public function __construct(LbProductionLedgerService $feedLedgerService, LbStockService $feedStockService, CacheService $cacheService)
    {
        $this->feedLedgerService = $feedLedgerService;
        $this->feedStockService = $feedStockService;
        $this->cacheService = $cacheService;
    }


    public function index(Request $request)
    {
        // Set default start date to two months ago and end date to today
        $startDate = $request->startDate ?? now()->subMonths(2)->startOfMonth()->format('Y-m-d');
        $endDate = $request->endDate ?? now()->endOfMonth()->format('Y-m-d');

        $productionId    = $request->productionId;
        $productId       = $request->productId;
        $sectorId        = $request->sectorId;
        $categoryId      = $request->categoryId;
        $status          = $request->status;
        $childCategoryId = $request->childCategoryId;
        $limit           = $request->input('limit', 100); // Default 100 items per page


        // Initialize the query builder
        // $query = LbFarmProduction::query()
        // ->where('categoryId', 2);

        $query = LbFarmProduction::query()
            ->whereIn('categoryId', [2, 3]);
        // Track whether any filters are applied
        $isFiltered = false;

        // Filter by productionId
        if (isset($productionId) && $productionId !== '') {
            $query->where('productionId', 'LIKE', '%' . $productionId . '%');
            $isFiltered = true;
        }


        // Filter by childCategoryId
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('productId', $productIds);
        }

        // Filter by productId
        if (isset($productId) && $productId !== '') {
            $query->where('productId', $productId);
            $isFiltered = true;
        }

        // Filter by sectorId
        if (isset($sectorId) && $sectorId !== '') {
            $query->where('sectorId', $sectorId);
            $isFiltered = true;
        }

        // Filter by categoryId
        if (isset($categoryId) && $categoryId !== '') {
            $query->where('categoryId', $categoryId);
            $isFiltered = true;
        }

        // Filter by date range (default to last 2 months)
        if ($startDate && $endDate) {
            $query->whereBetween('productionDate', [$startDate, $endDate]);
            $isFiltered = true;
        }

        // Filter by status
        if (isset($status) && $status !== '') {
            $query->where('status', $status);
            $isFiltered = true;
        }

        // Log the generated query for debugging
        // \Log::info($query->toSql());

        // Fetch filtered data
        //$productions = $query->latest()->get();
        $productions = $query->with(['product', 'childCategory'])->latest()->paginate($limit);

        // Check if any production data was found
        if ($productions->isEmpty()) {
            return response()->json(['message' => 'No Feed Farm Production found', 'data' => []], 200);
        }

        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => LbFarmProductionResource::collection($productions),
            'meta' => [
                'current_page' => $productions->currentPage(),
                'last_page'    => $productions->lastPage(),
                'per_page'     => $productions->perPage(),
                'total'        => $productions->total(),
            ]
        ], 200);
    }

    public function indexWSProduction(Request $request)
    {
        // Set default start date to two months ago and end date to today
        $startDate = $request->startDate ?? now()->subMonths(2)->startOfMonth()->format('Y-m-d');
        $endDate = $request->endDate ?? now()->endOfMonth()->format('Y-m-d');

        $productionId    = $request->productionId;
        $productId       = $request->productId;
        $sectorId        = $request->sectorId;
        $status          = $request->status;
        $childCategoryId = $request->childCategoryId;
        $limit           = $request->input('limit', 100); // Default 100 items per page


        // Initialize the query builder
        $query = LbFarmProduction::query()
            ->where('categoryId', 7);
        // Track whether any filters are applied
        $isFiltered = false;

        // Filter by productionId
        if (isset($productionId) && $productionId !== '') {
            $query->where('productionId', 'LIKE', '%' . $productionId . '%');
            $isFiltered = true;
        }


        // Filter by childCategoryId
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('productId', $productIds);
        }

        // Filter by productId
        if (isset($productId) && $productId !== '') {
            $query->where('productId', $productId);
            $isFiltered = true;
        }

        // Filter by sectorId
        if (isset($sectorId) && $sectorId !== '') {
            $query->where('sectorId', $sectorId);
            $isFiltered = true;
        }

        // Filter by date range (default to last 2 months)
        if ($startDate && $endDate) {
            $query->whereBetween('productionDate', [$startDate, $endDate]);
            $isFiltered = true;
        }

        // Filter by status
        if (isset($status) && $status !== '') {
            $query->where('status', $status);
            $isFiltered = true;
        }

        // Log the generated query for debugging
        // \Log::info($query->toSql());

        // Fetch filtered data
        //$productions = $query->latest()->get();
        $productions = $query->with(['product', 'childCategory'])->latest()->paginate($limit);

        // Check if any production data was found
        if ($productions->isEmpty()) {
            return response()->json(['message' => 'No Feed Farm Production found', 'data' => []], 200);
        }

        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => LbFarmProductionResource::collection($productions),
            'meta' => [
                'current_page' => $productions->currentPage(),
                'last_page'    => $productions->lastPage(),
                'per_page'     => $productions->perPage(),
                'total'        => $productions->total(),
            ]
        ], 200);
    }


    public function store(LbFarmProductionRequest $request)
    {
        $data = $request->all();
        $data['crBy'] = auth()->id();
        $rows = $data['rows'];
        try {

            foreach ($rows as $row) {

                $productionData = [
                    'sectorId' => $data['sectorId'],
                    'categoryId' => $data['categoryId'],
                    //'batchNo' => $data['batchNo'],
                    'batchNo' => $row['batchNo'],
                    'productionDate' => $data['productionDate'],
                    'expDate' => $data['expDate'],
                    'note' => $data['note'] ?? null, // Note can be null
                    'productId' => $row['productId'], // Product from the row
                    'qty' => $row['qty'], // Quantity from the row
                    //'pcsQty' => $row['pcsQty'],
                    'pcsQty' => $row['pcsQty'] ?? 0,
                    'crBy' => $data['crBy'], // Created by the authenticated user
                    'status' => 'pending', // Set default status
                ];

                // Insert the record into the database
                LbFarmProduction::create($productionData);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Production records added successfully'
            ], 201);
        } catch (\Exception $e) {
            // Catch any errors during the insertion process
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred', 500);
        }
    }



    public function show($id)
    {
        // Retrieve a specific record by ID
        $production = LbFarmProduction::find($id);
        if (!$production) {
            return response()->json(['message' => 'Production not found'], 404);
        }
        return new LbFarmProductionResource($production);
    }



    public function update(LbFarmProductionUpdateRequest $request, $id)
    {
        DB::beginTransaction();
        try {
            $production = LbFarmProduction::findOrFail($id);


            // Check if the status is 'approved'
            if ($production->status === 'approved') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Cannot update record because the status is approved.',
                ], 403);
            }
            $production->sectorId = $request->sectorId;
            $production->categoryId = $request->categoryId;
            $production->batchNo = $request->batchNo;
            $production->productionDate = $request->productionDate;
            $production->expDate = $request->expDate;
            $production->note = $request->note;
            $production->productId = $request->productId;
            $production->qty = $request->qty;
            $production->pcsQty = $request->pcsQty;

            // Update the record
            $production->save();

            // Return success response
            DB::commit();
            return response()->json([
                'status' => 'success',
                'message' => 'Record updated successfully',
                'data' => $production
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            // Handle error response
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating the record', 500);
        }
    }



    public function destroy($id)
    {
        DB::beginTransaction();
        try {
            $production = LbFarmProduction::findOrFail($id);
            if (!$production) {
                return response()->json(['message' => 'Production not found'], 404);
            }
            if ($production === 'approved') {
                return response()->json(['message' => 'Cannot delete record because the status is approved.'], 403);
            }
            $production->delete();
            DB::commit();
            return response()->json(['message' => 'Record deleted successfully'], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function updateStatus(Request $request, $id)
    {
        try {
            $production = LbFarmProduction::findOrFail($id);

            $request->validate([
                'status' => 'required|string|in:approved,declined,pending',
            ]);

            if ($production->status === 'approved') {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already approved and cannot be changed.',
                ], 400);
            }

            if ($production->status === $request->status) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already ' . $request->status,
                ], 400);
            }

            if ($request->status === 'approved') {

                // 🔹 এখানে product থেকে ক্যাটাগরি গুলো নিচ্ছি
                $product = Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                    ->find($production->productId);

                $categoryId     = $product->categoryId      ?? null;
                $subCategoryId  = $product->subCategoryId   ?? null;
                $childCategoryId = $product->childCategoryId ?? null;

                // আগের মত pending check
                $hasPendingEarlierRecords = LbFarmProduction::where('sectorId', $production->sectorId)
                    ->where('categoryId', $production->categoryId)
                    ->where('productionDate', '<', $production->productionDate)
                    ->where('status', 'pending')
                    ->exists();

                if ($hasPendingEarlierRecords) {
                    return response()->json([
                        'status'           => 'error',
                        'message'          => 'Cannot approve the production. There are pending records for earlier dates in the same sector and category.',
                        'sectorId'         => $production->sectorId,
                        'conflicting_date' => $production->productionDate,
                    ], 422);
                }

                // ✅ 1) Ledger entry তে category/sub/child পাঠাচ্ছি
                $this->feedLedgerService->createFeedLedgerEntry(
                    $production->sectorId,
                    $production->productId,
                    $production->productionId,
                    'Sector Production',
                    $production->productionDate,
                    $production->qty,
                    $production->pcsQty,
                    'Feed Production',
                    $categoryId,
                    $subCategoryId,
                    $childCategoryId
                );

                // ✅ 2) Stock update এও একই ক্যাটাগরি পাঠাচ্ছি
                $this->feedStockService->FeedstoreOrUpdateStock(
                    $production->sectorId,
                    $production->productId,
                    $production->qty,
                    $production->pcsQty,
                    $production->productionDate,
                    $categoryId,
                    $subCategoryId,
                    $childCategoryId
                );

                $production->update([
                    'status' => $request->status,
                    'appBy'  => auth()->id(),
                ]);
            } else {
                $production->update([
                    'status' => $request->status,
                    'appBy'  => auth()->id(),
                ]);
            }

            $this->cacheService->clearAllCache();

            return response()->json([
                'status'  => 'success',
                'message' => 'Status updated successfully.',
                'data'    => $production,
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating the status.', 500);
        }
    }



    public function updateMultiStatus(Request $request)
    {
        try {
            $request->validate([
                'status'  => 'required|string|in:approved,pending,declined',
                'ids'     => 'required|array',
                'ids.*'   => 'integer|exists:lb_farm_productions,id',
            ]);

            $ids            = $request->input('ids');
            $unchangedIds   = [];
            $dateSet        = [];
            $invalidDateIds = [];

            // ✅ আগেই approved গুলো ব্লক করব
            $alreadyApproved = LbFarmProduction::whereIn('id', $ids)
                ->where('status', 'approved')
                ->pluck('id')
                ->toArray();

            if (!empty($alreadyApproved)) {
                return response()->json([
                    'status'    => 'error',
                    'message'   => 'One or more records are already approved and cannot be updated.',
                    'unchanged' => $alreadyApproved,
                ], 422);
            }

            DB::beginTransaction();

            foreach ($ids as $id) {
                $production = LbFarmProduction::findOrFail($id);

                // ❌ invalid / null তারিখ
                if (is_null($production->productionDate)) {
                    $invalidDateIds[] = $production->id;
                    continue;
                }

                if ($request->status === 'approved') {

                    // 🔐 একই ব্যাচে ভিন্ন date approve করতে দিব না
                    $dateSet[$production->productionDate] = true;
                    if (count($dateSet) > 1) {
                        DB::rollBack();
                        return response()->json([
                            'status'           => 'error',
                            'message'          => 'Multiple productions with different dates cannot be approved together.',
                            'conflicting_date' => $production->productionDate,
                        ], 422);
                    }

                    // 🔍 আগের তারিখে pending আছে কি না (same sector + category)
                    $hasPendingEarlierRecords = LbFarmProduction::where('sectorId', $production->sectorId)
                        ->where('categoryId', $production->categoryId)
                        ->where('productionDate', '<', $production->productionDate)
                        ->where('status', 'pending')
                        ->exists();

                    if ($hasPendingEarlierRecords) {
                        DB::rollBack();
                        return response()->json([
                            'status'           => 'error',
                            'message'          => 'Cannot approve the production. There are pending records for earlier dates in the same sector.',
                            'sectorId'         => $production->sectorId,
                            'conflicting_date' => $production->productionDate,
                        ], 422);
                    }

                    // 🔹 Product থেকে ক্যাটাগরি নিলাম
                    $product = Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                        ->find($production->productId);

                    $categoryId      = $product->categoryId      ?? null;
                    $subCategoryId   = $product->subCategoryId   ?? null;
                    $childCategoryId = $product->childCategoryId ?? null;

                    // ✅ Ledger entry (with category/sub/child)
                    $this->feedLedgerService->createFeedLedgerEntry(
                        $production->sectorId,
                        $production->productId,
                        $production->productionId,
                        'Sector Production',
                        $production->productionDate,
                        $production->qty,
                        $production->pcsQty,
                        '',                // remarks
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );

                    // ✅ Stock update (with category/sub/child)
                    $this->feedStockService->FeedstoreOrUpdateStock(
                        $production->sectorId,
                        $production->productId,
                        $production->qty,
                        $production->pcsQty,
                        $production->productionDate,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );
                }

                // Status update (approved/pending/declined)
                $production->update([
                    'status' => $request->status,
                    'appBy'  => auth()->id(),
                ]);
            }

            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'status'        => 'success',
                'message'       => 'Status updated successfully for ' . count($ids) . ' record(s)',
                'unchanged'     => $unchangedIds,
                'invalid_dates' => $invalidDateIds,
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating the status and creating ledger entries', 500);
        }
    }

    public function getFeedTotalStockAndClosingBalance0000(Request $request)
    {
        // Validate input to ensure sectorId and productId are provided
        $validatedData = $request->validate([
            'sectorId' => 'required|integer',
            'productId' => 'required|integer',
        ]);

        $sectorId = $validatedData['sectorId'];
        $productId = $validatedData['productId'];

        // Get both the closing balance and lockQty from the ledger service
        $result = $this->feedLedgerService->getFeedTotalClosingBalance($sectorId, $productId);

        return response()->json([
            'status' => 'success',
            'lastClosingBalance' => $result['closingBalance'],  // Return the closing balance
            'lockQty' => $result['lockQty'],  // Return the lockQty
        ]);
    }


    public function getFeedTotalStockAndClosingBalance(Request $request)
    {
        // Validate input to ensure sectorId and productId are provided
        $validatedData = $request->validate([
            'sectorId' => 'required|integer',
            'productId' => 'required|integer',
        ]);

        $sectorId = $validatedData['sectorId'];
        $productId = $validatedData['productId'];

        // Get both the closing balance and lockQty from the ledger service
        $result = $this->feedLedgerService->getFeedTotalClosingBalance(
            $sectorId,
            $productId
        );

        return response()->json([
            'status' => 'success',

            'lastClosingBalance' => $result['closingBalance'],
            'lockQty' => $result['lockQty'],

            // NEW PCS
            'lastPcsClosingBalance' => $result['pcsClosingBalance'],
            'lockPcsQty' => $result['lockPcsQty'],
        ]);
    }
}
