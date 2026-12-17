<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use App\Http\Requests\LiveBird\LbSalesReturnRequest;
use App\Http\Resources\LiveBird\LbSalesReturnResource;
use App\Models\AccountLedgerName;
use App\Models\LbSalesReturn;
use App\Models\LbSalesReturnDetails;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Services\LbProductionLedgerService;
use App\Services\LbStockService;
use App\Services\CacheService;
use App\Services\LabourDetailsAddService;
use App\Models\Product;

class LbSalesReturnController extends Controller
{

    private $accountDebit;
    private $accountCredit;

    protected $cacheService;
    protected $feedStockService;
    protected $feedLedgerService;
    protected $labourDetailsAddService;



    public function __construct(AccountsDebitService $accountDebit, AccountsCreditService $accountCredit, LbProductionLedgerService $feedLedgerService, CacheService $cacheService, LbStockService $feedStockService, LabourDetailsAddService $labourDetailsAddService,)
    {
        $this->accountDebit = $accountDebit;
        $this->accountCredit = $accountCredit;
        $this->feedLedgerService = $feedLedgerService;

        $this->cacheService = $cacheService;
        $this->feedStockService = $feedStockService;

        $this->labourDetailsAddService = $labourDetailsAddService;
    }

    public function index(Request $request)
    {

        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $saleReturnId    = $request->saleReturnId;
        $categoryId       = $request->categoryId;
        $saleId       = $request->saleId;
        $dealerId      = $request->dealerId;
        $productId      = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $startDate      = $request->input('startDate', $oneYearAgo);
        $endDate        = $request->input('endDate', $today);
        $status         = $request->status;
        $limit          = $request->input('limit', 100); // Default 100

        $query = LbSalesReturn::query();
        // ->where('categoryId', 2);
        $query->whereIn('categoryId', [2, 3]);

        // Filter by saleReturnId
        if ($saleReturnId) {
            $query->where('saleReturnId', 'LIKE', '%' . $saleReturnId . '%');
        }
        // Filter by saleId
        if ($saleId) {
            $query->where('saleId', $saleId);
        }
        // Filter by categoryId
        if ($categoryId) {
            $query->where('categoryId', $categoryId);
        }
        // Filter by dealerId
        if ($dealerId) {
            $query->where('dealerId', $dealerId);
        }

        //Filter Date
        if ($startDate && $endDate) {
            $query->whereBetween('returnDate', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Filter by productId within feedTransferDetails
        if ($productId) {
            $query->whereHas('details', function ($q) use ($productId) {
                $q->where('productId', $productId);
            });
        }
        // Filter by childCategoryId within feedTransferDetails' products
        if ($childCategoryId) {
            $query->whereHas('details.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }

        // Fetch sales return with eager loading of related data
        //$sales_returns = $query->latest()->get();
        $sales_returns = $query->with(['details.product.childCategory'])->latest()->paginate($limit);

        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => LbSalesReturnResource::collection($sales_returns),
            'meta' => [
                'current_page' => $sales_returns->currentPage(),
                'last_page' => $sales_returns->lastPage(),
                'per_page' => $sales_returns->perPage(),
                'total' => $sales_returns->total(),
            ]
        ], 200);
    }

    public function indexWsReturn(Request $request)
    {

        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $saleReturnId    = $request->saleReturnId;
        $saleId       = $request->saleId;
        $dealerId      = $request->dealerId;
        $productId      = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $startDate      = $request->input('startDate', $oneYearAgo);
        $endDate        = $request->input('endDate', $today);
        $status         = $request->status;
        $limit          = $request->input('limit', 100); // Default 100

        $query = LbSalesReturn::query()
            ->where('categoryId', 7);

        // Filter by saleReturnId
        if ($saleReturnId) {
            $query->where('saleReturnId', 'LIKE', '%' . $saleReturnId . '%');
        }
        // Filter by saleId
        if ($saleId) {
            $query->where('saleId', $saleId);
        }

        // Filter by dealerId
        if ($dealerId) {
            $query->where('dealerId', $dealerId);
        }

        //Filter Date
        if ($startDate && $endDate) {
            $query->whereBetween('returnDate', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Filter by productId within feedTransferDetails
        if ($productId) {
            $query->whereHas('details', function ($q) use ($productId) {
                $q->where('productId', $productId);
            });
        }
        // Filter by childCategoryId within feedTransferDetails' products
        if ($childCategoryId) {
            $query->whereHas('details.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }

        // Fetch sales return with eager loading of related data
        //$sales_returns = $query->latest()->get();
        $sales_returns = $query->with(['details.product.childCategory'])->latest()->paginate($limit);

        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => LbSalesReturnResource::collection($sales_returns),
            'meta' => [
                'current_page' => $sales_returns->currentPage(),
                'last_page' => $sales_returns->lastPage(),
                'per_page' => $sales_returns->perPage(),
                'total' => $sales_returns->total(),
            ]
        ], 200);
    }


    public function store(LbSalesReturnRequest $request)
    {
        try {


            DB::beginTransaction();

            // Approved return check directly without calling service
            $approvedReturnExists = LbSalesReturn::where('saleId', $request->saleId)
                ->where('status', 'approved')
                ->exists();

            if ($approvedReturnExists) {
                return response()->json([
                    'message' => 'An approved return already exists for this sale.',
                ], 400);
            }

            $sales_return = new LbSalesReturn();
            $sales_return->saleReturnId = $request->saleReturnId;
            $sales_return->saleId = $request->saleId;
            $sales_return->dealerId = $request->dealerId;
            $sales_return->returnPurpose = $request->returnPurpose;
            $sales_return->invoiceDate = $request->invoiceDate;
            $sales_return->returnDate = $request->returnDate;
            $sales_return->totalReturnAmount = $request->totalReturnAmount;
            $sales_return->discount = $request->discount;
            $sales_return->note = $request->note;
            $sales_return->isLabourBill = $request->isLabourBill;
            $sales_return->isKgSalable = $request->isKgSalable;
            $sales_return->categoryId = $request->categoryId;
            $sales_return->crBy = auth()->id();
            $sales_return->status = 'pending';

            $sales_return->save();

            //dd($sales_return);


            // Detail input START
            $saleReturnId = $sales_return->id;

            foreach ($request->input('sales_return_details', []) as $detail) {
                $productId = $detail['productId'];
                $unitId = $detail['unitId'];
                $tradePrice = $detail['tradePrice'];
                $salePrice = $detail['salePrice'];
                $qty = $detail['qty'];
                $rQty = $detail['rQty'];
                $pcsQty = $detail['pcsQty'] ?? null;
                $rPcsQty = $detail['rPcsQty'] ?? null;
                $weightScaleId = $detail['weightScaleId'] ?? null;
                $scaleWeight = $detail['scaleWeight'] ?? null;
                $note = $detail['note'];

                $rdDetail = new LbSalesReturnDetails();
                $rdDetail->saleReturnId = $saleReturnId;
                $rdDetail->productId = $productId;
                $rdDetail->unitId = $unitId;
                $rdDetail->tradePrice = $tradePrice;
                $rdDetail->salePrice = $salePrice;
                $rdDetail->qty = $qty;
                $rdDetail->rQty = $rQty;
                $rdDetail->pcsQty = $pcsQty;
                $rdDetail->rPcsQty = $rPcsQty;
                $rdDetail->weightScaleId = $weightScaleId;
                $rdDetail->scaleWeight = $scaleWeight;
                $rdDetail->note = $note;
                $rdDetail->save();
            }
            // Detail input END
            DB::commit();

            return response()->json([
                'message' => ' Sales Return created successfully',
                'data' => new LbSalesReturnResource($sales_return),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }



    public function show(string $id)
    {
        $sales_return = LbSalesReturn::find($id);
        if (!$sales_return) {
            return response()->json(['message' => 'Sales Return not found'], 404);
        }
        return new LbSalesReturnResource($sales_return);
    }


    public function update(LbSalesReturnRequest $request, string $id)
    {
        try {
            $sales_return = LbSalesReturn::find($id);

            if (!$sales_return) {
                return response()->json(['message' => 'Sales Return not found.'], 404);
            }

            if ($sales_return->status === 'approved') {
                return response()->json(['message' => 'Cannot modify products for approved lb return.'], 403);
            }

            // Update the main SalesReturn fields
            $sales_return->saleId = $request->saleId;
            $sales_return->dealerId = $request->dealerId;
            $sales_return->returnPurpose = $request->returnPurpose;
            $sales_return->invoiceDate = $request->invoiceDate;
            $sales_return->returnDate = $request->returnDate;
            $sales_return->totalReturnAmount = $request->totalReturnAmount;
            $sales_return->discount = $request->discount;
            $sales_return->note = $request->note;
            $sales_return->isLabourBill = $request->isLabourBill;
            $sales_return->categoryId = $request->categoryId;
            $sales_return->isKgSalable = $request->isKgSalable;
            $sales_return->status = 'pending';

            $sales_return->update();

            // Update SalesReturnDetails
            $upDetailIds = $sales_return->details()->pluck('id')->toArray();

            foreach ($request->input('sales_return_details', []) as $detail) {
                if (isset($detail['id']) && in_array($detail['id'], $upDetailIds)) {

                    $rdDetail = LbSalesReturnDetails::find($detail['id']);
                    $rdDetail->productId = $detail['productId'];
                    $rdDetail->unitId = $detail['unitId'];
                    $rdDetail->tradePrice = $detail['tradePrice'];
                    $rdDetail->salePrice = $detail['salePrice'];
                    $rdDetail->qty = $detail['qty'];
                    $rdDetail->rQty = $detail['rQty'];
                    $rdDetail->pcsQty  = data_get($detail, 'pcsQty');
                    $rdDetail->rPcsQty = data_get($detail, 'rPcsQty');
                    $rdDetail->weightScaleId = data_get($detail, 'weightScaleId');
                    $rdDetail->scaleWeight   = data_get($detail, 'scaleWeight');
                    $rdDetail->note = $detail['note'];
                    $rdDetail->save();

                    // Remove updated detail ID from the list of existing IDs
                    $upDetailIds = array_diff($upDetailIds, [$rdDetail->id]);
                } else {
                    // Create new detail if not exists
                    $rdDetail = new LbSalesReturnDetails();
                    $rdDetail->saleReturnId = $sales_return->id;
                    $rdDetail->productId = $detail['productId'];
                    $rdDetail->unitId = $detail['unitId'];
                    $rdDetail->tradePrice = $detail['tradePrice'];
                    $rdDetail->salePrice = $detail['salePrice'];
                    $rdDetail->qty = $detail['qty'];
                    $rdDetail->rQty = $detail['rQty'];
                    $rdDetail->pcsQty = data_get($detail, 'pcsQty', null);
                    $rdDetail->rPcsQty = data_get($detail, 'rPcsQty', null);
                    $rdDetail->weightScaleId = data_get($detail, 'weightScaleId', null);
                    $rdDetail->scaleWeight   = data_get($detail, 'scaleWeight', null);
                    $rdDetail->note = $detail['note'];
                    $rdDetail->save();
                }
            }

            // Delete removed details
            LbSalesReturnDetails::whereIn('id', $upDetailIds)->delete();

            return response()->json([
                'message' => 'Sales Return updated successfully',
                'data' => new LbSalesReturnResource($sales_return),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    // public function statusUpdate000(Request $request, $id)
    // {
    //     DB::beginTransaction();

    //     try {
    //         // 1) Validate the new status value
    //         $request->validate([
    //             'status' => 'required|string|in:approved,declined,pending',
    //         ]);

    //         // 2) Find the sales return record (with feed order + details + product)
    //         $sales_return = LbSalesReturn::with([
    //             'feed',                         // মূল Sale Order
    //             'saleReturnDetails.product',    // product সহ details
    //         ])->findOrFail($id);

    //         // 3) Prevent any updates if already approved
    //         if ($sales_return->status === 'approved') {
    //             return response()->json([
    //                 'status'  => 'error',
    //                 'message' => 'The status is already approved and cannot be changed.',
    //             ], 400);
    //         }

    //         // 4) Same status হলে আর কিছু না
    //         if ($sales_return->status === $request->status) {
    //             return response()->json([
    //                 'status'  => 'error',
    //                 'message' => 'The status is already ' . $request->status . '. No changes were made.',
    //             ], 400);
    //         }

    //         $data              = $sales_return->feed;        // মূল live & Cull Bird order
    //         $totalReturnAmount = $sales_return->totalReturnAmount;
    //         $returnDate        = $sales_return->returnDate;  // এই তারিখেই সব ledger/stock হবে

    //         // 5) Update sales return status
    //         $sales_return->status = $request->status;
    //         $sales_return->appBy  = auth()->id();
    //         $sales_return->save();

    //         // শুধুই approved হলে stock+ledger adjust হবে
    //         if ($request->status === 'approved') {

    //             // Ensure salesReturnDetails exists before looping
    //             if ($sales_return->saleReturnDetails->isNotEmpty()) {

    //                 foreach ($sales_return->saleReturnDetails as $returnDetail) {

    //                     $productId = $returnDetail->productId;
    //                     $rQty      = $returnDetail->rQty;
    //                     $sectorId  = $data->salesPointId ?? null;

    //                     // 🔹 product থেকে ক্যাটাগরি info
    //                     $product = $returnDetail->product
    //                         ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
    //                             ->find($productId);

    //                     $categoryId      = $product->categoryId      ?? null;
    //                     $subCategoryId   = $product->subCategoryId   ?? null;
    //                     $childCategoryId = $product->childCategoryId ?? null;

    //                     // liveBird vs wastage আলাদা করতে চাইলে:
    //                     $isFertilizer = ($categoryId == 7) || ($data->companyId == 3);

    //                     $trType  = $isFertilizer ? 'SalesReturn' : 'Sales Return';
    //                     $remarks = $isFertilizer
    //                         ? 'Sales Return Adjustment'
    //                         : 'Sales Return Adjustment';

    //                     // 6️⃣ Ledger Entry (stock IN) – category সহ
    //                     $this->feedLedgerService->createFeedLedgerEntry(
    //                         sectorId: $sectorId,
    //                         productId: $productId,
    //                         transactionId: $sales_return->saleReturnId,
    //                         trType: $trType,
    //                         date: $returnDate,
    //                         qty: $rQty,
    //                         remarks: $remarks,
    //                         categoryId: $categoryId,
    //                         subCategoryId: $subCategoryId,
    //                         childCategoryId: $childCategoryId
    //                     );

    //                     // 7️⃣ Stock increase at depot – category সহ
    //                     $this->feedStockService->FeedstoreOrUpdateStock(
    //                         sectorId: $sectorId,
    //                         productId: $productId,
    //                         qty: $rQty,
    //                         trDate: $returnDate,
    //                         categoryId: $categoryId,
    //                         subCategoryId: $subCategoryId,
    //                         childCategoryId: $childCategoryId
    //                     );
    //                 }
    //             }
    //         }

    //         // 8️⃣ Labour details
    //         if ($request->status === 'approved' && $sales_return->isLabourBill) {
    //             $labour = \App\Models\LabourInfo::where('depotId', $data->salesPointId)->first();
    //             $labourId = $labour?->id;

    //             if ($labourId && $sales_return->saleReturnDetails->isNotEmpty()) {
    //                 foreach ($sales_return->saleReturnDetails as $returnDetail) {
    //                     $qty = 0;

    //                     switch ($sales_return->isLabourBill) {
    //                         case 'Wrong Posting': // Wrong Posting → minus
    //                             $qty = -$returnDetail->rQty;
    //                             break;

    //                         case 'Company': // Company → plus
    //                             $qty = $returnDetail->rQty;
    //                             break;

    //                         case 'Dealer':         // no entry
    //                         case 'None of Above':  // no entry
    //                         default:
    //                             $qty = 0;
    //                             break;
    //                     }

    //                     if ($qty != 0) {
    //                         $this->labourDetailsAddService->addLabourDetail(
    //                             labourId: $labourId,
    //                             depotId: $data->salesPointId,
    //                             transactionId: $sales_return->saleReturnId,
    //                             transactionType: 'feedSalesReturn',
    //                             workType: 'Sale Return',
    //                             tDate: $returnDate,
    //                             qty: $qty,
    //                             status: 'approved'
    //                         );
    //                     }
    //                 }
    //             }
    //         }

    //         // 9️⃣ Accounting Logic (company-wise)

    //         if ($request->status === 'approved') {
    //             $voucherNo   = $sales_return->saleReturnId;
    //             $voucherType = 'FeedSalesReturn';
    //             $voucherDate = $returnDate;
    //             $companyId   = $data->companyId;

    //             // Return Head (Sales Return Ledger)
    //             $returnHead = AccountLedgerName::where([
    //                 'subGroupId'  => '27',
    //                 'company_id'  => $companyId
    //             ])->first();

    //             $chartOfHeadId = $returnHead->id ?? null;

    //             // Dealer Ledger
    //             $dealerHead = AccountLedgerName::where([
    //                 'partyId'   => $data->dealerId,
    //                 'partyType' => 'D'
    //             ])->first();

    //             if ($dealerHead && $chartOfHeadId) {
    //                 // Credit Dealer
    //                 $this->accountCredit->setCreditData(
    //                     chartOfHeadId: $dealerHead->id,
    //                     companyId: $companyId,
    //                     voucherNo: $voucherNo,
    //                     voucherType: $voucherType,
    //                     voucherDate: $voucherDate,
    //                     note: ' Sales return approved credit entry',
    //                     credit: $totalReturnAmount
    //                 );

    //                 // Debit Return Ledger
    //                 $this->accountDebit->setDebitData(
    //                     chartOfHeadId: $chartOfHeadId,
    //                     companyId: $companyId,
    //                     voucherNo: $voucherNo,
    //                     voucherType: $voucherType,
    //                     voucherDate: $voucherDate,
    //                     note: ' Sales return approved debit entry',
    //                     debit: $totalReturnAmount
    //                 );

    //                 // Update balances
    //                 $dealerHead->update([
    //                     'current_balance' => $dealerHead->current_balance - $totalReturnAmount
    //                 ]);

    //                 $returnHead->update([
    //                     'current_balance' => $returnHead->current_balance + $totalReturnAmount
    //                 ]);
    //             }
    //         }

    //         //  🔟 Clear cache after updating status
    //         $this->cacheService->clearAllCache();

    //         DB::commit();

    //         return response()->json([
    //             'message' => 'Sales Return Status changed successfully, stock updated, and ledger entries created!',
    //         ], 200);

    //     } catch (\Exception $e) {
    //         DB::rollBack();
    //         return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update Sales Return Status', 500);
    //     }
    // }


    public function statusUpdate(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            // 1) Validate the new status value
            $request->validate([
                'status' => 'required|string|in:approved,declined,pending',
            ]);

            // 2) Find the sales return record (with lb order + details + product)
            $sales_return = LbSalesReturn::with([
                'feed',
                'saleReturnDetails.product',
            ])->lockForUpdate()->findOrFail($id);

            // 3) Prevent any updates if already approved
            if ($sales_return->status === 'approved') {
                DB::rollBack();

                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already approved and cannot be changed.',
                ], 400);
            }

            // 4) Same status হলে আর কিছু না
            if ($sales_return->status === $request->status) {
                DB::rollBack();

                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already ' . $request->status . '. No changes were made.',
                ], 400);
            }

            $data = $sales_return->feed;

            if (!$data) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Main Live/Cull Bird order not found for this return.',
                ], 404);
            }

            $totalReturnAmount = (float) ($sales_return->totalReturnAmount ?? 0);
            $returnDate        = $sales_return->returnDate;

            /*
            |--------------------------------------------------------------------------
            | Live Bird / Cull Bird Category Resolve
            |--------------------------------------------------------------------------
            | Live Bird = 2
            | Cull Bird = 3
            |--------------------------------------------------------------------------
            */
            $saleCategoryId = (int) (
                $sales_return->categoryId
                ?? $data->saleCategoryId
                ?? 0
            );

            // Old data fallback by feedId prefix
            if (!$saleCategoryId) {
                $feedId = (string) ($data->feedId ?? '');

                if (str_starts_with($feedId, 'CLO')) {
                    $saleCategoryId = 3;
                } else {
                    $saleCategoryId = 2;
                }
            }

            if (!in_array($saleCategoryId, [2, 3], true)) {
                DB::rollBack();

                return response()->json([
                    'message' => 'This Sales Return supports only Live Bird and Cull Bird.',
                ], 422);
            }

            $isCullBird = $saleCategoryId === 3;

            $birdName = $isCullBird ? 'Cull Bird' : 'Live Bird';

            // Stock ledger trType
            $trType = $isCullBird
                ? 'Cull Bird Sales Return'
                : 'Live Bird Sales Return';

            $remarks = $isCullBird
                ? 'Cull Bird Sales Return Adjustment'
                : 'Live Bird Sales Return Adjustment';

            // Accounts voucherType
            $voucherType = $isCullBird
                ? 'CullBirdSalesReturn'
                : 'LbSalesReturn';

            // 5) Update sales return status
            $sales_return->status = $request->status;
            $sales_return->appBy  = auth()->id();

            // categoryId column  save
            if (isset($sales_return->categoryId)) {
                $sales_return->categoryId = $saleCategoryId;
            }

            $sales_return->save();

            // only approved stock+ledger adjust
            if ($request->status === 'approved') {

                // Ensure salesReturnDetails exists before looping
                if ($sales_return->saleReturnDetails->isNotEmpty()) {

                    foreach ($sales_return->saleReturnDetails as $returnDetail) {

                        $productId = $returnDetail->productId;
                        // Existing KG
                        $rQty      = (float) ($returnDetail->rQty ?? 0);
                        // NEW PCS
                        $rPcsQty = (float) ($returnDetail->rPcsQty ?? 0);

                        $sectorId  = $data->salesPointId ?? null;

                        // if (!$productId || $rQty <= 0) {
                        //     continue;
                        // }

                        // Existing logic same + PCS support
                        if (
                            !$productId ||
                            ($rQty <= 0 && $rPcsQty <= 0)
                        ) {
                            continue;
                        }

                        // product to category info
                        $product = $returnDetail->product
                            ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                            ->find($productId);

                        $categoryId      = $product->categoryId      ?? $saleCategoryId;
                        $subCategoryId   = $product->subCategoryId   ?? null;
                        $childCategoryId = $product->childCategoryId ?? null;

                        // 6️⃣ Ledger Entry (stock IN) – category সহ
                        $this->feedLedgerService->createFeedLedgerEntry(
                            sectorId: $sectorId,
                            productId: $productId,
                            transactionId: $sales_return->saleReturnId,
                            trType: $trType,
                            date: $returnDate,
                            // Existing KG
                            qty: $rQty,
                            remarks: $remarks,
                            // NEW PCS
                            pcsQty: $rPcsQty,
                            categoryId: $categoryId,
                            subCategoryId: $subCategoryId,
                            childCategoryId: $childCategoryId
                        );

                        // 7️⃣ Stock increase at depot – category
                        $this->feedStockService->FeedstoreOrUpdateStock(
                            sectorId: $sectorId,
                            productId: $productId,
                            // Existing KG
                            qty: $rQty,
                            // NEW PCS
                            pcsQty: $rPcsQty,
                            trDate: $returnDate,
                            categoryId: $categoryId,
                            subCategoryId: $subCategoryId,
                            childCategoryId: $childCategoryId
                        );
                    }
                }
            }

            // 8️⃣ Labour details
            // if ($request->status === 'approved' && $sales_return->isLabourBill) {
            //     $labour = \App\Models\LabourInfo::where('depotId', $data->salesPointId)->first();
            //     $labourId = $labour?->id;

            //     if ($labourId && $sales_return->saleReturnDetails->isNotEmpty()) {
            //         foreach ($sales_return->saleReturnDetails as $returnDetail) {
            //             $qty = 0;

            //             switch ($sales_return->isLabourBill) {
            //                 case 'Wrong Posting':
            //                     $qty = -((float) $returnDetail->rQty);
            //                     break;

            //                 case 'Company':
            //                     $qty = (float) $returnDetail->rQty;
            //                     break;

            //                 case 'Dealer':
            //                 case 'None of Above':
            //                 default:
            //                     $qty = 0;
            //                     break;
            //             }

            //             if ($qty != 0) {
            //                 $this->labourDetailsAddService->addLabourDetail(
            //                     labourId: $labourId,
            //                     depotId: $data->salesPointId,
            //                     transactionId: $sales_return->saleReturnId,
            //                     transactionType: $isCullBird
            //                         ? 'cullBirdSalesReturn'
            //                         : 'liveBirdSalesReturn',
            //                     workType: $birdName . ' Sale Return',
            //                     tDate: $returnDate,
            //                     qty: $qty,
            //                     status: 'approved'
            //                 );
            //             }
            //         }
            //     }
            // }

            // 9️⃣ Accounting Logic (company-wise)
            if ($request->status === 'approved') {
                $voucherNo   = $sales_return->saleReturnId;
                $voucherDate = $returnDate;
                $companyId   = $data->companyId;

                // sector to companyId fallback
                if (!$companyId && $data->salesPointId) {
                    $companyId = DB::table('sectors')
                        ->where('id', $data->salesPointId)
                        ->value('companyId');
                }

                if (!$companyId) {
                    DB::rollBack();

                    return response()->json([
                        'message' => 'CompanyId not found for this sales return.',
                    ], 422);
                }

                // Return Head (Sales Return Ledger)
                $returnHead = AccountLedgerName::where([
                    'subGroupId' => '27',
                    'company_id' => $companyId,
                ])->first();

                $chartOfHeadId = $returnHead->id ?? null;

                // Dealer Ledger
                $dealerHead = AccountLedgerName::where([
                    'partyId'   => $data->dealerId,
                    'partyType' => 'D',
                ])->first();

                if ($dealerHead && $chartOfHeadId) {
                    // Credit Dealer
                    $this->accountCredit->setCreditData(
                        chartOfHeadId: $dealerHead->id,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: $birdName . ' sales return approved credit entry',
                        credit: $totalReturnAmount
                    );

                    // Debit Return Ledger
                    $this->accountDebit->setDebitData(
                        chartOfHeadId: $chartOfHeadId,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: $birdName . ' sales return approved debit entry',
                        debit: $totalReturnAmount
                    );

                    // Update balances
                    $dealerHead->update([
                        'current_balance' => $dealerHead->current_balance - $totalReturnAmount,
                    ]);

                    $returnHead->update([
                        'current_balance' => $returnHead->current_balance + $totalReturnAmount,
                    ]);
                }
            }

            // 🔟 Clear cache after updating status
            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'message' => $birdName . ' Sales Return Status changed successfully, stock updated, and ledger entries created!',
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update Sales Return Status', 500);
        }
    }


    public function destroy(string $id)
    {
        $sales_return = LbSalesReturn::find($id);
        if (!$sales_return) {
            return response()->json(['message' => 'Sales Return not found'], 404);
        }
        $sales_return->delete();
        return response()->json([
            'message' => 'Sales Return deleted successfully',
        ], 200);
    }
}
