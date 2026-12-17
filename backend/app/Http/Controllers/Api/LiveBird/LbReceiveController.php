<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use App\Http\Requests\LiveBird\LbReceiveRequest;
use App\Http\Resources\LiveBird\LbReceiveResource;
use App\Models\LbReceive;
use App\Models\LbReceiveDetail;
use App\Services\LbProductionLedgerService;
use App\Services\LbStockService;
use Illuminate\Http\Request;
use App\Services\CacheService;
use Illuminate\Support\Facades\DB;
use App\Services\LabourDetailsAddService;
use App\Traits\SectorFilter;
use App\Models\Product;
use App\Models\LbTransfer;
use Illuminate\Validation\ValidationException;

class LbReceiveController extends Controller
{
    use SectorFilter;

    protected $ledgerService;
    protected $lbStockService;
    protected $cacheService;

    protected $labourDetailsAddService;
    public function __construct(LbProductionLedgerService $ledgerService, LbStockService $lbStockService, CacheService $cacheService, LabourDetailsAddService $labourDetailsAddService)
    {
        $this->ledgerService = $ledgerService;
        $this->lbStockService = $lbStockService;
        $this->cacheService = $cacheService;
        $this->labourDetailsAddService = $labourDetailsAddService;
    }

    public function index(Request $request)
    {
        $startDate = $request->startDate ?? now()->subMonth()->format('Y-m-d');
        $endDate = $request->endDate ?? now()->format('Y-m-d');

        $recId = $request->recId;
        $transferFrom = $request->transferFrom;
        $recStore = $request->recStore;
        $status = $request->status;
        $productId = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $limit = $request->input('limit', 100);

        $query = LbReceive::query();
        $query->whereHas('details.product', function ($q) {
            $q->whereIn('categoryId', [2, 3]);
        });

        // ✅ Sector-based filter
        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (!empty($sectorIds)) {
                $query->where(function ($q) use ($sectorIds) {
                    $q->whereIn('transferFrom', $sectorIds)
                        ->orWhereIn('recStore', $sectorIds);
                });
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // Filters
        if ($recId) {
            $query->where('recId', 'LIKE', '%' . $recId . '%');
        }

        if ($transferFrom) {
            $query->where('transferFrom', $transferFrom);
        }

        if ($recStore) {
            $query->where('recStore', $recStore);
        }

        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        if ($status) {
            $query->where('status', $status);
        }

        if ($productId) {
            $query->whereHas('details', function ($q) use ($productId) {
                $q->where('productId', $productId);
            });
        }

        if ($childCategoryId) {
            $query->whereHas('details.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }

        // Eager load
        $receives = $query->with(['details.product.childCategory'])
            ->orderBy('created_at', 'desc')
            ->paginate($limit);

        return response()->json([
            'message' => 'Success!',
            'data' => LbReceiveResource::collection($receives),
            'meta' => [
                'current_page' => $receives->currentPage(),
                'last_page'    => $receives->lastPage(),
                'per_page'     => $receives->perPage(),
                'total'        => $receives->total(),
            ]
        ], 200);
    }


    public function store0000(LbReceiveRequest $request)
    {
        DB::beginTransaction();
        try {
            // ---- Validation: Check if transferId already exists
            $exists = LbReceive::where('transferId', $request->transferId)->exists();
            if ($exists) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'This Transfer ID already has a Bird Receive created. Duplicate not allowed.'
                ], 422); // Unprocessable Entity
            }
            // Create Bird transfer record
            $lbReceive = LbReceive::create([
                'recId' => $request->recId,
                'transferId' => $request->transferId,
                //'transferFrom' => $request->transferFrom['id'] ?? null, // Store only the ID
                'transferFrom' => $request->transferFrom, // Store only the ID
                'recHead' => $request->recHead,
                'recStore' => $request->recStore,
                'chalanNo' => $request->chalanNo,
                'date' => $request->date,
                'unLoadBy' => $request->unLoadBy,
                'labourGroupId' => $request->labourGroupId,
                'labourBill' => $request->labourBill,
                'isLabourBill' => $request->boolean('isLabourBill') ? 'true' : 'false',
                'remarks' => $request->remarks,
                'crBy' => auth()->id(),
                'appBy' => null,
                'status' => 'pending',
            ]);

            // Create lb transfer details
            foreach ($request->details as $detail) {
                LbReceiveDetail::create([
                    'receiveId' => $lbReceive->id,
                    'productId' => $detail['productId'],
                    'trQty' => $detail['trQty'],
                    'trPcsQty' => $detail['trPcsQty'],
                    'rQty' => $detail['rQty'],
                    'rPcsQty' => $detail['rPcsQty'],
                    'deviationQty' => $detail['deviationQty'],
                    'batchNo' => $detail['batchNo'],
                    'note' => $detail['note'],
                ]);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Bird Receive created successfully.',
                'data' => new LbReceiveResource($lbReceive)
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while creating the bird transfer.', 500);
        }
    }

      public function store(LbReceiveRequest $request)
    {
        DB::beginTransaction();
        try {
            // ---- Validation: Check if transferId already exists
            $exists = LbReceive::where('transferId', $request->transferId)->exists();
            if ($exists) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'This Transfer ID already has a Bird Receive created. Duplicate not allowed.'
                ], 422); // Unprocessable Entity
            }

