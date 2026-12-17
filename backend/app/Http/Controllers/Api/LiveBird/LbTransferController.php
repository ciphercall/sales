<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use App\Http\Requests\LiveBird\LbTransferRequest;
use App\Http\Resources\LiveBird\LbTransferResource;
use App\Models\LbTransfer;
use App\Models\LbTransferDetail;
use App\Services\LbProductionLedgerService;
use App\Services\LbStockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\LbStock;
use App\Services\LabourDetailsAddService;
use App\Traits\SectorFilter;
use App\Models\Product;

class LbTransferController extends Controller
{
    protected $ledgerService;
    protected $lbStockService;
    protected $labourDetailsAddService;
    use SectorFilter;
    // Inject both LbProductionLedgerService and lbStockService
    public function __construct(LbProductionLedgerService $ledgerService, LbStockService $lbStockService, LabourDetailsAddService $labourDetailsAddService)
    {
        $this->ledgerService = $ledgerService;
        $this->lbStockService = $lbStockService;
        $this->labourDetailsAddService = $labourDetailsAddService;
    }
    public function index(Request $request)
    {
        $startDate = $request->startDate ?? now()->subMonths(2)->startOfMonth()->format('Y-m-d');
        $endDate = $request->endDate ?? now()->format('Y-m-d');

        $trId = $request->trId;
        $transferHead = $request->transferHead;
        $fromStore = $request->fromStore;
        $toStore = $request->toStore;
        $trType = $request->trType;
        $status = $request->status;
        $productId = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $limit = $request->input('limit', 100);

        $query = LbTransfer::query();
        //->where('categoryId', 2);
        $query->whereIn('categoryId', [2, 3]);


        // ✅ Apply sector-wise filter if not admin
        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (!empty($sectorIds)) {
                $query->where(function ($q) use ($sectorIds) {
                    $q->whereIn('fromStore', $sectorIds)
                        ->orWhereIn('toStore', $sectorIds);
                });
            } else {
                return response()->json([
                    'message' => 'No permission to view lb transfers.',
                    'data' => [],
                    'meta' => []
                ], 403);
            }
        }

        // ✅ Apply other filters
        if ($trId) {
            $query->where('trId', 'LIKE', '%' . $trId . '%');
        }

        if ($transferHead) {
            $query->where('transferHead', $transferHead);
        }

        if ($fromStore) {
            $query->where('fromStore', $fromStore);
        }

        if ($toStore) {
            $query->where('toStore', $toStore);
        }

        if ($trType) {
            $query->where('trType', $trType);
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

        // ✅ Load related models and paginate
        $lbtransfers = $query->with(['details.product.childCategory'])->latest()->paginate($limit);

        return response()->json([
            'message' => 'Success!',
            'data' => LbTransferResource::collection($lbtransfers),
            'meta' => [
                'current_page' => $lbtransfers->currentPage(),
                'last_page' => $lbtransfers->lastPage(),
                'per_page' => $lbtransfers->perPage(),
                'total' => $lbtransfers->total(),
            ]
        ], 200);
    }

    // public function indexCbTransfer(Request $request)
    // {
    //     $startDate = $request->startDate ?? now()->subMonths(2)->startOfMonth()->format('Y-m-d');
    //     $endDate = $request->endDate ?? now()->format('Y-m-d');

    //     $trId = $request->trId;
    //     $transferHead = $request->transferHead;
    //     $fromStore = $request->fromStore;
    //     $toStore = $request->toStore;
    //     $trType = $request->trType;
    //     $status = $request->status;
    //     $productId = $request->productId;
    //     $childCategoryId = $request->childCategoryId;
    //     $limit = $request->input('limit', 100);

    //     $query = LbTransfer::query()
    //         ->where('categoryId', 3);
    //     // $query->whereHas('details.product', function ($q) {
    //     //     $q->where('categoryId', 3);
    //     // });

    //     // ✅ Apply sector-wise filter if not admin
    //     $userId = auth()->id();
    //     $canPass = $this->adminFilter($userId);

    //     if (!$canPass) {
    //         $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

