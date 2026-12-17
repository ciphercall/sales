<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chicks\ChicksSaleReturnRequest;
use App\Http\Resources\Chicks\ChicksSaleReturnResource;
use App\Models\AccountLedgerName;
use App\Models\ChicksSaleReturn;
use App\Models\ChicksSaleReturnDetails;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Services\CacheService;
use App\Services\ChicksStockService;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use App\Services\ChicksProductionLedgerService;
class ChicksSaleReturnController extends Controller
{
    private $accountDebit;
    private $accountCredit;
    protected $cacheService;
    protected $chicksStockService;
    protected $chicksLedgerService;


    public function __construct(AccountsDebitService $accountDebit, AccountsCreditService $accountCredit,ChicksProductionLedgerService $chicksLedgerService,CacheService $cacheService, ChicksStockService $chicksStockService,)
    {
      $this->accountDebit = $accountDebit;
      $this->accountCredit = $accountCredit;
      $this->chicksLedgerService = $chicksLedgerService;
      $this->cacheService = $cacheService;
      $this->chicksStockService = $chicksStockService;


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

      $query = ChicksSaleReturn::query();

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
      'data' => ChicksSaleReturnResource::collection($sales_returns),
      'meta' => [
          'current_page' => $sales_returns->currentPage(),
          'last_page' => $sales_returns->lastPage(),
          'per_page' => $sales_returns->perPage(),
          'total' => $sales_returns->total(),
      ]
  ], 200);
    }

    public function store(ChicksSaleReturnRequest $request)
    {
        try {


            DB::beginTransaction();

        // Approved return check directly without calling service
            $approvedReturnExists = ChicksSaleReturn::where('saleId', $request->saleId)
            ->where('status', 'approved')
            ->exists();

            if ($approvedReturnExists) {
                return response()->json([
                    'message' => 'An approved return already exists for this sale.',
                ], 400);
            }

            $sales_return = new ChicksSaleReturn();
            $sales_return->saleReturnId = $request->saleReturnId;
            $sales_return->saleId = $request->saleId;
            $sales_return->dealerId = $request->dealerId;
            $sales_return->bookingId = $request->bookingId;
            $sales_return->cZoneId = $request->cZoneId;
            $sales_return->salesPointId = $request->salesPointId;
            $sales_return->returnBy = $request->returnBy;
            $sales_return->returnDate = $request->returnDate;
            $sales_return->invoiceDate = $request->invoiceDate;
            $sales_return->returnType = $request->returnType;
            $sales_return->reasonSummary = $request->reasonSummary;
            $sales_return->totalReturnQty = $request->totalReturnQty;
            $sales_return->totalReturnAmount = $request->totalReturnAmount;
            $sales_return->detectionAmount = $request->detectionAmount;
            $sales_return->remarks = $request->remarks;
            $sales_return->crBy = auth()->id();
            $sales_return->status = 'pending';

            $sales_return->save();

            //dd($sales_return);


            // Detail input START
            $saleReturnId = $sales_return->id;

            foreach ($request->input('sales_return_details', []) as $detail) {
              $productId = $detail['productId'];
              $unitId = $detail['unitId'];
              $batchNo = $detail['batchNo'];
              $salePrice = $detail['salePrice'];
              $sQty = $detail['sQty'];
              $rQty = $detail['rQty'];
              $unitPrice = $detail['unitPrice'];
              $remarks = $detail['remarks'];

              $rdDetail = new ChicksSaleReturnDetails();
              $rdDetail->saleReturnId = $saleReturnId;
              $rdDetail->productId = $productId;
              $rdDetail->unitId = $unitId;
              $rdDetail->batchNo = $batchNo;
              $rdDetail->salePrice = $salePrice;
              $rdDetail->sQty = $sQty;
              $rdDetail->rQty = $rQty;
              $rdDetail->unitPrice = $unitPrice;
              $rdDetail->remarks = $remarks;
              $rdDetail->save();
            }
            // Detail input END
            DB::commit();

            return response()->json([
              'message' => 'Chicks Sales Return created successfully',
              'data' => new ChicksSaleReturnResource($sales_return),
            ], 200);
          } catch (\Exception $e) {
            // Handle the exception here
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
          }
    }


    public function show($id)
    {
        $sales_return = ChicksSaleReturn::find($id);
        if (!$sales_return) {
          return response()->json(['message' => 'Chicks Sales Return not found'], 404);
        }
        return new ChicksSaleReturnResource($sales_return);
    }


    public function update(ChicksSaleReturnRequest $request, string $id)
    {
        try {
            $sales_return = ChicksSaleReturn::find($id);

            if (!$sales_return) {
              return response()->json(['message' => 'Chicks Sales Return not found.'], 404);
            }

            // Update the main SalesReturn fields
            $sales_return->saleId = $request->saleId;
            $sales_return->dealerId = $request->dealerId;
            $sales_return->bookingId = $request->bookingId;
            $sales_return->cZoneId = $request->cZoneId;
            $sales_return->salesPointId = $request->salesPointId;
            $sales_return->returnBy = $request->returnBy;
            $sales_return->returnDate = $request->returnDate;
            $sales_return->invoiceDate = $request->invoiceDate;
            $sales_return->returnType = $request->returnType;
            $sales_return->reasonSummary = $request->reasonSummary;
            $sales_return->totalReturnQty = $request->totalReturnQty;
            $sales_return->totalReturnAmount = $request->totalReturnAmount;
            $sales_return->detectionAmount = $request->detectionAmount;
            $sales_return->remarks = $request->remarks;

            $sales_return->status = 'pending';

            $sales_return->update();

            // Update SalesReturnDetails
            $upDetailIds = $sales_return->details()->pluck('id')->toArray();

            foreach ($request->input('sales_return_details', []) as $detail) {
              if (isset($detail['id']) && in_array($detail['id'], $upDetailIds)) {

                $rdDetail = ChicksSaleReturnDetails::find($detail['id']);
                $rdDetail->productId = $detail['productId'];
                $rdDetail->unitId = $detail['unitId'];
                $rdDetail->batchNo = $detail['batchNo'];
                $rdDetail->salePrice = $detail['salePrice'];
                $rdDetail->sQty = $detail['sQty'];
                $rdDetail->rQty = $detail['rQty'];
                $rdDetail->unitPrice = $detail['unitPrice'];
                $rdDetail->remarks = $detail['remarks'];
                $rdDetail->save();

                // Remove updated detail ID from the list of existing IDs
                $upDetailIds = array_diff($upDetailIds, [$rdDetail->id]);
              } else {
                // Create new detail if not exists
                $rdDetail = new ChicksSaleReturnDetails();
                $rdDetail->saleReturnId = $sales_return->id;
                $rdDetail->productId = $detail['productId'];
                $rdDetail->unitId = $detail['unitId'];
                $rdDetail->batchNo = $detail['batchNo'];
                $rdDetail->salePrice = $detail['salePrice'];
                $rdDetail->sQty = $detail['sQty'];
                $rdDetail->rQty = $detail['rQty'];
                $rdDetail->unitPrice = $detail['unitPrice'];
                $rdDetail->remarks = $detail['remarks'];
                $rdDetail->save();
              }
            }

            // Delete removed details
            ChicksSaleReturnDetails::whereIn('id', $upDetailIds)->delete();

            return response()->json([
              'message' => 'Chicks Sales Return updated successfully',
              'data' => new ChicksSaleReturnResource($sales_return),
            ], 200);
          } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
          }
    }


    public function statusUpdateold(Request $request, $id)
    {
        DB::beginTransaction();
        try {
            // Validate the new status value
            $request->validate([
                'status' => 'required|string|in:approved,declined,pending',
            ]);

            // Find the sales return record
            $sales_return = ChicksSaleReturn::with(['chicks', 'saleReturnDetails'])->findOrFail($id);

            // Prevent any updates if the current status is already approved
            if ($sales_return->status === 'approved') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'The status is already approved and cannot be changed.',
                ], 400);
            }

            // Check if the requested status is the same as the current status
            if ($sales_return->status === $request->status) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'The status is already ' . $request->status . '. No changes were made.',
                ], 400);
            }
            // Debugging output
            // dd($sales_return->saleReturnDetails->toArray());

            $data = $sales_return->chicks;

            // Update sales return status
            $sales_return->status = $request->status;
            $sales_return->appBy = auth()->id();
            $totalReturnAmount = $sales_return->totalReturnAmount;
            $sales_return->save();

            // Ensure salesReturnDetails exists before looping
            if ($sales_return->saleReturnDetails->isNotEmpty()) {
                foreach ($sales_return->saleReturnDetails as $returnDetail) {
                    // Debugging output
                    // dd([
                    //     'Product ID' => $returnDetail->productId,
                    //     'Returned Qty' => $returnDetail->rQty,
                    //     'Sales Point ID' => $data->salesPointId ?? 'N/A',
                    //     'Transaction ID' => $sales_return->id
                    // ]);

                    // Create Ledger Entry
                    $this->chicksLedgerService->createChicksLedgerEntry(
                        hatcheryId: $data->salesPointId ?? null,
                        productId: $returnDetail->productId,
                        transactionId: $sales_return->saleReturnId,
                        breedId: $returnDetail->breedId ?? null,
                        trType: 'Sales Return',
                        date: now(),
                        approxQty: 0,
                        finalQty: $returnDetail->rQty,
                        batchNo: $returnDetail->batchNo ?? null,
                        remarks: 'Chicks Sales Return Adjustment'
                    );

                    // Store or Update chicks Stock (if applicable)
                    $this->chicksStockService->ChicksstoreOrUpdateStock(
                        sectorId: $data->salesPointId ?? null,
                        productId: $returnDetail->productId,
                        breedId: $returnDetail->breedId ?? null,
                        stockDate: now(),
                        approxQty: 0,
                        finalQty: $returnDetail->rQty,
                        batchNo: $returnDetail->batchNo ?? null,
                        stockType: 'in', // or whatever is applicable for return
                        status: 'finalized'
                    );


                }
            } else {

            }

            // Accounting Logic (unchanged)
            $voucherNo = $sales_return->saleReturnId;
            $voucherType = 'ChicksSalesReturn';
            $voucherDate = $sales_return->returnDate;
            $companyId = $data->companyId;
            $returnHead = AccountLedgerName::where(['subGroupId' => '27', 'company_id' => $companyId])->first();
            $chartOfHeadId = $returnHead->id;
            $dealerHead = AccountLedgerName::where(['partyId' => $data->dealerId, 'partyType' => 'D'])->first();

            // Credit Logic
            $this->accountCredit->setCreditData(
                chartOfHeadId: $dealerHead->id,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: $voucherType,
                voucherDate: $voucherDate,
                note: 'Chicks Sales return approved credit entry',
                credit: $totalReturnAmount
            );

            // Debit Logic
            $this->accountDebit->setDebitData(
                chartOfHeadId: $chartOfHeadId,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: $voucherType,
                voucherDate: $voucherDate,
                note: 'Chicks Sales return approved debit entry',
                debit: $totalReturnAmount
            );

            // Update dealer and return ledger balances
            $dealerHead->update([
                'chicksCurrentBalance' => $dealerHead->chicksCurrentBalance - $totalReturnAmount
            ]);

            $returnHead->update([
                'current_balance' => $returnHead->current_balance + $totalReturnAmount
            ]);

            // Clear cache after updating status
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
        // 1) Validate incoming status
        $request->validate([
            'status' => 'required|string|in:approved,declined,pending',
        ]);

        // 2) Load return with required relations
        $sales_return = \App\Models\ChicksSaleReturn::with([
            'chicks',            // => the original sale (must have dealerId, salesPointId, companyId, dueAmount, paymentStatus)
            'saleReturnDetails', // => products, rQty, batchNo, salePrice, breedId (optional)
        ])->find($id);

        if (!$sales_return) {
            return response()->json(['message' => 'Chicks Sales Return not found'], 404);
        }

        // 3) Block if already approved
        if ($sales_return->status === 'approved') {
            return response()->json([
                'status'  => 'error',
                'message' => 'The status is already approved and cannot be changed.',
            ], 400);
        }

        // 4) Ignore if same status requested
        if ($sales_return->status === $request->status) {
            return response()->json([
                'status'  => 'error',
                'message' => 'The status is already ' . $request->status . '. No changes were made.'
            ], 400);
        }

        // 5) Prepare basics
        $newStatus     = $request->status;
        $sale          = $sales_return->chicks; // original sale row
        $companyId     = (int)($sale->companyId ?? 3);
        $dealerId      = (int)($sale->dealerId);
        $sectorId      = (int)($sale->salesPointId);

        // 6) Assign approver and status now; business actions only if 'approved'
        $sales_return->status = $newStatus;
        $sales_return->appBy  = auth()->id();
        $sales_return->save();

        // === APPROVAL PATH ===
        if ($newStatus === 'approved') {
            // 6.a) Ensure we have details
            if (!$sales_return->saleReturnDetails || $sales_return->saleReturnDetails->isEmpty()) {
                DB::rollBack();
                return response()->json([
                    'message' => 'No return details found to approve.'
                ], 422);
            }

            // 6.b) STOCK IN (direct finalized row closing += rQty) + LEDGER
            foreach ($sales_return->saleReturnDetails as $rd) {
                $productId = (int)$rd->productId;
                $batchNo   = (string)($rd->batchNo ?? '');
                $rQty      = (float)$rd->rQty;

                if ($batchNo === '') {
                    DB::rollBack();
                    return response()->json([
                        'message' => "Batch no missing for product ID {$productId}"
                    ], 422);
                }
                if ($rQty <= 0) {
                    DB::rollBack();
                    return response()->json([
                        'message' => "Return qty must be > 0 for product ID {$productId}"
                    ], 422);
                }

                // Directly add back to finalized stock (no new row)
                $this->chicksLedgerService->addBackToFinalizedByBatch(
                    sectorId:  $sectorId,
                    productId: $productId,
                    batchNo:   $batchNo,
                    qty:       $rQty
                );

                // Ledger: Sales Return (IN)
                $this->chicksLedgerService->createChicksLedgerEntry(
                    hatcheryId:  $sectorId,
                    productId:   $productId,
                    transactionId: (string)$sales_return->saleReturnId,
                    breedId:     $rd->breedId ?? null,
                    trType:      'Sales Return',
                    date:        $sales_return->returnDate ?? now(),
                    approxQty:   0,
                    finalQty:    $rQty,
                    batchNo:     $batchNo,
                    remarks:     'Chicks Sales Return Adjustment'
                );
            }

            // 6.c) Accounting entries
            $voucherNo   = (string)$sales_return->saleReturnId;
            $voucherType = 'ChicksSalesReturn';
            $voucherDate = $sales_return->returnDate ?? now();

            // Dealer & Return Heads
            $dealerHead = \App\Models\AccountLedgerName::where([
                'partyId'   => $dealerId,
                'partyType' => 'D'
            ])->first();
            $returnHead = \App\Models\AccountLedgerName::where([
                'subGroupId' => '27',           // your "Sales Return" ledger subgroup
                'company_id' => $companyId
            ])->first();
            // dd( $returnHead);

            if (!$dealerHead || !$returnHead) {
                DB::rollBack();
                return response()->json([
                    'message' => 'Ledger heads not found for dealer/return. Cannot approve.'
                ], 422);
            }

            // Amount to adjust (already computed on header)
            $totalReturnAmount = (float)$sales_return->totalReturnAmount;

            // Credit Dealer (reduce receivable)
            $this->accountCredit->setCreditData(
                chartOfHeadId: $dealerHead->id,
                companyId:     $companyId,
                voucherNo:     $voucherNo,
                voucherType:   $voucherType,
                voucherDate:   $voucherDate,
                note:          'Chicks Sales return approved credit entry',
                credit:        $totalReturnAmount
            );

            // Debit Return Head
            $this->accountDebit->setDebitData(
                chartOfHeadId: $returnHead->id,
                companyId:     $companyId,
                voucherNo:     $voucherNo,
                voucherType:   $voucherType,
                voucherDate:   $voucherDate,
                note:          'Chicks Sales return approved debit entry',
                debit:         $totalReturnAmount
            );

            // Update ledger running balances
            $dealerHead->update([
                'chicksCurrentBalance' => (float)$dealerHead->chicksCurrentBalance - $totalReturnAmount
            ]);
            $returnHead->update([
                'current_balance' => (float)$returnHead->current_balance + $totalReturnAmount
            ]);

            // 6.d) OPTIONAL: Reduce original sale due & payment status (if exists)
            if ($sale) {
                $prevDue   = (float)$sale->dueAmount;
                $newDue    = max($prevDue - $totalReturnAmount, 0.0);

                // Recompute paymentStatus
                if ($newDue <= 0) {
                    // Keep Paid if already Paid; otherwise set Paid
                    $newPaymentStatus = 'Paid';
                } elseif ($newDue < $sale->totalAmount) {
                    $newPaymentStatus = 'Partial';
                } else {
                    $newPaymentStatus = 'Due';
                }

                $sale->update([
                    'dueAmount'     => $newDue,
                    'paymentStatus' => $newPaymentStatus,
                ]);
            }
        }

        // 7) Clear application caches (if any)
        if (property_exists($this, 'cacheService') && $this->cacheService) {
            $this->cacheService->clearAllCache();
        }

        DB::commit();

        return response()->json([
            'message' => 'Sales Return Status updated successfully!',
            'data'    => [
                'id'        => $sales_return->id,
                'status'    => $sales_return->status,
            ]
        ], 200);

    } catch (\Throwable $e) {
        DB::rollBack();
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to update Sales Return Status', 500);
    }
}

    public function destroy($id)
    {
        $sales_return = ChicksSaleReturn::find($id);
        if (!$sales_return) {
          return response()->json(['message' => 'Chicks Sales Return not found'], 404);
        }
        $sales_return->delete();
        return response()->json([
          'message' => 'Chicks Sales Return deleted successfully',
        ], 200);
    }
}