            // Validate Receive products against original Transfer
            $this->validateTransferReceiveProducts(
                (int) $request->transferId,
                $request->input('details', [])
            );

            // Create Bird transfer record
            $lbReceive = LbReceive::create([
                'recId' => $request->recId,
                'transferId' => $request->transferId,
                //'transferFrom' => $request->transferFrom['id'] ?? null, // Store only the ID
                'transferFrom' => $request->transferFrom, // Store only the ID
                'recHead' => $request->recHead,
                'recStore' => $request->recStore,
                'chalanNo' => $request->chalanNo,
                'date' => $request->date,
                'unLoadBy' => $request->unLoadBy,
                'labourGroupId' => $request->labourGroupId,
                'labourBill' => $request->labourBill,
                'isLabourBill' => $request->boolean('isLabourBill') ? 'true' : 'false',
                'remarks' => $request->remarks,
                'crBy' => auth()->id(),
                'appBy' => null,
                'status' => 'pending',
            ]);

            // Create lb transfer details
            foreach ($request->details as $detail) {
                LbReceiveDetail::create([
                    'receiveId' => $lbReceive->id,
                    'productId' => $detail['productId'],
                    'trQty' => $detail['trQty'],
                    'trPcsQty' => $detail['trPcsQty'],
                    'rQty' => $detail['rQty'],
                    'rPcsQty' => $detail['rPcsQty'],
                    'deviationQty' => $detail['deviationQty'],
                    'batchNo' => $detail['batchNo'],
                    'note' => $detail['note'],
                ]);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Bird Receive created successfully.',
                'data' => new LbReceiveResource($lbReceive)
            ], 201);
        }  catch (ValidationException $e) {
            DB::rollBack();
            throw $e;
            } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while creating the bird transfer.', 500);
        }
    }

    public function show($id)
    {
        $lbReceive = LbReceive::with('details')->firstWhere('id', $id);
        if (!$lbReceive) {
            return response()->json(['message' => 'Bird receive not found'], 404);
        }
        return new LbReceiveResource($lbReceive);
    }


    public function update0000(LbReceiveRequest $request, $id)
    {
        $lbReceive = LbReceive::findOrFail($id);

        if ($lbReceive->status === 'approved') {
            return response()->json([
                'error' => 'This record is approved and cannot be updated.'
            ], 403);
        }

        DB::beginTransaction();
        try {
            // Update birdReceive record
            $lbReceive->update($request->validated());

            // Update LbReceiveDetail records
            LbReceiveDetail::where('receiveId', $lbReceive->id)->delete();
            foreach ($request->details as $detail) {
                LbReceiveDetail::create(array_merge($detail, ['receiveId' => $lbReceive->id]));
            }

            DB::commit();
            return new LbReceiveResource($lbReceive->load('details'));
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


public function update(LbReceiveRequest $request, $id)
    {
        $lbReceive = LbReceive::findOrFail($id);

        if ($lbReceive->status === 'approved') {
            return response()->json([
                'error' => 'This record is approved and cannot be updated.'
            ], 403);
        }

        DB::beginTransaction();
        try {

            $this->validateTransferReceiveProducts(
            (int) $request->input('transferId', $lbReceive->transferId),
            $request->input('details', [])
            );

            // Update birdReceive record
            $lbReceive->update($request->validated());

            // Update LbReceiveDetail records
            LbReceiveDetail::where('receiveId', $lbReceive->id)->delete();
            foreach ($request->details as $detail) {
                LbReceiveDetail::create(array_merge($detail, ['receiveId' => $lbReceive->id]));
            }

            DB::commit();
            return new LbReceiveResource($lbReceive->load('details'));
            } catch (ValidationException $e) {
            DB::rollBack();
            throw $e;
            } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function updateStatus(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            // Bird receive find out
            $lbReceive = LbReceive::with([
                'details',
                'lbTransfers'
            ])->find($id);

            if (!$lbReceive) {
                DB::rollBack();

                return response()->json([
                    'status'  => 'error',
                    'message' => 'Bird receive not found.'
                ], 404);
            }

            // Validate status
            $request->validate([
                'status' => 'required|string|in:approved,pending,declined'
            ]);

            if (in_array($lbReceive->status, ['approved', 'declined'])) {
                DB::rollBack();

                return response()->json([
                    'status'  => 'error',
                    'message' => 'Cannot update status of an approved or declined Bird receive.'
                ], 403);
            }

            if ($request->status === 'approved') {
                foreach ($lbReceive->details as $detail) {
                    $productId = $detail->productId;
                    $trQty     = (float) $detail->trQty;
                    $rQty      = (float) $detail->rQty;
                    $trPcsQty = (float) ($detail->trPcsQty ?? 0);
                    $rPcsQty  = (float) ($detail->rPcsQty ?? 0);

                    $product = Product::select(
                        'categoryId',
                        'subCategoryId',
                        'childCategoryId'
                    )->find($productId);

                    if (!$product) {
                        throw new \Exception(
                            "Product not found for product ID {$productId}."
                        );
                    }

                    $categoryId      = (int) $product->categoryId;
                    $subCategoryId   = $product->subCategoryId;
                    $childCategoryId = $product->childCategoryId;

                    /*
                     * Live Bird = categoryId 2
                     * Cull Bird = categoryId 3
                     */
                    $isLiveBird = $categoryId === 2;
                    $isCullBird = $categoryId === 3;

                    if (!$isLiveBird && !$isCullBird) {
                        throw new \Exception(
                            "Product ID {$productId} is not a Live Bird or Cull Bird product."
                        );
                    }

                    /*
                     * --------------------------------------------
                     * FROM SIDE: transferFrom
                     * --------------------------------------------
                     */

                    /*
                    * KG LOCK RELEASE
                    */
                    DB::table('lb_stocks')
                        ->where('sectorId', $lbReceive->transferFrom)
                        ->where('productId', $productId)
                        ->decrement('lockQty', $trQty);

                    /*
                    * PCS LOCK RELEASE
                    */
                    DB::table('lb_stocks')
                        ->where('sectorId', $lbReceive->transferFrom)
                        ->where('productId', $productId)
                        ->decrement(
                            'lockPcsQty',
                            $trPcsQty
                        );

                    // Negative lockQty prevent
                    DB::table('lb_stocks')
                        ->where('sectorId', $lbReceive->transferFrom)
                        ->where('productId', $productId)
                        ->update([
                            'lockQty' => DB::raw('GREATEST("lockQty", 0)'),
                            'lockPcsQty' => DB::raw('GREATEST("lockPcsQty", 0)'),
                            'updated_at' => now(),
                        ]);

                    /*
                     * Source sector- latest approved ledger
                     * closing balance
                    * SOURCE LEDGER KG CLOSING
                     */
                    $lastClosingBalance = DB::table('lb_production_ledgers')
                        ->where('sectorId', $lbReceive->transferFrom)
                        ->where('productId', $productId)
                        ->where('status', 'approved')
                        ->orderBy('id', 'desc')
                        ->value('closingBalance') ?? 0;

                    $newClosingBalance =
                        (float) $lastClosingBalance - $trQty;

                    /*
                 * ============================================
                 * SOURCE LEDGER PCS CLOSING
                 * ============================================
                 */

                    $lastPcsClosingBalance = DB::table(
                        'lb_production_ledgers'
                    )
                        ->where(
                            'sectorId',
                            $lbReceive->transferFrom
                        )
                        ->where(
                            'productId',
                            $productId
                        )
                        ->where(
                            'status',
                            'approved'
                        )
                        ->orderBy(
                            'id',
                            'desc'
                        )
                        ->value(
                            'pcsClosingBalance'
                        ) ?? 0;


                    $newPcsClosingBalance =
                        (float) $lastPcsClosingBalance
                        - $trPcsQty;


                    $trId = $lbReceive->lbTransfers->trId ?? null;

                    if ($trId) {
                        DB::table('lb_production_ledgers')
                            ->where('transactionId', $trId)
                            ->where('sectorId', $lbReceive->transferFrom)
                            ->where('productId', $productId)
                            ->update([
                                /*
                                * KG
                                */
                                'lockQty'        => 0,
                                'closingBalance' => $newClosingBalance,

                                /*
                                * PCS
                                */
                                'lockPcsQty' => 0,

                                'pcsClosingBalance' => $newPcsClosingBalance,

                                'remarks'        => $isLiveBird
                                    ? 'Live Bird Transfer received'
                                    : 'Cull Bird Transfer received',

                                'appBy'          => auth()->id(),
                                'status'         => 'approved',
                                'updated_at'     => now(),
                            ]);

                        DB::table('lb_transfers')
                            ->where('trId', $trId)
                            ->update([
                                'status'     => 'received',
                                'updated_at' => now(),
                            ]);
                    }

                    /*
                     * --------------------------------------------
                     * TO SIDE: recStore
                     * --------------------------------------------
                     */

                    $trType = $isLiveBird
                        ? 'LiveBirdReceive'
                        : 'CullBirdReceive';

                    $remarks = $isLiveBird
                        ? 'Live Bird Receive'
                        : 'Cull Bird Receive';

                    $this->ledgerService->createFeedReceiveLedgerEntry(
                        $lbReceive->recStore,
                        $productId,
                        $lbReceive->recId,
                        $trType,
                        $lbReceive->date,
                        $trQty,

                        $remarks,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId,
                        $trPcsQty,

                    );



                    $this->lbStockService->FeedstoreOrUpdateStock(
                        $lbReceive->recStore,
                        $productId,
                        $trQty,
                        $trPcsQty,
                        $lbReceive->date,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );

                    /*
                     * Labour details
                     */
                    if (!empty($lbReceive->unLoadBy)) {
                        $this->labourDetailsAddService->addLabourDetail(
                            labourId: $lbReceive->unLoadBy,
                            depotId: $lbReceive->recStore,
                            transactionId: $lbReceive->recId,
                            transactionType: 'productionReceive',
                            workType: $remarks,
                            tDate: $lbReceive->date,
                            qty: $rQty,
                            status: 'approved'
                        );
                    }
                }
            }

            $lbReceive->status = $request->status;
            $lbReceive->appBy  = auth()->id();
            $lbReceive->save();

            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => 'Bird receive status updated successfully.',
                'data'    => $lbReceive
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating Bird receive: ', 500);
        }
    }


    public function destroy($id)
    {
        $lbReceive = LbReceive::find($id);
        if (!$lbReceive) {
            return response()->json(['message' => 'Bird Receive not found'], 404);
        }
        $lbReceive->delete();
        return response()->json([
            'message' => 'bird Transfer deleted successfully',
        ], 200);
    }

    private function validateTransferReceiveProducts(
    int $transferId,
    array $receiveDetails
): void {
    // Get original transfer and its products from database
    $transfer = LbTransfer::with('details')
        ->find($transferId);

    if (!$transfer) {
        throw ValidationException::withMessages([
            'transferId' => [
                'Selected Bird Transfer was not found.'
            ],
        ]);
    }

    // Original transfer product IDs
    $transferProducts = $transfer->details
        ->pluck('productId')
        ->map(fn ($id) => (int) $id)
        ->sort()
        ->values()
        ->all();

    // Submitted receive product IDs
    $receiveProducts = collect($receiveDetails)
        ->pluck('productId')
        ->map(fn ($id) => (int) $id)
        ->sort()
        ->values()
        ->all();

    if (empty($transferProducts) || empty($receiveProducts)) {
        throw ValidationException::withMessages([
            'details' => [
                'Transfer and Receive must contain valid products.'
            ],
        ]);
    }

    // Strict product matching
    if ($transferProducts !== $receiveProducts) {
        throw ValidationException::withMessages([
            'details' => [
                'Product mismatch! Receive products must exactly match the selected Bird Transfer products. Please reselect the Transfer ID and try again.'
            ],
        ]);
    }
}

}
