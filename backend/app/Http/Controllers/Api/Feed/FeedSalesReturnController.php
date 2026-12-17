<?php

namespace App\Http\Controllers\Api\Feed;

use App\Http\Controllers\Controller;
use App\Http\Requests\Feed\FeedSalesReturnRequest;
use App\Http\Resources\Feed\FeedSalesReturnResource;
use App\Models\AccountLedgerName;
use App\Models\FeedSalesReturn;
use App\Models\FeedSalesReturnDetails;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Services\FeedProductionLedgerService;
use App\Services\FeedStockService;
use App\Services\CacheService;
use App\Services\LabourDetailsAddService;
use App\Models\Product;
use App\Services\Feed\FeedSaleCommissionAdjustmentService;

class FeedSalesReturnController extends Controller
{

    private $accountDebit;
    private $accountCredit;

    protected $cacheService;
    protected $feedStockService;
    protected $feedLedgerService;
    protected $labourDetailsAddService;
    protected FeedSaleCommissionAdjustmentService $feedSaleCommissionAdjustmentService;

    // public function __construct(AccountsDebitService $accountDebit, AccountsCreditService $accountCredit)
    // {
    //   $this->accountDebit = $accountDebit;
    //   $this->accountCredit = $accountCredit;
    // }

    public function __construct( FeedSaleCommissionAdjustmentService $feedSaleCommissionAdjustmentService,AccountsDebitService $accountDebit, AccountsCreditService $accountCredit,FeedProductionLedgerService $feedLedgerService,CacheService $cacheService, FeedStockService $feedStockService, LabourDetailsAddService $labourDetailsAddService,)
    {
      $this->accountDebit = $accountDebit;
      $this->accountCredit = $accountCredit;
      $this->feedLedgerService = $feedLedgerService;

      $this->cacheService = $cacheService;
      $this->feedStockService = $feedStockService;

      $this->labourDetailsAddService = $labourDetailsAddService;
      $this->feedSaleCommissionAdjustmentService = $feedSaleCommissionAdjustmentService;
    }


