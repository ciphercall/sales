<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use App\Http\Requests\LiveBird\LbStockAdjustmentRequest;
use App\Http\Resources\LiveBird\LbStockAdjustmentResource;
use App\Models\LbStockAdjustment;
use App\Models\Product;
use App\Models\Sector;
use App\Models\Category;
use App\Models\SubCategory;
use App\Models\ChildCategory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use App\Services\LbProductionLedgerService;
use App\Services\LbStockService;
use App\Services\CacheService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Models\SalesEmployeeFlat;
use Illuminate\Support\Facades\Log;

class LbStockAdjustmentController extends Controller
{
    protected $ledgerService;
    protected $lbStockService;
    protected $cacheService;

    /**
     * Inject services into the controller.
     *
     * @param  LbProductionLedgerService  $ledgerService
     * @param  LbStockService  $lbStockService
     * @param  CacheService  $cacheService
     * @return void
     */
    public function __construct(LbProductionLedgerService $ledgerService, LbStockService $lbStockService, CacheService $cacheService)
    {
        $this->ledgerService = $ledgerService;
        $this->lbStockService = $lbStockService;
        $this->cacheService = $cacheService;
    }

    /**
     * Display a listing of the feed stock adjustments.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    
    public function index(Request $request)
    {
        $startDate = $request->startDate ?? now()->subMonth()->format('Y-m-d');
        $endDate = $request->endDate ?? now()->format('Y-m-d');

        $adjId           = $request->adjId;
        $productId       = $request->productId;
        $sectorId        = $request->sectorId;
        $adjCategory     = $request->adjCategory;
        $status          = $request->status;
        $childCategoryId = $request->childCategoryId;
        $categoryId = $request->categoryId;
        $limit           = $request->input('limit', 100); // Default 100 items per page


        $query = LbStockAdjustment::query();


        if ($categoryId !== null && $categoryId !== '') {
            $request->validate([
                'categoryId' => 'integer|in:2,3',
            ]);

            $query->whereHas('product', function ($q) use ($categoryId) {
                $q->where('categoryId', $categoryId);
            });
        }


        // Filter by adjId
        if ($adjId) {
            $query->where('adjId', 'LIKE', '%' . $adjId . '%');
        }

        // Filter by childCategoryId
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('productId', $productIds);
        }

        // Filter by productId
        if ($productId) {
            $query->where('productId', $productId);
        }

        // Filter by sectorId
        if ($sectorId) {
            $query->where('sectorId', $sectorId);
        }

        // Filter by adjCategory
        if ($adjCategory) {
            // Corrected the syntax by removing the 'operator:' named parameter
            $query->where('adjCategory', $adjCategory);
        }

        // Filter date
        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch adjustments with eager loading of related data
        $adjustments = $query->with(['product', 'childCategory'])->latest()->paginate($limit);

         // Return paginated response
         return response()->json([
            'message' => 'Success!',
            'data' => LbStockAdjustmentResource::collection($adjustments),
            'meta' => [
                'current_page' => $adjustments->currentPage(),
                'last_page'    => $adjustments->lastPage(),
                'per_page'     => $adjustments->perPage(),
                'total'        => $adjustments->total(),
            ]
        ], 200);
    }

   
   

    public function store(LbStockAdjustmentRequest $request)
    {
        DB::beginTransaction();

        try {
            // Extract general adjustment data from the request
            $salesPoint = $request->salesPoint;
            $adjustmentDate = $request->adjustmentDate;
            $adjCategory = $request->adjCategory;

            // Initialize an array to store all generated adjIds
            $adjIds = [];

            // Iterate over each 'fields' entry
            foreach ($request->fields as $field) {

                // Generate a unique adjustment ID for this pair
                $adjId = 'LAJ'
                    . now()->format('y')
                    . now()->format('m')
                    . str_pad(
                        LbStockAdjustment::max('id') + 1,
                        4,
                        '0',
                        STR_PAD_LEFT
                    );

                // First product adjustment
                LbStockAdjustment::create([
                    'adjId' => $adjId,
                    'sectorId' => $salesPoint,
                    'productId' => $field['firstProductId'],
                    'date' => $adjustmentDate,

                    // KG Quantity
                    'initialQty' => $field['originalFirstProductStock'],
                    'adjQty' => $field['adjustStock'],
                    'finalQty' =>
                        $field['originalFirstProductStock']
                        - $field['adjustStock'],

                    // PCS Quantity
                    'initialPcsQty' => $field['originalFirstProductPcsStock'],
                    'adjPcsQty' => $field['adjustPcsStock'],
                    'finalPcsQty' =>
                        $field['originalFirstProductPcsStock']
                        - $field['adjustPcsStock'],

                    'adjType' => $field['firstProductAdjustmentType'],
                    'adjCategory' => $adjCategory,
                    'note' => $field['remarks'],
                    'crBy' => auth()->id(),
                    'status' => 'pending',
                ]);

                // Second product adjustment
                LbStockAdjustment::create([
                    'adjId' => $adjId,
                    'sectorId' => $salesPoint,
                    'productId' => $field['secondProductId'],
                    'date' => $adjustmentDate,

                    // KG Quantity
                    'initialQty' => $field['originalSecondProductStock'],
                    'adjQty' => $field['adjustStock'],
                    'finalQty' =>
                        $field['originalSecondProductStock']
                        + $field['adjustStock'],

                    // PCS Quantity
                    'initialPcsQty' => $field['originalSecondProductPcsStock'],
                    'adjPcsQty' => $field['adjustPcsStock'],
                    'finalPcsQty' =>
                        $field['originalSecondProductPcsStock']
                        + $field['adjustPcsStock'],

                    'adjType' => $field['secondProductAdjustmentType'],
                    'adjCategory' => $adjCategory,
                    'note' => $field['remarks'],
                    'crBy' => auth()->id(),
                    'status' => 'pending',
                ]);

                // Store the generated adjId
                $adjIds[] = $adjId;
            }

            // Commit the transaction
            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Live Bird adjustments created successfully.',
                'adjIds' => $adjIds,
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' =>
                    'An error occurred while creating the live bird adjustment.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    public function show(string $adjId): AnonymousResourceCollection|JsonResponse
    {
        // Retrieve all rows matching the adjId with eager loading for relationships
        $feedAdjs = LbStockAdjustment::where('adjId', $adjId)
            ->with(['sector', 'product', 'createdBy', 'approvedBy']) // Eager load relationships
            ->orderBy('id', 'asc') // Order rows by ID
            ->get();

        // Check if records exist
        if ($feedAdjs->isEmpty()) {
            return response()->json(['message' => 'Live Bird Adjustments not found'], 404);
        }

        // Return the collection of resources
        return LbStockAdjustmentResource::collection($feedAdjs);
    }

   
     public function update(Request $request, string $adjId)
    {
        DB::beginTransaction();
        try {
            // Retrieve all adjustments with the same adjId, ordered by ID (smaller ID first)
            $feedAdjustments = LbStockAdjustment::where('adjId', $adjId)->orderBy('id')->get();

            if ($feedAdjustments->isEmpty()) {
                return response()->json(['error' => 'Live Bird adjustments not found'], 404);
            }

            // Check if any adjustment is approved
            if ($feedAdjustments->contains('status', 'approved')) {
                return response()->json(['error' => 'Approved adjustments cannot be updated'], 403);
            }

            // Ensure there are exactly two rows to update
            if ($feedAdjustments->count() !== 2) {
                return response()->json(['error' => 'Invalid adjustment data. Exactly two rows are required.'], 400);
            }

            // Map adjustments to the first and second product
            $firstAdjustment = $feedAdjustments[0]; // Row with the smaller ID
            $secondAdjustment = $feedAdjustments[1]; // Row with the larger ID

            // Update the first product adjustment
            $firstAdjustment->update([
                'sectorId' => $request->salesPoint,
                'productId' => $request->fields[0]['firstProductId'],
                'date' => $request->adjustmentDate,
                'initialQty' => $request->fields[0]['originalFirstProductStock'],
                'adjQty' => $request->fields[0]['adjustStock'],
                'finalQty' => $request->fields[0]['originalFirstProductStock'] - $request->fields[0]['adjustStock'],
                'adjType' => $request->fields[0]['firstProductAdjustmentType'],
                'adjCategory' => $request->adjCategory,
                'note' => $request->fields[0]['remarks'],
                //'crBy' => $request->adjustmentBy,
                'appBy' => auth()->id(),
            ]);

            // Update the second product adjustment
            $secondAdjustment->update([
                'sectorId' => $request->salesPoint,
                'productId' => $request->fields[0]['secondProductId'],
                'date' => $request->adjustmentDate,
                'initialQty' => $request->fields[0]['originalSecondProductStock'],
                'adjQty' => $request->fields[0]['adjustStock'],
                'finalQty' => $request->fields[0]['originalSecondProductStock'] + $request->fields[0]['adjustStock'],
                'adjType' => $request->fields[0]['secondProductAdjustmentType'],
                'adjCategory' => $request->adjCategory,
                'note' => $request->fields[0]['remarks'],
                //'crBy' => $request->adjustmentBy,
                'appBy' => auth()->id(),
            ]);

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Live Bird adjustments updated successfully.',
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update feed adjustments.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    
    public function updateStatus(Request $request, $adjId)
    {
        $request->validate([
            'status' => 'required|in:pending,approved,declined',
        ]);

        DB::beginTransaction();

        try {
            $feedAdjustments = LbStockAdjustment::where('adjId', $adjId)
                ->orderBy('id', 'asc')
                ->lockForUpdate()
                ->get();

            if ($feedAdjustments->isEmpty()) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Live Bird adjustments not found'
                ], 404);
            }

            if ($feedAdjustments->count() !== 2) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Exactly two adjustments are required for this operation.'
                ], 400);
            }

            foreach ($feedAdjustments as $feedAdj) {
                if ($feedAdj->status === 'approved') {
                    DB::rollBack();

                    return response()->json([
                        'message' => 'Approved adjustments cannot be modified.'
                    ], 403);
                }
            }

            // First row: Deduction
            $deductionAdj = $feedAdjustments[0];

            // Second row: Addition
            $additionAdj = $feedAdjustments[1];

            // Update status and approver
            $deductionAdj->status = $request->status;
            $deductionAdj->appBy = auth()->id();

            $additionAdj->status = $request->status;
            $additionAdj->appBy = auth()->id();

            // Only approved adjustments affect stock and ledger
            if ($request->status === 'approved') {

                // ==================================
                // First Product: KG + PCS Deduction
                // ==================================

                

             $this->lbStockService->FeedstoreOrUpdateStockdeDuction(
                $deductionAdj->sectorId,
                $deductionAdj->productId,
                $deductionAdj->adjQty,
                $deductionAdj->date,
                null,
                null,
                null,
                $deductionAdj->adjPcsQty ?? 0
            );

                // Existing KG Ledger Deduction
                
                $this->ledgerService->createFeedStockAdjLedgerEntry(
                    $deductionAdj->sectorId,
                    $deductionAdj->productId,
                    $deductionAdj->adjId,
                    'StockAdjustment',
                    $deductionAdj->date,

                    // KG Deduction
                    -$deductionAdj->adjQty,

                    'Live Bird adjustment - Stock deduction',

                    // Existing optional category fields
                    null,
                    null,
                    null,

                    // PCS Deduction
                    -($deductionAdj->adjPcsQty ?? 0)
                );

                // ==================================
                // Second Product: KG + PCS Addition
                // ==================================

                $this->lbStockService->FeedstoreOrUpdateStock(
                    $additionAdj->sectorId,
                    $additionAdj->productId,
                    $additionAdj->adjQty,
                    $additionAdj->adjPcsQty ?? 0,
                    $additionAdj->date
                );

                // Existing KG Ledger Addition
               
                $this->ledgerService->createFeedStockAdjLedgerEntryAdd(
                    $additionAdj->sectorId,
                    $additionAdj->productId,
                    $additionAdj->adjId,
                    'StockAdjustment',
                    $additionAdj->date,

                    // KG Addition
                    $additionAdj->adjQty,

                    'Live Bird adjustment - Stock addition',

                    // PCS Addition
                    $additionAdj->adjPcsQty ?? 0
                );

            }

            // Save both adjustments
            $deductionAdj->save();
            $additionAdj->save();

            DB::commit();

            // Clear cache after successful transaction
            $this->cacheService->clearAllCache();

            return response()->json([
                'message' => 'Live Bird adjustment status updated successfully.'
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update Live Bird Adjustment status and stock.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    
    /**
     * Remove the specified live bird stock adjustment from storage.
     *
     * @param  int  $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $feedAdj = LbStockAdjustment::find($id);

        if (!$feedAdj) {
            return response()->json(['message' => 'Live Bird adjustment not found'], 404);
        }

        if ($feedAdj->status === 'approved') {
            return response()->json(['message' => 'Approved adjustments cannot be deleted'], 403);
        }

        $feedAdj->delete();

        return response()->json(['message' => 'Live Bird adjustment deleted successfully'], 200);
    }


    //
    
public function getLbAdjustmentDetails($id)
{
    try {
        // Step 1: Retrieve adjustment record
        $feedAdjRecord = LbStockAdjustment::with([
            'product.category',
            'product.subCategory',
            'product.childCategory',
            'sector'
        ])->find($id);

        if (!$feedAdjRecord) {
            return response()->json([
                'message' => 'LbStockAdjustment not found'
            ], 404);
        }

        // Step 2: Get adjustment ID
        $adjId = $feedAdjRecord->adjId;

        // Step 3: Retrieve all records with same adjId
        $adjustments = LbStockAdjustment::with([
            'product.category',
            'product.subCategory',
            'product.childCategory',
            'sector'
        ])
        ->where('adjId', $adjId)
        ->get();

        if ($adjustments->isEmpty()) {
            return response()->json([
                'message' => 'No adjustments found for the given adjId'
            ], 404);
        }

        // Step 4: Transform adjustments
        $adjustmentsArray = $adjustments->map(function ($item) {
            return [
                'id' => $item->id,
                'adjId' => $item->adjId,
                'sectorId' => $item->sectorId,
                'productId' => $item->productId,

                'date' => Carbon::parse($item->date)
                    ->toDateString(),

                // Existing KG Quantity
                'initialQty' => $item->initialQty,
                'adjQty' => $item->adjQty,
                'finalQty' => $item->finalQty,

                // NEW PCS Quantity
                'initialPcsQty' => $item->initialPcsQty,
                'adjPcsQty' => $item->adjPcsQty,
                'finalPcsQty' => $item->finalPcsQty,

                // Existing Fields
                'adjType' => $item->adjType,
                'note' => $item->note,
                'crBy' => $item->crBy,
                'appBy' => $item->appBy,
                'status' => $item->status,
                'adjCategory' => $item->adjCategory,

                'created_at' => Carbon::parse($item->created_at)
                    ->toDateTimeString(),

                'updated_at' => Carbon::parse($item->updated_at)
                    ->toDateTimeString(),
            ];
        })->toArray();

        // Step 5: Retrieve sector name
        $sectorName = $adjustments->first()->sector->name ?? 'N/A';

        // Step 6: Retrieve product category details
        $product = $adjustments->first()->product;

        if (!$product) {
            return response()->json([
                'message' => 'Product not found'
            ], 404);
        }

        $categoryName = $product->category->name ?? 'N/A';

        $subCategoryName =
            $product->subCategory->subCategoryName ?? 'N/A';

        $childCategoryName =
            $product->childCategory->childCategoryName ?? 'N/A';

        // Step 7: Get employee name from SalesEmployeeFlat
        // Old external HRM API removed

        $employeeName = 'N/A';

        $crById = $adjustments->first()->crBy;

        if ($crById) {
            $employee = SalesEmployeeFlat::where(
                'employeeId',
                $crById
            )->first();

            if ($employee) {
                $employeeName = $employee->employeeName ?? 'N/A';
            }
        }

        // Step 8: Return response
        return response()->json([
            'Sales Point' => $sectorName,
            'Product Category' => $categoryName,
            'SubCategory' => $subCategoryName,
            'Child Category' => $childCategoryName,
            'Adjustment Category' =>
                $adjustments->first()->adjCategory,

            'Adjustment Date' => Carbon::parse(
                $adjustments->first()->date
            )->toDateString(),

            'Adjusted By' => $employeeName,

            'Adjustments' => $adjustmentsArray,
        ], 200);

    } catch (\Exception $e) {
        Log::error(
            'Error in getLbAdjustmentDetails: ' . $e->getMessage()
        );

        return response()->json([
            'message' => 'An unexpected error occurred.',
            'error' => $e->getMessage(),
        ], 500);
    }
}

}