    //         if (!empty($sectorIds)) {
    //             $query->where(function ($q) use ($sectorIds) {
    //                 $q->whereIn('fromStore', $sectorIds)
    //                     ->orWhereIn('toStore', $sectorIds);
    //             });
    //         } else {
    //             return response()->json([
    //                 'message' => 'No permission to view cb transfers.',
    //                 'data' => [],
    //                 'meta' => []
    //             ], 403);
    //         }
    //     }

    //     // ✅ Apply other filters
    //     if ($trId) {
    //         $query->where('trId', 'LIKE', '%' . $trId . '%');
    //     }

    //     if ($transferHead) {
    //         $query->where('transferHead', $transferHead);
    //     }

    //     if ($fromStore) {
    //         $query->where('fromStore', $fromStore);
    //     }

    //     if ($toStore) {
    //         $query->where('toStore', $toStore);
    //     }

    //     if ($trType) {
    //         $query->where('trType', $trType);
    //     }

    //     if ($startDate && $endDate) {
    //         $query->whereBetween('date', [$startDate, $endDate]);
    //     }

    //     if ($status) {
    //         $query->where('status', $status);
    //     }

    //     if ($productId) {
    //         $query->whereHas('details', function ($q) use ($productId) {
    //             $q->where('productId', $productId);
    //         });
    //     }

    //     if ($childCategoryId) {
    //         $query->whereHas('details.product', function ($q) use ($childCategoryId) {
    //             $q->where('childCategoryId', $childCategoryId);
    //         });
    //     }

    //     // ✅ Load related models and paginate
    //     $cbtransfers = $query->with(['details.product.childCategory'])->latest()->paginate($limit);

    //     return response()->json([
    //         'message' => 'Success!',
    //         'data' => LbTransferResource::collection($cbtransfers),
    //         'meta' => [
    //             'current_page' => $cbtransfers->currentPage(),
    //             'last_page' => $cbtransfers->lastPage(),
    //             'per_page' => $cbtransfers->perPage(),
    //             'total' => $cbtransfers->total(),
    //         ]
    //     ], 200);
    // }