    public function indexOld(Request $request)
  {

    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $saleReturnId = $request->saleReturnId ?? null;
    $saleId = $request->saleId ?? null;
    $dealerId = $request->dealerId ?? null;
    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;
    $productId = $request->productId ?? null;
    $childCategoryId = $request->childCategoryId ?? null;
    $query = FeedSalesReturn::query();

    // Filter by saleReturnId
    if ($saleReturnId) {
      $query->where('saleReturnId', 'LIKE', '%' . $saleReturnId . '%');
    }
    // Filter by saleId
    if ($saleId) {
      $query->orWhere('saleId', $saleId);
    }

    // Filter by dealerId
    if ($dealerId) {
      $query->orWhere('dealerId', $dealerId);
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
    $sales_returns = $query->with(['details.product.childCategory'])->latest()->get();

    // Check if any sales returns found
    if ($sales_returns->isEmpty()) {
      return response()->json(['message' => 'No Feed Sales Return found', 'data' => []], 200);
    }

    // Use the FeedSalesReturnResource to transform the data
    $transformedSalesReturns = FeedSalesReturnResource::collection($sales_returns);

    // Return FeedSalesReturnResource transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedSalesReturns
    ], 200);
  }

  public function index(Request $request)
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

    $query = FeedSalesReturn::query()
    ->where('categoryId', 5);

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
    'data' => FeedSalesReturnResource::collection($sales_returns),
    'meta' => [
        'current_page' => $sales_returns->currentPage(),
        'last_page' => $sales_returns->lastPage(),
        'per_page' => $sales_returns->perPage(),
        'total' => $sales_returns->total(),
    ]
], 200);
  }

  public function indexFzReturn(Request $request)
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

    $query = FeedSalesReturn::query()
    ->where('categoryId', 6);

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
    'data' => FeedSalesReturnResource::collection($sales_returns),
    'meta' => [
        'current_page' => $sales_returns->currentPage(),
        'last_page' => $sales_returns->lastPage(),
        'per_page' => $sales_returns->perPage(),
        'total' => $sales_returns->total(),
    ]
], 200);
  }


    public function storeOld(FeedSalesReturnRequest $request)
    {
        try {


            DB::beginTransaction();

        // Approved return check directly without calling service
            $approvedReturnExists = FeedSalesReturn::where('saleId', $request->saleId)
            ->where('status', 'approved')
            ->exists();

            if ($approvedReturnExists) {
                return response()->json([
                    'message' => 'An approved return already exists for this sale.',
                ], 400);
            }

            $sales_return = new FeedSalesReturn();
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
              $note = $detail['note'];

              $rdDetail = new FeedSalesReturnDetails();
              $rdDetail->saleReturnId = $saleReturnId;
              $rdDetail->productId = $productId;
              $rdDetail->unitId = $unitId;
              $rdDetail->tradePrice = $tradePrice;
              $rdDetail->salePrice = $salePrice;
              $rdDetail->qty = $qty;
              $rdDetail->rQty = $rQty;
              $rdDetail->note = $note;
              $rdDetail->save();
            }
            // Detail input END
            DB::commit();

            return response()->json([
              'message' => 'Feed Sales Return created successfully',
              'data' => new FeedSalesReturnResource($sales_return),
            ], 200);
          } catch (\Exception $e) {
            // Handle the exception here
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
          }
    }

    public function store02(FeedSalesReturnRequest $request)
    {
        try {

        $details = $request->input('sales_return_details', []);

        if (!is_array($details) || count($details) === 0) {
            return response()->json([
                'message' => 'sales_return_details is required.',
            ], 422);
        }

        // foreach ($details as $idx => $detail) {
        //     $rQty = $detail['rQty'] ?? null;

        //     if ($rQty === null || $rQty === '' || !is_numeric($rQty) || (float)$rQty <= 0) {
        //         return response()->json([
        //             'message' => 'Invalid return quantity. rQty must be greater than 0.',
        //             'row' => $idx + 1,
        //         ], 422);
        //     }
        // }

        foreach ($details as $idx => $detail) {

            $qty  = $detail['qty'] ?? null;
            $rQty = $detail['rQty'] ?? null;

            //  rQty must be numeric and > 0
            if ($rQty === null || $rQty === '' || !is_numeric($rQty) || (float)$rQty <= 0) {
                return response()->json([
                    'message' => 'Invalid return quantity. rQty must be greater than 0.',
                    'row' => $idx + 1,
                ], 422);
            }

            // qty must be numeric and > 0 (safe)
            if ($qty === null || $qty === '' || !is_numeric($qty) || (float)$qty <= 0) {
                return response()->json([
                    'message' => 'Invalid sold quantity (qty).',
                    'row' => $idx + 1,
                ], 422);
            }

            //  NEW: rQty cannot exceed qty
            if ((float)$rQty > (float)$qty) {
                return response()->json([
                    'message' => 'Return quantity cannot exceed sold quantity.',
                    'row' => $idx + 1,
                ], 422);
            }
        }



            DB::beginTransaction();

        // Approved return check directly without calling service
            $approvedReturnExists = FeedSalesReturn::where('saleId', $request->saleId)
            ->where('status', 'approved')
            ->exists();

            if ($approvedReturnExists) {
                return response()->json([
                    'message' => 'An approved return already exists for this sale.',
                ], 400);
            }

            $sales_return = new FeedSalesReturn();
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
              $note = $detail['note'];

              $rdDetail = new FeedSalesReturnDetails();
              $rdDetail->saleReturnId = $saleReturnId;
              $rdDetail->productId = $productId;
              $rdDetail->unitId = $unitId;
              $rdDetail->tradePrice = $tradePrice;
              $rdDetail->salePrice = $salePrice;
              $rdDetail->qty = $qty;
              $rdDetail->rQty = $rQty;
              $rdDetail->note = $note;
              $rdDetail->save();
            }
            // Detail input END
            DB::commit();

            return response()->json([
              'message' => 'Feed Sales Return created successfully',
              'data' => new FeedSalesReturnResource($sales_return),
            ], 200);
          } catch (\Exception $e) {
            // Handle the exception here
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
          }
    }

    public function store(FeedSalesReturnRequest $request)
    {
        try {

            $details = $request->input('sales_return_details', []);

            if (!is_array($details) || count($details) === 0) {
                return response()->json([
                    'message' => 'sales_return_details is required.',
                ], 422);
            }

            //  Validation update:

            $hasPositiveReturn = false;

            foreach ($details as $idx => $detail) {
                $qty  = $detail['qty'] ?? null;
                $rQty = $detail['rQty'] ?? null;

                // qty must be numeric and > 0
                if ($qty === null || $qty === '' || !is_numeric($qty) || (float)$qty <= 0) {
                    return response()->json([
                        'message' => 'Invalid sold quantity (qty).',
                        'row' => $idx + 1,
                    ], 422);
                }

                // rQty must be numeric (0 allowed)
                if ($rQty === null || $rQty === '' || !is_numeric($rQty)) {
                    return response()->json([
                        'message' => 'Invalid return quantity. rQty must be numeric.',
                        'row' => $idx + 1,
                    ], 422);
                }

                // rQty cannot be negative
                if ((float)$rQty < 0) {
                    return response()->json([
                        'message' => 'Invalid return quantity. rQty cannot be negative.',
                        'row' => $idx + 1,
                    ], 422);
                }

                // rQty cannot exceed qty
                if ((float)$rQty > (float)$qty) {
                    return response()->json([
                        'message' => 'Return quantity cannot exceed sold quantity.',
                        'row' => $idx + 1,
                    ], 422);
                }

                // At least one row must be > 0
                if ((float)$rQty > 0) {
                    $hasPositiveReturn = true;
                }
            }

            // all rows 0 হলে reject
            if (!$hasPositiveReturn) {
                return response()->json([
                    'message' => 'At least one product must have return quantity greater than 0.',
                ], 422);
            }

            DB::beginTransaction();

            // Approved return check directly without calling service
            $approvedReturnExists = FeedSalesReturn::where('saleId', $request->saleId)
                ->where('status', 'approved')
                ->exists();

            if ($approvedReturnExists) {
                return response()->json([
                    'message' => 'An approved return already exists for this sale.',
                ], 400);
            }

            $sales_return = new FeedSalesReturn();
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
                $note = $detail['note'];

                $rdDetail = new FeedSalesReturnDetails();
                $rdDetail->saleReturnId = $saleReturnId;
                $rdDetail->productId = $productId;
                $rdDetail->unitId = $unitId;
                $rdDetail->tradePrice = $tradePrice;
                $rdDetail->salePrice = $salePrice;
                $rdDetail->qty = $qty;
                $rdDetail->rQty = $rQty;
                $rdDetail->note = $note;
                $rdDetail->save();
            }
            // Detail input END

            DB::commit();

            return response()->json([
                'message' => 'Feed Sales Return created successfully',
                'data' => new FeedSalesReturnResource($sales_return),
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show(string $id)
    {
        $sales_return = FeedSalesReturn::find($id);
        if (!$sales_return) {
          return response()->json(['message' => 'Feed Sales Return not found'], 404);
        }
        return new FeedSalesReturnResource($sales_return);
    }


    public function update(FeedSalesReturnRequest $request, string $id)
    {
        try {
            $sales_return = FeedSalesReturn::find($id);

            if (!$sales_return) {
              return response()->json(['message' => 'Feed Sales Return not found.'], 404);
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
            $sales_return->status = 'pending';

            $sales_return->update();

            // Update SalesReturnDetails
            $upDetailIds = $sales_return->details()->pluck('id')->toArray();

            foreach ($request->input('sales_return_details', []) as $detail) {
              if (isset($detail['id']) && in_array($detail['id'], $upDetailIds)) {

                $rdDetail = FeedSalesReturnDetails::find($detail['id']);
                $rdDetail->productId = $detail['productId'];
                $rdDetail->unitId = $detail['unitId'];
                $rdDetail->tradePrice = $detail['tradePrice'];
                $rdDetail->salePrice = $detail['salePrice'];
                $rdDetail->qty = $detail['qty'];
                $rdDetail->rQty = $detail['rQty'];
                $rdDetail->note = $detail['note'];
                $rdDetail->save();

                // Remove updated detail ID from the list of existing IDs
                $upDetailIds = array_diff($upDetailIds, [$rdDetail->id]);
              } else {
                // Create new detail if not exists
                $rdDetail = new FeedSalesReturnDetails();
                $rdDetail->saleReturnId = $sales_return->id;
                $rdDetail->productId = $detail['productId'];
                $rdDetail->unitId = $detail['unitId'];
                $rdDetail->tradePrice = $detail['tradePrice'];
                $rdDetail->salePrice = $detail['salePrice'];
                $rdDetail->qty = $detail['qty'];
                $rdDetail->rQty = $detail['rQty'];
                $rdDetail->note = $detail['note'];
                $rdDetail->save();
              }
            }

            // Delete removed details
            FeedSalesReturnDetails::whereIn('id', $upDetailIds)->delete();

            return response()->json([
              'message' => 'Feed Sales Return updated successfully',
              'data' => new FeedSalesReturnResource($sales_return),
            ], 200);
          } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
          }
    }



    public function statusUpdateOld(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            // 1) Validate the new status value
            $request->validate([
                'status' => 'required|string|in:approved,declined,pending',
            ]);

            // 2) Find the sales return record (with feed order + details + product)
            $sales_return = FeedSalesReturn::with([
                'feed',                         // মূল Sale Order
                'saleReturnDetails.product',    // product সহ details
            ])->findOrFail($id);

            // 3) Prevent any updates if already approved
            if ($sales_return->status === 'approved') {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already approved and cannot be changed.',
                ], 400);
            }

            // 4) Same status হলে আর কিছু না
            if ($sales_return->status === $request->status) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already ' . $request->status . '. No changes were made.',
                ], 400);
            }

            $data              = $sales_return->feed;        // মূল feed order
            $totalReturnAmount = $sales_return->totalReturnAmount;
            $returnDate        = $sales_return->returnDate;  // এই তারিখেই সব ledger/stock হবে

            // 5) Update sales return status
            $sales_return->status = $request->status;
            $sales_return->appBy  = auth()->id();
            $sales_return->save();

            // শুধুই approved হলে stock+ledger adjust হবে
            if ($request->status === 'approved') {

                // Ensure salesReturnDetails exists before looping
                if ($sales_return->saleReturnDetails->isNotEmpty()) {

                    foreach ($sales_return->saleReturnDetails as $returnDetail) {

                        $productId = $returnDetail->productId;
                        $rQty      = $returnDetail->rQty;
                        $sectorId  = $data->salesPointId ?? null;

                        // 🔹 product থেকে ক্যাটাগরি info
                        $product = $returnDetail->product
                            ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                                ->find($productId);

                        $categoryId      = $product->categoryId      ?? null;
                        $subCategoryId   = $product->subCategoryId   ?? null;
                        $childCategoryId = $product->childCategoryId ?? null;

                        // Feed vs Fertilizer আলাদা করতে চাইলে:
                        $isFertilizer = ($categoryId == 6) || ($data->companyId == 8);

                        $trType  = $isFertilizer ? 'FertilizerSalesReturn' : 'Sales Return';
                        $remarks = $isFertilizer
                            ? 'Fertilizer Sales Return Adjustment'
                            : 'Feed Sales Return Adjustment';

                        // 6️⃣ Ledger Entry (stock IN) – category সহ
                        $this->feedLedgerService->createFeedLedgerEntry(
                            sectorId: $sectorId,
                            productId: $productId,
                            transactionId: $sales_return->saleReturnId,
                            trType: $trType,
                            date: $returnDate,
                            qty: $rQty,
                            remarks: $remarks,
                            categoryId: $categoryId,
                            subCategoryId: $subCategoryId,
                            childCategoryId: $childCategoryId
                        );

                        // 7️⃣ Stock increase at depot – category সহ
                        $this->feedStockService->FeedstoreOrUpdateStock(
                            sectorId: $sectorId,
                            productId: $productId,
                            qty: $rQty,
                            trDate: $returnDate,
                            categoryId: $categoryId,
                            subCategoryId: $subCategoryId,
                            childCategoryId: $childCategoryId
                        );
                    }
                }
            }

            // 8️⃣ Labour details (আগের মতই, শুধু status approved থাকলে)
            if ($request->status === 'approved' && $sales_return->isLabourBill) {
                $labour = \App\Models\LabourInfo::where('depotId', $data->salesPointId)->first();
                $labourId = $labour?->id;

                if ($labourId && $sales_return->saleReturnDetails->isNotEmpty()) {
                    foreach ($sales_return->saleReturnDetails as $returnDetail) {
                        $qty = 0;

                        switch ($sales_return->isLabourBill) {
                            case 'Wrong Posting': // Wrong Posting → minus
                                $qty = -$returnDetail->rQty;
                                break;

                            case 'Company': // Company → plus
                                $qty = $returnDetail->rQty;
                                break;

                            case 'Dealer':         // no entry
                            case 'None of Above':  // no entry
                            default:
                                $qty = 0;
                                break;
                        }

                        if ($qty != 0) {
                            $this->labourDetailsAddService->addLabourDetail(
                                labourId: $labourId,
                                depotId: $data->salesPointId,
                                transactionId: $sales_return->saleReturnId,
                                transactionType: 'feedSalesReturn',
                                workType: 'Feed Return',
                                tDate: $returnDate,
                                qty: $qty,
                                status: 'approved'
                            );
                        }
                    }
                }
            }

            // 9️⃣ Accounting Logic (company-wise, কিন্তু আগের structure বজায় রেখে)

            if ($request->status === 'approved') {
                $voucherNo   = $sales_return->saleReturnId;
                $voucherType = 'FeedSalesReturn';
                $voucherDate = $returnDate;
                $companyId   = $data->companyId;

                // Return Head (Sales Return Ledger)
                $returnHead = AccountLedgerName::where([
                    'subGroupId'  => '27',
                    'company_id'  => $companyId
                ])->first();

                $chartOfHeadId = $returnHead->id ?? null;

                // Dealer Ledger
                $dealerHead = AccountLedgerName::where([
                    'partyId'   => $data->dealerId,
                    'partyType' => 'D'
                ])->first();

                if ($dealerHead && $chartOfHeadId) {
                    // Credit Dealer (সে আমাদের কাছ থেকে কম পাওনাদার হবে)
                    $this->accountCredit->setCreditData(
                        chartOfHeadId: $dealerHead->id,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: 'Feed Sales return approved credit entry',
                        credit: $totalReturnAmount
                    );

                    // Debit Return Ledger
                    $this->accountDebit->setDebitData(
                        chartOfHeadId: $chartOfHeadId,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: 'Feed Sales return approved debit entry',
                        debit: $totalReturnAmount
                    );

                    // Update balances
                    $dealerHead->update([
                        'current_balance' => $dealerHead->current_balance - $totalReturnAmount
                    ]);

                    $returnHead->update([
                        'current_balance' => $returnHead->current_balance + $totalReturnAmount
                    ]);
                }
            }

            //  🔟 Clear cache after updating status
            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'message' => 'Sales Return Status changed successfully, stock updated, and ledger entries created!',
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update Sales Return Status', 500);
        }
    }

    public function statusUpdate(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            // ✅ 1) validate
            $request->validate([
                'status' => 'required|string|in:approved,declined,pending',
            ]);

            // ✅ 2) sales return fetch + lock (double approve race avoid)
            $sales_return = FeedSalesReturn::where('id', $id)
                ->lockForUpdate()
                ->with([
                    'feed',                         // main sale order
                    'saleReturnDetails.product',    // return details with product
                ])->firstOrFail();

            // ✅ 3) approved হলে আর change হবে না
            if ($sales_return->status === 'approved') {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already approved and cannot be changed.',
                ], 400);
            }

            // ✅ 4) same status হলে stop
            if ($sales_return->status === $request->status) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'The status is already ' . $request->status . '. No changes were made.',
                ], 400);
            }

            $data = $sales_return->feed;
            if (!$data) {
                throw new \Exception("Main sale order (feed) not found for this return.");
            }

            $totalReturnAmount = (float) $sales_return->totalReturnAmount;
            $returnDate        = $sales_return->returnDate;

            $sectorId  = $data->salesPointId ?? null;
            $dealerId  = $data->dealerId ?? null;

            if (!$sectorId) {
                throw new \Exception("salesPointId/sectorId missing in main sale order.");
            }
            if (!$dealerId) {
                throw new \Exception("dealerId missing in main sale order.");
            }

            // ✅ 5) companyId fallback: sale->companyId না থাকলে sector table থেকে
            $companyId = $data->companyId
                ?? \App\Models\Sector::where('id', $sectorId)->value('companyId');

            if (!$companyId) {
                throw new \Exception("CompanyId not found (sale->companyId missing & sector companyId missing).");
            }

            // ✅ 6) Detect fertilizer (Accounting level)
            // companyId=8 OR any item categoryId=6 OR saleReturnId prefix "FRE"
            $prefix = strtoupper(substr((string) $sales_return->saleReturnId, 0, 3));

            $hasFertilizerItem = $sales_return->saleReturnDetails->contains(function ($d) {
                $cat = $d->product?->categoryId;
                if ($cat === null) {
                    $cat = \App\Models\Product::where('id', $d->productId)->value('categoryId');
                }
                return (int) $cat === 6;
            });

            $isFertilizerAcc = ((int) $companyId === 8) || $hasFertilizerItem || ($prefix === 'FRE');

            // ✅ 7) Update status
            $sales_return->status = $request->status;
            $sales_return->appBy  = auth()->id();
            $sales_return->save();

            // ✅ only approved হলে inventory + stock + labour + accounting হবে
            if ($request->status === 'approved') {

                // -----------------------------
                // A) Inventory Ledger + Stock IN
                // -----------------------------
                if ($sales_return->saleReturnDetails->isEmpty()) {
                    throw new \Exception("Sale return details not found. Cannot approve without items.");
                }

                foreach ($sales_return->saleReturnDetails as $returnDetail) {

                    $productId = $returnDetail->productId;
                    $rQty      = (float) $returnDetail->rQty;

                    if (!$productId) continue;
                    if ($rQty <= 0) continue;

                    $product = $returnDetail->product
                        ?? \App\Models\Product::select('categoryId', 'subCategoryId', 'childCategoryId')->find($productId);

                    $categoryId      = $product->categoryId      ?? null;
                    $subCategoryId   = $product->subCategoryId   ?? null;
                    $childCategoryId = $product->childCategoryId ?? null;

                    // ✅ item-wise fertilizer detect (stock/ledger)
                    $isFertilizerItem = ((int) $companyId === 8) || ((int) $categoryId === 6);

                    $trType  = $isFertilizerItem ? 'FertilizerSalesReturn' : 'FeedSalesReturn';
                    $remarks = $isFertilizerItem
                        ? 'Fertilizer Sales Return Adjustment'
                        : 'Feed Sales Return Adjustment';

                    // ✅ inventory ledger entry (stock IN)
                    $this->feedLedgerService->createFeedLedgerEntry(
                        sectorId: $sectorId,
                        productId: $productId,
                        transactionId: $sales_return->saleReturnId,
                        trType: $trType,
                        date: $returnDate,
                        qty: $rQty,
                        remarks: $remarks,
                        categoryId: $categoryId,
                        subCategoryId: $subCategoryId,
                        childCategoryId: $childCategoryId
                    );

                    // ✅ stock increase
                    $this->feedStockService->FeedstoreOrUpdateStock(
                        sectorId: $sectorId,
                        productId: $productId,
                        qty: $rQty,
                        trDate: $returnDate,
                        categoryId: $categoryId,
                        subCategoryId: $subCategoryId,
                        childCategoryId: $childCategoryId
                    );
                }

                // -----------------------------
                // B) Labour Details (আপনার আগের logic 그대로)
                // -----------------------------
                if ($sales_return->isLabourBill) {

                    $labour   = \App\Models\LabourInfo::where('depotId', $sectorId)->first();
                    $labourId = $labour?->id;

                    if ($labourId) {
                        foreach ($sales_return->saleReturnDetails as $returnDetail) {

                            $qty = 0;
                            switch ($sales_return->isLabourBill) {
                                case 'Wrong Posting':
                                    $qty = -(float) $returnDetail->rQty;
                                    break;
                                case 'Company':
                                    $qty = (float) $returnDetail->rQty;
                                    break;
                                default:
                                    $qty = 0;
                                    break;
                            }

                            if ($qty != 0) {
                                $this->labourDetailsAddService->addLabourDetail(
                                    labourId: $labourId,
                                    depotId: $sectorId,
                                    transactionId: $sales_return->saleReturnId,
                                    transactionType: 'feedSalesReturn',
                                    workType: 'Feed Return',
                                    tDate: $returnDate,
                                    qty: $qty,
                                    status: 'approved'
                                );
                            }
                        }
                    }
                }

                // -----------------------------
                // C) Accounting (Return Head + Dealer Head)
                // -----------------------------
                $voucherNo   = $sales_return->saleReturnId;
                $voucherType = $isFertilizerAcc ? 'FertilizerSalesReturn' : 'FeedSalesReturn';
                $voucherDate = $returnDate;

                $creditNote = $isFertilizerAcc
                    ? '[Fertilizer] sales return approved credit entry'
                    : '[Feed] sales return approved credit entry';

                $debitNote = $isFertilizerAcc
                    ? '[Fertilizer] sales return approved debit entry'
                    : '[Feed] sales return approved debit entry';

                // ✅ Return Head: subGroupId=27 + company_id (আপনার screenshot অনুযায়ী company-wise আছে)
                $returnHead = AccountLedgerName::lockForUpdate()
                    ->where('subGroupId', 27)
                    ->where('company_id', $companyId)
                    ->first();

                if (!$returnHead) {
                    throw new \Exception("Sales Return ledger head not found for company_id={$companyId} (subGroupId=27).");
                }

                // ✅ Dealer Head: আপনার ক্ষেত্রে company_id NULL থাকতে পারে, তাই fallback
                $dealerHead = AccountLedgerName::lockForUpdate()
                    ->where('company_id', $companyId)
                    ->where('partyId', $dealerId)
                    ->where('partyType', 'D')
                    ->first();

                if (!$dealerHead) {
                    $dealerHead = AccountLedgerName::lockForUpdate()
                        ->whereNull('company_id')
                        ->where('partyId', $dealerId)
                        ->where('partyType', 'D')
                        ->first();
                }

                if (!$dealerHead) {
                    $dealerHead = AccountLedgerName::lockForUpdate()
                        ->where('partyId', $dealerId)
                        ->where('partyType', 'D')
                        ->first();
                }

                if (!$dealerHead) {
                    throw new \Exception("Dealer ledger head not found for dealerId={$dealerId} (partyType=D).");
                }

                // ✅ Credit Dealer (Dealer due কমবে)
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: $creditNote,
                    credit: $totalReturnAmount
                );

                // ✅ Debit Return Ledger
                $this->accountDebit->setDebitData(
                    chartOfHeadId: $returnHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: $debitNote,
                    debit: $totalReturnAmount
                );

                // ✅ Update balances (আপনার বর্তমান logic অনুযায়ী current_balance)
                $dealerHead->current_balance = (float) $dealerHead->current_balance - $totalReturnAmount;
                $dealerHead->save();

                $returnHead->current_balance = (float) $returnHead->current_balance + $totalReturnAmount;
                $returnHead->save();

                // -----------------------------
                // D) Cashback Commission Cut (ONLY Feed, NOT Fertilizer)
                // -----------------------------
                if (!$isFertilizerAcc && (int)$companyId === 2) {
                    $res = $this->feedSaleCommissionAdjustmentService
                        ->adjustForApprovedReturn($sales_return, $data, $dealerHead);

                    // debug চাইলে (optional)
                    // \Log::info('CommissionReturnAdjustResult', $res);
                }

            }

            // ✅ cache clear
            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'message' => 'Sales Return Status updated successfully (Feed + Fertilizer supported).',
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update Sales Return Status', 500);
        }
    }


    public function destroy(string $id)
    {
        $sales_return = FeedSalesReturn::find($id);
        if (!$sales_return) {
          return response()->json(['message' => 'Feed Sales Return not found'], 404);
        }
        $sales_return->delete();
        return response()->json([
          'message' => 'Feed Sales Return deleted successfully',
        ], 200);
    }
}