    public function store(LbTransferRequest $request)
    {
        DB::beginTransaction();
        try {
            // Create lb transfer record
            $lbTransfer = LbTransfer::create([
                'trId' => $request->trId,
                'transferHead' => $request->transferHead,
                'trType' => $request->trType,
                'fromStore' => $request->fromStore,
                'toStore' => $request->toStore,
                'transportType' => $request->transportType,
                'driverName' => $request->driverName,
                'mobile' => $request->mobile,
                'vehicleNo' => $request->vehicleNo,
                'date' => $request->date,
                'loadBy' => $request->loadBy,
                'labourGroupId' => $request->labourGroupId,
                'labourBill' => $request->labourBill,
                'isLabourBill' => $request->boolean('isLabourBill') ? 'true' : 'false',
                'categoryId' => $request->categoryId,
                'note' => $request->note,
                'crBy' => auth()->id(), // Assuming the user is logged in
                'appBy' => null,
                'status' => 'pending',
            ]);

            // Create lb transfer details
            foreach ($request->details as $detail) {
                LbTransferDetail::create([
                    'transferId' => $lbTransfer->id,
                    'productId' => $detail['productId'],
                    'qty' => $detail['qty'],
                    'pcsQty' => $detail['pcsQty'],
                    'transferFor' => $detail['transferFor'],
                    'note' => $detail['note'],
                ]);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Bird transfer created successfully.',
                'data' => new LbTransferResource($lbTransfer)
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while creating the Bird transfer.', 500);
        }
    }


    public function show($id)
    {
        $lbTransfer = LbTransfer::find($id);
        if (!$lbTransfer) {
            return response()->json(['message' => 'Bird Transfer not found'], 404);
        }
        return new LbTransferResource($lbTransfer);
    }


    public function update(LbTransferRequest $request, $id)
    {
        // Find the LbTransfer record by ID
        $lbTransfer = LbTransfer::find($id);

        if (!$lbTransfer) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bird transfer not found.'
            ], 404);
        }

        // Check if the status is 'approved', in which case it cannot be updated
        if (in_array($lbTransfer->status, ['approved', 'received'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cannot update an approved or received Bird transfer.'
            ], 403);  // HTTP status 403: Forbidden
        }

        DB::beginTransaction();
        try {
            // Update lb transfer record
            $lbTransfer->update([
                'transferHead' => $request->transferHead,
                'trType' => $request->trType,
                'fromStore' => $request->fromStore,
                'toStore' => $request->toStore,
                'transportType' => $request->transportType,
                'driverName' => $request->driverName,
                'mobile' => $request->mobile,
                'vehicleNo' => $request->vehicleNo,
                'date' => $request->date,
                'loadBy' => $request->loadBy,
                'labourGroupId' => $request->labourGroupId,
                'labourBill' => $request->labourBill,
                'isLabourBill' => $request->boolean('isLabourBill') ? 'true' : 'false',
                'categoryId' => $request->categoryId,
                'note' => $request->note,
                'appBy' => $request->appBy,
            ]);

            // Delete and recreate lb transfer details
            LbTransferDetail::where('transferId', $lbTransfer->id)->delete();
            foreach ($request->details as $detail) {
                LbTransferDetail::create([
                    'transferId' => $lbTransfer->id,
                    'productId' => $detail['productId'],
                    'qty' => $detail['qty'],
                    'pcsQty' => $detail['pcsQty'],
                    'transferFor' => $detail['transferFor'],
                    'note' => $detail['note'],
                ]);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Bird transfer updated successfully.',
                'data' => $lbTransfer->load('details')
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating the lb transfer.', 500);
        }
    }


    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|string|in:approved,pending,declined',
        ]);

        $lbTransfer = LbTransfer::with('details')->find($id);

        if (!$lbTransfer) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bird transfer not found.',
            ], 404);
        }

        if (in_array($lbTransfer->status, ['approved', 'received'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cannot update an approved or received Bird transfer.',
            ], 403);
        }

        DB::beginTransaction();

        try {
            if ($request->status === 'approved') {
                foreach ($lbTransfer->details as $detail) {
                    // qty = KG, pcsQty = PCS
                    $qty = (float) $detail->qty;
                    $pcsQty = (int) $detail->pcsQty;
                    $productId = $detail->productId;

                    if ($qty <= 0) {
                        throw new \Exception(
                            "Transfer KG must be greater than zero for product ID {$productId}."
                        );
                    }

                    $product = Product::select(
                        'id',
                        'categoryId',
                        'subCategoryId',
                        'childCategoryId'
                    )->find($productId);

                    if (!$product) {
                        throw new \Exception(
                            "Product not found for product ID {$productId}."
                        );
                    }

                    $categoryId = $product->categoryId;
                    $subCategoryId = $product->subCategoryId;
                    $childCategoryId = $product->childCategoryId;

                    /*
                     * lockForUpdate prevents two approvals from
                     * deducting the same stock simultaneously.
                     */
                    $stockRecord = DB::table('lb_stocks')
                        ->where('sectorId', $lbTransfer->fromStore)
                        ->where('productId', $productId)
                        ->orderByDesc('trDate')
                        ->orderByDesc('id')
                        ->lockForUpdate()
                        ->first();

                    if (!$stockRecord) {
                        throw new \Exception(
                            "Stock not found for product ID {$productId}."
                        );
                    }


                    // Existing KG
                    $availableStock = (float) $stockRecord->closing;
                    $currentLockQty = (float) ($stockRecord->lockQty ?? 0);

                    // NEW PCS
                    $availablePcsStock =
                        (float) ($stockRecord->pcsClosingBalance ?? 0);

                    $currentLockPcsQty =
                        (float) ($stockRecord->lockPcsQty ?? 0);


                    if ($qty > $availableStock) {
                        throw new \Exception(
                            "Transfer quantity {$qty} KG exceeds available stock {$availableStock} KG for product ID {$productId}."
                        );
                    }

                    // Existing KG
                    $newClosing = $availableStock - $qty;
                    $newLockQty = $currentLockQty + $qty;

                    // NEW PCS
                    $newPcsClosingBalance =
                        $availablePcsStock - $pcsQty;

                    $newLockPcsQty =
                        $currentLockPcsQty + $pcsQty;

                    $isToday = \Carbon\Carbon::parse(
                        $stockRecord->updated_at
                    )->isToday();

                    if ($isToday) {
                        DB::table('lb_stocks')
                            ->where('id', $stockRecord->id)
                            ->update([
                                // Existing KG
                                'lockQty' => $newLockQty,
                                'closing' => $newClosing,
                                // NEW PCS
                                'lockPcsQty' => $newLockPcsQty,
                                'pcsClosingBalance' => $newPcsClosingBalance,
                                'categoryId' => $categoryId
                                    ?? $stockRecord->categoryId,
                                'subCategoryId' => $subCategoryId
                                    ?? $stockRecord->subCategoryId,
                                'childCategoryId' => $childCategoryId
                                    ?? $stockRecord->childCategoryId,
                                'updated_at' => now(),
                            ]);
                    } else {
                        DB::table('lb_stocks')->insert([
                            'sectorId' => $lbTransfer->fromStore,
                            'productId' => $productId,
                            // Existing KG
                            'lockQty' => $newLockQty,
                            'closing' => $newClosing,
                            // NEW PCS
                            'lockPcsQty' => $newLockPcsQty,
                            'pcsClosingBalance' => $newPcsClosingBalance,

                            'trDate' => $lbTransfer->date,
                            'categoryId' => $categoryId,
                            'subCategoryId' => $subCategoryId,
                            'childCategoryId' => $childCategoryId,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    }

                    // Ledger quantity is KG + PCS
                    $this->ledgerService->createFeedTransferLedgerEntry(
                        $lbTransfer->fromStore,
                        $productId,
                        $lbTransfer->trId,
                        'productionTransfer',
                        $lbTransfer->date,
                        $qty,
                        'Bird transfer',
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId,

                        // NEW PCS
                        $pcsQty
                    );

                    if (!empty($lbTransfer->loadBy)) {
                        $this->labourDetailsAddService->addLabourDetail(
                            labourId: $lbTransfer->loadBy,
                            depotId: $lbTransfer->fromStore,
                            transactionId: $lbTransfer->trId,
                            transactionType: 'productionTransfer',
                            workType: 'Bird Transfer',
                            tDate: $lbTransfer->date,
                            qty: $qty,
                            status: 'approved'
                        );
                    }
                }
            }

            $lbTransfer->status = $request->status;

            if ($request->status === 'approved') {
                $lbTransfer->appBy = auth()->id();
            }

            $lbTransfer->save();

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Bird transfer status updated successfully.',
                'data' => $lbTransfer->fresh('details'),
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update Bird transfer status.', 500);
        }
    }



    public function destroy($id)
    {
        $lbTransfer = LbTransfer::find($id);
        if (!$lbTransfer) {
            return response()->json(['message' => 'Lb Transfer not found'], 404);
        }
        $lbTransfer->delete();
        return response()->json([
            'message' => 'Lb Transfer deleted successfully',
        ], 200);
    }

    public function getLbTransferList()
    {
        $approveTrList = LbTransfer::where('status', 'approved')
            ->select('id', 'trId',)
            ->get();
        return response()->json([
            'data' => $approveTrList
        ], 200);
    }

    // public function getLbTransferSecList000()
    // {
    //     $userId = auth()->id();
    //     $canPass = $this->adminFilter($userId);

    //     $query = LbTransfer::where('status', 'approved')
    //         ->where('trId', 'LIKE', 'LBT%');   // ⭐ Only CBT prefix

    //     if (!$canPass) {
    //         $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

    //         if (empty($sectorIds)) {
    //             return response()->json(['message' => 'No sector access assigned.'], 403);
    //         }

    //         $query->where(function ($q) use ($sectorIds) {
    //             $q->whereIn('fromStore', $sectorIds)
    //                 ->orWhereIn('toStore', $sectorIds);
    //         });
    //     }

    //     $approveTrList = $query
    //         ->with(['fStore:id,name', 'tStore:id,name'])
    //         ->select('id', 'trId', 'fromStore', 'toStore', 'date')
    //         ->get();

    //     return response()->json([
    //         'data' => $approveTrList
    //     ], 200);
    // }

    public function getLbTransferSecList(Request $request)
    {
        $request->validate([
            'birdType' => 'nullable|string|in:all,live,cull',
        ]);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $birdType = strtolower(
            $request->input('birdType', 'all')
        );

        $query = LbTransfer::query()
            ->where('status', 'approved');

        /*
         * all  = LBT + CBT
         * live = only LBT
         * cull = only CBT
         */
        if ($birdType === 'live') {
            $query->where('trId', 'LIKE', 'LBT%');
        } elseif ($birdType === 'cull') {
            $query->where('trId', 'LIKE', 'CBT%');
        } else {
            $query->where(function ($q) {
                $q->where('trId', 'LIKE', 'LBT%')
                    ->orWhere('trId', 'LIKE', 'CBT%');
            });
        }

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where(
                'userId',
                $userId
            )->pluck('sectorId')->toArray();

            if (empty($sectorIds)) {
                return response()->json([
                    'message' => 'No sector access assigned.',
                    'data'    => [],
                ], 403);
            }

            $query->where(function ($q) use ($sectorIds) {
                $q->whereIn('fromStore', $sectorIds)
                    ->orWhereIn('toStore', $sectorIds);
            });
        }

        $approveTrList = $query
            ->with([
                'fStore:id,name',
                'tStore:id,name',
            ])
            ->select(
                'id',
                'trId',
                'categoryId',
                'fromStore',
                'toStore',
                'date'
            )
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => $approveTrList,
        ], 200);
    }



    public function getCbTransferSecList()
    {
        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $query = LbTransfer::where('status', 'approved')
            ->where('trId', 'LIKE', 'CBT%');   // ⭐ Only CBT prefix

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (empty($sectorIds)) {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }

            $query->where(function ($q) use ($sectorIds) {
                $q->whereIn('fromStore', $sectorIds)
                    ->orWhereIn('toStore', $sectorIds);
            });
        }

        $approveTrList = $query
            ->with(['fStore:id,name', 'tStore:id,name'])
            ->select('id', 'trId', 'fromStore', 'toStore', 'date')
            ->get();

        return response()->json([
            'data' => $approveTrList
        ], 200);
    }


    // with fp_ledgers and stocks
    public function declineLbTransfer($id)
    {
        $lbTransfer = LbTransfer::find($id);

        if (!$lbTransfer) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bird transfer not found.'
            ], 404);
        }

        // Only allow decline if the status is 'approved'
        if ($lbTransfer->status !== 'approved') {
            return response()->json([
                'status' => 'error',
                'message' => 'Only approved transfers can be declined.'
            ], 403);
        }

        // Update the status to 'declined'
        $lbTransfer->status = 'declined';
        $lbTransfer->save();


        // Decline the associated LabourDetails records
        $this->labourDetailsAddService->updateLabourDetailStatus($lbTransfer->trId, 'declined');  // Assuming this method exists in the service



        // Loop through each detail and update the stock in both feed_stocks and feed_production_ledgers
        foreach ($lbTransfer->details as $detail) {
            $qty = $detail->qty;
            $pcsQty = $detail->pcsQty;
            $productId = $detail->productId;

            // Update lb_stocks table
            $stockRecord = DB::table('lb_stocks')
                ->where('sectorId', $lbTransfer->fromStore)
                ->where('productId', $productId)
                ->orderBy('updated_at', 'desc')
                ->first();

            if ($stockRecord) {
                // Ensure lockQty is a number and not null
                $currentLockQty = (int) $stockRecord->lockQty;
                $newLockQty = max(0, $currentLockQty - $qty); // Ensure it doesn't go negative

                // Restore the closing (stockQty) and set lockQty to 0
                DB::table('lb_stocks')
                    ->where('id', $stockRecord->id)
                    ->update([
                        'closing' => $stockRecord->closing + $qty,
                        'lockQty' => $newLockQty,
                        'updated_at' => now()
                    ]);
            }

            // Update lb_production_ledgers table
            $ledgerRecord = DB::table('lb_production_ledgers')
                ->where('sectorId', $lbTransfer->fromStore)
                ->where('productId', $productId)
                ->orderBy('updated_at', 'desc')
                ->first();

            if ($ledgerRecord) {
                // Set lockQty to 0 in lb_production_ledgers table
                DB::table('lb_production_ledgers')
                    ->where('id', $ledgerRecord->id)
                    ->update([
                        'lockQty' => 0, // Reset lockQty to 0
                        'updated_at' => now()
                    ]);
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Bird transfer declined successfully.',
            'data' => $lbTransfer
        ], 200);
    }
}
