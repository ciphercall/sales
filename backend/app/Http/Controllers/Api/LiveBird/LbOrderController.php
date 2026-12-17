<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\LiveBird\LbOrderRequest;
use App\Http\Resources\LiveBird\LbOrderResource;
use App\Models\AccountLedgerName;
use App\Models\DailyPrice;
use App\Models\LbOrder;
use App\Models\LbOrderDetails;
use App\Models\Product;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use App\Services\LbProductionLedgerService;
use App\Services\LbStockService;
use App\Services\AddSmsService;
use App\Services\CacheService;
use Illuminate\Support\Facades\DB;
use App\Services\InvoiceWisePaymentService;
use App\Services\LabourDetailsAddService;
use Carbon\Carbon;
use App\Traits\SectorFilter;
use App\Models\Commission;

class LbOrderController extends Controller
{
    use SectorFilter;

    private $accountDebit;
    private $accountCredit;
    protected $feedLedgerService;
    protected $cacheService;
    protected $feedStockService;
    protected $invoicePayment;
    protected $labourDetailsAddService;
    protected $sendOrderConfirmationSms;
    public function __construct(
        AccountsDebitService $accountDebit,
        AccountsCreditService $accountCredit,
        LbProductionLedgerService $feedLedgerService,
        LbStockService $feedStockService,
        CacheService $cacheService,
        InvoiceWisePaymentService $invoicePayment,
        LabourDetailsAddService $labourDetailsAddService,
        AddSmsService $sendOrderConfirmationSms // Inject it correctly
    ) {
        $this->accountDebit = $accountDebit;
        $this->accountCredit = $accountCredit;
        $this->feedLedgerService = $feedLedgerService;
        $this->feedStockService = $feedStockService;
        $this->cacheService = $cacheService;
        $this->invoicePayment = $invoicePayment;
        $this->labourDetailsAddService = $labourDetailsAddService;
        $this->sendOrderConfirmationSms = $sendOrderConfirmationSms; // ✅ FIXED
    }

    public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $feedId          = $request->feedId;
        $dealerId        = $request->dealerId;
        $bookingId       = $request->bookingId;
        $salesPointId    = $request->salesPointId;
        $salesPerson     = $request->salesPerson;
        $saleCategoryId  = $request->saleCategoryId;
        $productId       = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $startDate       = $request->input('startDate', $oneYearAgo);
        $endDate         = $request->input('endDate', $today);
        $status          = $request->status;
        $limit           = $request->input('limit', 100);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $query = LbOrder::query()
            ->select('lb_orders.*')
            ->selectSub(function ($sub) {
                $sub->from('lb_sales_returns')
                    ->join('lb_sales_return_details', 'lb_sales_return_details.saleReturnId', '=', 'lb_sales_returns.id')
                    ->whereColumn('lb_sales_returns.saleId', 'lb_orders.id')
                    ->where('lb_sales_returns.status', 'approved')
                    ->whereNull('lb_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('lb_sales_returns')
                    ->join('lb_sales_return_details', 'lb_sales_return_details.saleReturnId', '=', 'lb_sales_returns.id')
                    ->whereColumn('lb_sales_returns.saleId', 'lb_orders.id')
                    ->where('lb_sales_returns.status', 'approved')
                    ->whereNull('lb_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            ->with(['dealer', 'sector', 'feedDetails.product.childCategory'])
            // ->where('lb_orders.saleCategoryId', 2); // ✅ Only Live Bird data
            ->whereIn('lb_orders.saleCategoryId', [2, 3]); // ✅ Live Bird + Cull Bird data

        // Sector filter
        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (!empty($sectorIds)) {
                $query->whereIn('salesPointId', $sectorIds);
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // Filters
        if ($feedId) {
            $query->where('feedId', 'LIKE', '%' . $feedId . '%');
        }
        if ($dealerId) {
            $query->where('dealerId', $dealerId);
        }
        if ($bookingId) {
            $query->where('bookingId', $bookingId);
        }
        if ($salesPointId) {
            $query->where('salesPointId', $salesPointId);
        }
        if ($salesPerson) {
            $query->where('salesPerson', $salesPerson);
        }
        if ($saleCategoryId) {
            $query->where('saleCategoryId', $saleCategoryId);
        }
        if ($productId) {
            $query->whereHas('feedDetails', function ($q) use ($productId) {
                $q->where('productId', $productId);
            });
        }
        if ($childCategoryId) {
            $query->whereHas('feedDetails.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }
        if ($startDate && $endDate) {
            $query->whereBetween('invoiceDate', [$startDate, $endDate]);
        }
        if ($status) {
            $query->where('status', $status);
        }

        $lb_orders = $query->latest()->paginate($limit);

        /**
         * 🟨 Extra Step: Fetch Feed Return Details using same date filter
         */
        $returnRows = DB::table('view_lb_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'totalAmount',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',       // sale kg
                'pcsQty',    // sale pcs
                'rQty',      // return kg
                'rPcsQty',   // return pcs
                'salePrice',
                'totalReturnAmount',
                'returnPurpose',
                'status',
            ])
            ->whereBetween('returnDate', [$startDate, $endDate])
            ->where('status', 'approved') // ✅ pending return block

            // ->where('feed_order_code', 'LIKE', 'LFO%') // ✅ Only Live Bird returns
            ->where(function ($q) {
                $q->where('feed_order_code', 'LIKE', 'LFO%')
                    ->orWhere('feed_order_code', 'LIKE', 'CLO%');
            }) // ✅ Live Bird + Cull Bird returns
            ->orderBy('returnDate', 'asc')
            ->get();

        $returnRows = $returnRows->map(function ($item) {
            $rQty      = (float) ($item->rQty ?? 0);
            $salePrice = (float) ($item->salePrice ?? 0);

            // ✅ LB/Cull Bird e kg * price
            $item->totalReturnAmount = round($rQty * $salePrice, 2);

            // ✅ Net amount
            $item->netAmount = (float) ($item->totalAmount ?? 0) - $item->totalReturnAmount;

            return $item;
        });

        $groupedReturns = $returnRows->groupBy('return_id');

        return response()->json([
            'message' => 'Success!',
            'data' => LbOrderResource::collection($lb_orders),
            'returns' => $groupedReturns, // ✅ Include return data
            'meta' => [
                'current_page' => $lb_orders->currentPage(),
                'last_page'    => $lb_orders->lastPage(),
                'per_page'     => $lb_orders->perPage(),
                'total'        => $lb_orders->total(),
            ]
        ], 200);
    }

    public function indexWastage(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $feedId          = $request->feedId;
        $dealerId        = $request->dealerId;
        $bookingId       = $request->bookingId;
        $salesPointId    = $request->salesPointId;
        $salesPerson     = $request->salesPerson;
        $productId       = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $startDate       = $request->input('startDate', $oneYearAgo);
        $endDate         = $request->input('endDate', $today);
        $status          = $request->status;
        $limit           = $request->input('limit', 100);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $query = LbOrder::query()
            ->select('lb_orders.*')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'lb_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'lb_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            ->with(['dealer', 'sector', 'feedDetails.product.childCategory'])
            //->where('lb_orders.saleCategoryId', 7); // ✅ Only Wastage data
            ->whereIn('lb_orders.saleCategoryId', [7, 8]);

        // Sector filter
        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (!empty($sectorIds)) {
                $query->whereIn('salesPointId', $sectorIds);
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // Filters
        if ($feedId) {
            $query->where('feedId', 'LIKE', '%' . $feedId . '%');
        }
        if ($dealerId) {
            $query->where('dealerId', $dealerId);
        }
        if ($bookingId) {
            $query->where('bookingId', $bookingId);
        }
        if ($salesPointId) {
            $query->where('salesPointId', $salesPointId);
        }
        if ($salesPerson) {
            $query->where('salesPerson', $salesPerson);
        }
        if ($productId) {
            $query->whereHas('feedDetails', function ($q) use ($productId) {
                $q->where('productId', $productId);
            });
        }
        if ($childCategoryId) {
            $query->whereHas('feedDetails.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }
        if ($startDate && $endDate) {
            $query->whereBetween('invoiceDate', [$startDate, $endDate]);
        }
        if ($status) {
            $query->where('status', $status);
        }

        $lb_orders = $query->latest()->paginate($limit);

        /**
         * 🟨 Extra Step: Fetch Feed Return Details using same date filter
         */
        $returnRows = DB::table('view_feed_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'totalAmount',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
                'totalReturnAmount',
            ])
            ->whereBetween('returnDate', [$startDate, $endDate])
            ->where('feed_order_code', 'LIKE', 'WSO%') // ✅ Only Wastage returns
            ->orderBy('returnDate', 'asc')
            ->get();

        // Add bag calculations
        $returnRowsWithBags = $returnRows->map(function ($item) {
            $size = floatval($item->sizeOrWeight) ?: 0;
            $qty = floatval($item->qty) ?: 0;
            $rQty = floatval($item->rQty) ?: 0;
            $salePrice = floatval($item->salePrice);

            // Bag quantity calculation
            $item->bagQty  = $size > 0 ? round($qty / $size, 2) : 0;
            $item->rBagQty = $size > 0 ? round($rQty / $size, 2) : 0;

            // Return amount using returnBagQty * salePrice (same as Resource)
            $item->totalReturnAmount = round($item->rBagQty * $salePrice, 2);

            // Net amount = totalAmount - return amount
            $item->netAmount = floatval($item->totalAmount) - $item->totalReturnAmount;

            return $item;
        });


        $groupedReturns = $returnRowsWithBags->groupBy('return_id');

        return response()->json([
            'message' => 'Success!',
            'data' => LbOrderResource::collection($lb_orders),
            'returns' => $groupedReturns, // ✅ Include return data
            'meta' => [
                'current_page' => $lb_orders->currentPage(),
                'last_page'    => $lb_orders->lastPage(),
                'per_page'     => $lb_orders->perPage(),
                'total'        => $lb_orders->total(),
            ]
        ], 200);
    }


    public function store(LbOrderRequest $request)
    {
        try {


            DB::beginTransaction();

            $feed_order = new LbOrder();
            $feed_order->feedId = $request->feedId;
            $feed_order->bookingId = $request->bookingId;
            $feed_order->saleCategoryId = $request->saleCategoryId;
            $feed_order->subCategoryId = $request->subCategoryId;
            $feed_order->childCategoryId = $request->childCategoryId;
            $feed_order->dealerId = $request->dealerId;
            $feed_order->salesPointId = $request->salesPointId;
            $feed_order->feedDraftId = $request->feedDraftId;
            $feed_order->companyId = $request->companyId;
            // $feed_order->companyId = 2;
            $feed_order->saleType = $request->saleType;
            $feed_order->salesPerson = $request->salesPerson;
            $approvedCommission = Commission::where('dealerId', $request->dealerId)
                ->where('status', 'approved')
                ->first();
            $feed_order->commissionId = $approvedCommission?->id ?? null;
            $feed_order->transportType = $request->transportType;
            $feed_order->loadBy = $request->loadBy;
            $feed_order->isLabourBill = $request->isLabourBill;
            $feed_order->weightScaleId = $request->weightScaleId ?? null;
            $feed_order->transportBy = $request->transportBy;
            $feed_order->outTransportInfo = json_encode($request->outTransportInfo);
            $feed_order->subTotal = $request->subTotal;
            $feed_order->dueAmount = $request->totalAmount;
            $feed_order->totalAmount = $request->totalAmount;
            $feed_order->discount = $request->discount;
            $feed_order->discountType = $request->discountType;
            $feed_order->fDiscount = $request->fDiscount;
            $feed_order->vat = $request->vat;
            $feed_order->invoiceDate = $request->invoiceDate;
            $feed_order->note = $request->note;
            $feed_order->pOverRideBy = $request->pOverRideBy;
            $feed_order->transportCost = $request->transportCost;
            $feed_order->othersCost = json_encode($request->othersCost);
            $feed_order->dueDate = $request->dueDate;
            $feed_order->depotCost = $request->depotCost;
            $feed_order->chartOfHeadId = $request->chartOfHeadId;
            $feed_order->paymentStatus = 'DUE';
            $feed_order->billingAddress = $request->billingAddress;
            $feed_order->deliveryAddress = $request->deliveryAddress;
            // Tally
            $feed_order->tallySessionId = $request->tallySessionId ?? null;
            $feed_order->isTallyPosting = $request->boolean('isTallyPosting');
            $feed_order->isOutSidePosting = $request->boolean('isOutSidePosting');
            $feed_order->isKgSalable = $request->isKgSalable;
            // $feed_order->isKgSalable = (int) $request->saleCategoryId === 7
            //                         ? true
            //                         : $request->isKgSalable;
            $feed_order->crBy = auth()->id();
            $feed_order->status = 'pending';

            $feed_order->save();

            //dd($feed_order);


            // Detail input START
            $feedId = $feed_order->id;

            foreach ($request->input('feed_details', []) as $detail) {
                $productId = $detail['productId'];
                $tradePrice = $detail['tradePrice'];
                $salePrice = $detail['salePrice'];
                $qty = $detail['qty'];
                $unitId = $detail['unitId'];
                $unitBatchNo = $detail['unitBatchNo'] ?? null;
                $weightScaleId = $detail['weightScaleId'] ?? null;
                $scaleWeight = $detail['scaleWeight'] ?? null;
                $pcsQty = $detail['pcsQty'] ?? null;
                $remarks = $detail['remarks'] ?? null;

                $dbDetail = new LbOrderDetails();
                $dbDetail->feedId = $feedId;
                $dbDetail->productId = $productId;
                $dbDetail->tradePrice = $tradePrice;
                $dbDetail->salePrice = $salePrice;
                $dbDetail->qty = $qty;
                $dbDetail->unitId = $unitId;
                $dbDetail->unitBatchNo = $unitBatchNo;
                $dbDetail->weightScaleId = $weightScaleId;
                $dbDetail->scaleWeight = $scaleWeight;
                $dbDetail->pcsQty = $pcsQty;
                $dbDetail->remarks = $remarks;
                $dbDetail->save();
            }
            // Detail input END
            DB::commit();

            if ($feed_order->saleCategoryId == 2) {
                $message = 'Live Bird created successfully';
            } elseif ($feed_order->saleCategoryId == 7) {
                $message = 'Wastage created successfully';
            } elseif ($feed_order->saleCategoryId == 6) {
                $message = 'Fertilizer created successfully';
            } elseif ($feed_order->saleCategoryId == 3) {
                $message = 'Cull Bird created successfully';
            } else {
                $message = 'Feed Order created successfully';
            }

            return response()->json([
                'message' => $message,
                'data' => new LbOrderResource($feed_order),
            ], 200);

            // return response()->json([
            //     'message' => 'Feed Order created successfully',
            //     'data' => new FeedOrderResource($feed_order),
            // ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $feed_order = LbOrder::find($id);
        if (!$feed_order) {
            return response()->json(['message' => 'LB Order not found'], 404);
        }
        return new LbOrderResource($feed_order);
    }


    public function update(LbOrderRequest $request,  $id)
    {
        try {
            $feed_order = LbOrder::find($id);

            if (!$feed_order) {
                return $this->sendError('Lb Order not found.');
            }

            // Check if the FeedOrder is approved
            if (in_array($feed_order->status, ['approved', 'delivered'])) {
                return response()->json([
                    'message' => 'Cannot modify products for approved or delivered lb Order.'
                ], 403);
            }

            // Update the main FeedOrder fields
            $feed_order->bookingId = $request->bookingId;
            $feed_order->saleCategoryId = $request->saleCategoryId;
            $feed_order->subCategoryId = $request->subCategoryId;
            $feed_order->childCategoryId = $request->childCategoryId;
            $feed_order->dealerId = $request->dealerId;
            $feed_order->salesPointId = $request->salesPointId;
            $feed_order->feedDraftId = $request->feedDraftId;
            $feed_order->companyId = $request->companyId;
            // $feed_order->companyId = 2;
            $feed_order->saleType = $request->saleType;
            $feed_order->salesPerson = $request->salesPerson;
            $approvedCommission = Commission::where('dealerId', $request->dealerId)
                ->where('status', 'approved')
                ->first();

            $feed_order->commissionId = $approvedCommission?->id ?? null;
            $feed_order->transportType = $request->transportType;
            $feed_order->loadBy = $request->loadBy;
            $feed_order->isLabourBill = $request->isLabourBill;
            $feed_order->weightScaleId = $request->weightScaleId ?? null;
            $feed_order->transportBy = $request->transportBy;
            $feed_order->outTransportInfo = json_encode($request->outTransportInfo);
            $feed_order->subTotal = $request->subTotal;
            $feed_order->dueAmount = $request->totalAmount;
            $feed_order->totalAmount = $request->totalAmount;
            $feed_order->discount = $request->discount;
            $feed_order->discountType = $request->discountType;
            $feed_order->fDiscount = $request->fDiscount;
            $feed_order->vat = $request->vat;
            $feed_order->invoiceDate = $request->invoiceDate;
            $feed_order->note = $request->note;
            $feed_order->pOverRideBy = $request->pOverRideBy;
            $feed_order->transportCost = $request->transportCost;
            $feed_order->othersCost = json_encode($request->othersCost);
            $feed_order->dueDate = $request->dueDate;
            $feed_order->depotCost = $request->depotCost;
            $feed_order->chartOfHeadId = $request->chartOfHeadId;
            $feed_order->paymentStatus = 'DUE';
            $feed_order->billingAddress = $request->billingAddress;
            $feed_order->deliveryAddress = $request->deliveryAddress;
            // Tally
            $feed_order->tallySessionId = $request->tallySessionId ?? null;
            $feed_order->isTallyPosting = $request->boolean('isTallyPosting');
            $feed_order->isOutSidePosting = $request->boolean('isOutSidePosting');
            $feed_order->isKgSalable = $request->isKgSalable;

        //    $feed_order->isKgSalable = (int) $request->saleCategoryId === 7
        //                         ? true
        //                         : ($request->has('isKgSalable')
        //                             ? $request->boolean('isKgSalable')
        //                             : $feed_order->isKgSalable);

            // $feed_order->status = $request->status;
            $feed_order->status = 'pending';

            $feed_order->save();

            // Update LbOrderDetails
            $existingDetailIds = $feed_order->details()->pluck('id')->toArray();

            foreach ($request->input('feed_details', []) as $detail) {
                if (isset($detail['id']) && in_array($detail['id'], $existingDetailIds)) {
                    // Update existing detail
                    $sbDetail = LbOrderDetails::find($detail['id']);
                    $sbDetail->productId = $detail['productId'];
                    $sbDetail->tradePrice = $detail['tradePrice'];
                    $sbDetail->salePrice = $detail['salePrice'];
                    $sbDetail->qty = $detail['qty'];
                    $sbDetail->unitId = $detail['unitId'];
                    $sbDetail->unitBatchNo = $detail['unitBatchNo'] ?? null;
                    $sbDetail->remarks = $detail['remarks'] ?? null;
                    // $sbDetail->weightScaleId = $detail['weightScaleId'] ?? null;
                    // $sbDetail->scaleWeight = $detail['scaleWeight'] ?? null;
                    // $sbDetail->pcsQty = $detail['pcsQty'] ?? null;
                    $sbDetail->weightScaleId = data_get($detail, 'weightScaleId');
                    $sbDetail->scaleWeight   = data_get($detail, 'scaleWeight');
                    $sbDetail->pcsQty        = data_get($detail, 'pcsQty');

                    $sbDetail->save();

                    // Remove updated detail ID from the list of existing IDs
                    $existingDetailIds = array_diff($existingDetailIds, [$sbDetail->id]);
                } else {
                    // Create new detail if not exists
                    $sbDetail = new LbOrderDetails();
                    $sbDetail->feedId = $feed_order->id;
                    $sbDetail->productId = $detail['productId'];
                    $sbDetail->tradePrice = $detail['tradePrice'];
                    $sbDetail->salePrice = $detail['salePrice'];
                    $sbDetail->qty = $detail['qty'];
                    $sbDetail->unitId = $detail['unitId'];
                    $sbDetail->unitBatchNo = $detail['unitBatchNo'];
                    $sbDetail->remarks = $detail['remarks'];
                    // $sbDetail->weightScaleId = $detail['weightScaleId'];
                    // $sbDetail->scaleWeight = $detail['scaleWeight'];
                    // $sbDetail->pcsQty = $detail['pcsQty'];
                    $sbDetail->weightScaleId = data_get($detail, 'weightScaleId', null);
                    $sbDetail->scaleWeight   = data_get($detail, 'scaleWeight', null);
                    $sbDetail->pcsQty        = data_get($detail, 'pcsQty', null);
                    $sbDetail->save();
                }
            }

            // Delete removed details
            LbOrderDetails::whereIn('id', $existingDetailIds)->delete();

            // $message = $feed_order->saleCategoryId == 2
            // ? 'Live Bird updated successfully'
            // : 'Feed Order updated successfully';

            if ($feed_order->saleCategoryId == 2) {
                $message = 'Live Bird updated successfully';
            } elseif ($feed_order->saleCategoryId == 7) {
                $message = 'Wastage updated successfully';
            } elseif ($feed_order->saleCategoryId == 6) {
                $message = 'Fertilizer updated successfully';
            } elseif ($feed_order->saleCategoryId == 3) {
                $message = 'Cull Bird updated successfully';
            } else {
                $message = 'Feed Order updated successfully';
            }

            return response()->json([
                'message' => $message,
                'data' => new LbOrderResource($feed_order),
            ], 200);

            // return response()->json([
            //     'message' => 'Feed Order updated successfully',
            //     'data' => new LbOrderResource($feed_order),
            // ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    //   .............................................................
    // public function statusUpdateOld(Request $request, $id)
    // {
    //     DB::beginTransaction();

    //     try {
    //         $request->validate([
    //             'status' => 'required|string|in:approved,pending,delivered,due,declined'
    //         ]);

    //         $feed_order = LbOrder::with(['feedDetails.product', 'dealer'])
    //             ->lockForUpdate()
    //             ->find($id);

    //         if (!$feed_order) {
    //             DB::rollBack();
    //             return response()->json([
    //                 'message' => 'Order not found'
    //             ], 404);
    //         }

    //         $oldStatus = strtolower((string) $feed_order->status);
    //         $newStatus = strtolower((string) $request->status);

    //         // delivered হয়ে গেলে আর update হবে না
    //         if ($oldStatus === 'delivered') {
    //             DB::rollBack();
    //             return response()->json([
    //                 'message' => 'Delivered order cannot be changed.'
    //             ], 403);
    //         }

    //         // only LB(2) & Wastage(7)
    //         if (!in_array((int) $feed_order->saleCategoryId, [2, 7], true)) {
    //             DB::rollBack();
    //             return response()->json([
    //                 'message' => 'This statusUpdate supports only saleCategoryId 2 (LB) and 7 (Wastage).'
    //             ], 422);
    //         }

    //         $sectorId = (int) $feed_order->salesPointId;

    //         // sector wise companyId
    //         $companyId = (int) DB::table('sectors')
    //             ->where('id', $sectorId)
    //             ->value('companyId');

    //         if (!$companyId) {
    //             $companyId = (int) ($feed_order->companyId ?? 0);
    //         }

    //         if (!$companyId) {
    //             DB::rollBack();
    //             return response()->json([
    //                 'message' => 'CompanyId not found from sector or order.'
    //             ], 422);
    //         }

    //         $feed_order->companyId = $companyId;
    //         $feed_order->status    = $newStatus;
    //         $feed_order->appBy     = auth()->id();

    //         /*
    //         |----------------------------------------------------------------------
    //         | APPROVED = only status update
    //         |----------------------------------------------------------------------
    //         */
    //         if ($newStatus === 'approved') {
    //             $feed_order->save();

    //             DB::commit();

    //             return response()->json([
    //                 'message' => 'Order approved successfully. No stock/accounts action executed.',
    //                 'data' => [
    //                     'id'             => $feed_order->id,
    //                     'feedId'         => $feed_order->feedId,
    //                     'oldStatus'      => $oldStatus,
    //                     'status'         => $feed_order->status,
    //                     'companyId'      => $feed_order->companyId,
    //                     'saleCategoryId' => $feed_order->saleCategoryId,
    //                 ]
    //             ], 200);
    //         }

    //         /*
    //         |----------------------------------------------------------------------
    //         | DELIVERED = stock + accounts posting
    //         |----------------------------------------------------------------------
    //         */
    //         if ($newStatus === 'delivered') {

    //             $isWastage = ((int) $feed_order->saleCategoryId === 7);

    //             $trType = $isWastage
    //                 ? 'LbWastageSalesDelivery'
    //                 : 'LbSalesDelivery';

    //             $remarks = $isWastage
    //                 ? 'Stock deduction for LB Wastage order delivery'
    //                 : 'Stock deduction for LB order delivery';

    //             /*
    //             |----------------------------------------------------------------------
    //             | 1) STOCK DEDUCTION + STOCK LEDGER
    //             |----------------------------------------------------------------------
    //             */
    //             foreach ($feed_order->feedDetails as $detail) {
    //                 $qty = (float) ($detail->qty ?? 0);
    //                 if ($qty <= 0) {
    //                     continue;
    //                 }

    //                 $product = $detail->product
    //                     ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
    //                         ->find($detail->productId);

    //                 $categoryId      = $product->categoryId ?? null;
    //                 $subCategoryId   = $product->subCategoryId ?? null;
    //                 $childCategoryId = $product->childCategoryId ?? null;

    //                 // stock deduct
    //                 $this->feedStockService->FeedstoreOrUpdateStockdeDuction(
    //                     $sectorId,
    //                     $detail->productId,
    //                     $qty,
    //                     $feed_order->invoiceDate,
    //                     $categoryId,
    //                     $subCategoryId,
    //                     $childCategoryId
    //                 );

    //                 // stock ledger
    //                 $this->feedLedgerService->createFeedStockAdjLedgerEntry(
    //                     $sectorId,
    //                     $detail->productId,
    //                     $feed_order->feedId,
    //                     $trType,
    //                     $feed_order->invoiceDate,
    //                     -$qty,
    //                     $remarks,
    //                     $categoryId,
    //                     $subCategoryId,
    //                     $childCategoryId
    //                 );
    //             }

    //             /*
    //             |----------------------------------------------------------------------
    //             | 2) DEALER LEDGER HEAD
    //             |----------------------------------------------------------------------
    //             */
    //             $dealerHead = AccountLedgerName::where([
    //                 'partyId'   => $feed_order->dealerId,
    //                 'partyType' => 'D',
    //             ])->first();

    //             if (!$dealerHead) {
    //                 DB::rollBack();
    //                 return response()->json([
    //                     'message' => 'Dealer ledger head not found.'
    //                 ], 422);
    //             }

    //             /*
    //                 |----------------------------------------------------------------------
    //                 | 3) PAYMENT / DUE CALC
    //                 |----------------------------------------------------------------------
    //                 */
    //                 $totalAmount    = (float) $feed_order->totalAmount;
    //                 $currentBalance = (float) $dealerHead->current_balance;

    //                 $invoiceStatus = 'Due';
    //                 $invoiceNote   = 'Unpaid / Due';
    //                 $paidAmount    = 0;
    //                 $dueAmount     = $totalAmount;

    //                 if ($currentBalance < 0) {
    //                     $availableBalance = abs($currentBalance);

    //                     if ($availableBalance >= $totalAmount) {
    //                         $invoiceStatus = 'Paid';
    //                         $invoiceNote   = 'Paid in full';
    //                         $paidAmount    = $totalAmount;
    //                         $dueAmount     = 0;
    //                     } else {
    //                         $invoiceStatus = 'Partial';
    //                         $invoiceNote   = 'Partially paid';
    //                         $paidAmount    = $availableBalance;
    //                         $dueAmount     = $totalAmount - $availableBalance;
    //                     }
    //                 }

    //                 // order update
    //                 $feed_order->paymentStatus = $invoiceStatus;
    //                 $feed_order->dueAmount     = $dueAmount;

    //                 // invoice wise payment row always create
    //                 $this->invoicePayment->setPaymentInvoice(
    //                     paymentReceiveId: 0,
    //                     saleInvoiceId: $feed_order->id,
    //                     dueAmount: $dueAmount,
    //                     paidAmount: $paidAmount,
    //                     paidDate: $feed_order->invoiceDate,
    //                     status: $invoiceStatus,
    //                     note: $invoiceNote,
    //                     invoiceType: $feed_order->saleCategoryId,
    //                     dealerId: $feed_order->dealerId,
    //                     voucherNumber: $feed_order->feedId,
    //                     invoiceDate: $feed_order->invoiceDate
    //                 );
    //             /*
    //             |----------------------------------------------------------------------
    //             | 4) ACCOUNTS POSTING
    //             |----------------------------------------------------------------------
    //             */
    //             $salesCOHId = $this->getSalesRevenueHeadId(
    //                 (int) $feed_order->saleCategoryId,
    //                 (int) $companyId
    //             );

    //             if (!$salesCOHId) {
    //                 DB::rollBack();
    //                 return response()->json([
    //                     'message' => "Sales revenue head id not found for saleCategoryId {$feed_order->saleCategoryId} and companyId {$companyId}."
    //                 ], 422);
    //             }

    //             $voucherNo   = $feed_order->feedId;
    //             $voucherDate = $feed_order->invoiceDate;
    //             $voucherType = $isWastage
    //                 ? 'LbWastageSalesDelivery'
    //                 : 'LbSalesDelivery';

    //             $creditNote = $isWastage
    //                 ? '[LB Wastage] order delivered credit entry'
    //                 : '[LB] order delivered credit entry';

    //             $debitNote = $isWastage
    //                 ? '[LB Wastage] order delivered debit entry'
    //                 : '[LB] order delivered debit entry';

    //             // Live Bird = 2, Wastage = 7
    //             $trCategory = ((int) $feed_order->saleCategoryId === 7) ? 7 : 2;

    //             // Main Sales Credit
    //             $this->accountCredit->setCreditData(
    //                 chartOfHeadId: $salesCOHId,
    //                 companyId: $companyId,
    //                 voucherNo: $voucherNo,
    //                 voucherType: $voucherType,
    //                 voucherDate: $voucherDate,
    //                 note: $creditNote,
    //                 credit: (float) $feed_order->totalAmount,
    //                 trCategory: $trCategory
    //             );

    //             // Dealer Debit
    //             $this->accountDebit->setDebitData(
    //                 chartOfHeadId: $dealerHead->id,
    //                 companyId: $companyId,
    //                 voucherNo: $voucherNo,
    //                 voucherType: $voucherType,
    //                 voucherDate: $voucherDate,
    //                 note: $debitNote,
    //                 debit: (float) $feed_order->totalAmount,
    //                 trCategory: $trCategory
    //             );

    //             /*
    //             |----------------------------------------------------------------------
    //             | 5) CURRENT BALANCE UPDATE
    //             |----------------------------------------------------------------------
    //             */
    //             $dealerHead->update([
    //                 'current_balance' => (float) $dealerHead->current_balance + (float) $feed_order->totalAmount
    //             ]);

    //             $companyHead = AccountLedgerName::find($salesCOHId);

    //             if ($companyHead) {
    //                 $companyHead->update([
    //                     'current_balance' => (float) $companyHead->current_balance + (float) $feed_order->totalAmount
    //                 ]);
    //             }
    //         }

    //         $feed_order->save();

    //         DB::commit();

    //         return response()->json([
    //             'message' => 'Order Status changed successfully',
    //             'data' => [
    //                 'id'             => $feed_order->id,
    //                 'feedId'         => $feed_order->feedId,
    //                 'oldStatus'      => $oldStatus,
    //                 'status'         => $feed_order->status,
    //                 'companyId'      => $feed_order->companyId,
    //                 'saleCategoryId' => $feed_order->saleCategoryId,
    //                 'paymentStatus'  => $feed_order->paymentStatus,
    //                 'dueAmount'      => $feed_order->dueAmount,
    //             ]
    //         ], 200);

    //     } catch (\Throwable $e) {
    //         DB::rollBack();
    //         return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    //     }
    // }
    //   .............................................................

    public function statusUpdate(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            $request->validate([
                'status' => 'required|string|in:approved,pending,delivered,due,declined'
            ]);

            $feed_order = LbOrder::with(['feedDetails.product', 'dealer'])
                ->lockForUpdate()
                ->find($id);

            if (!$feed_order) {
                DB::rollBack();
                return response()->json([
                    'message' => 'Order not found'
                ], 404);
            }

            $oldStatus = strtolower((string) $feed_order->status);
            $newStatus = strtolower((string) $request->status);

            // delivered হয়ে গেলে আর update হবে না
            if ($oldStatus === 'delivered') {
                DB::rollBack();
                return response()->json([
                    'message' => 'Delivered order cannot be changed.'
                ], 403);
            }

            // Live Bird = 2, Cull Bird = 3, Wastage = 7
            if (!in_array((int) $feed_order->saleCategoryId, [2, 3, 7], true)) {
                DB::rollBack();
                return response()->json([
                    'message' => 'This statusUpdate supports only saleCategoryId 2 (LB), 3 (Cull Bird) and 7 (Wastage).'
                ], 422);
            }

            $sectorId = (int) $feed_order->salesPointId;

            // sector wise companyId
            $companyId = (int) DB::table('sectors')
                ->where('id', $sectorId)
                ->value('companyId');

            if (!$companyId) {
                $companyId = (int) ($feed_order->companyId ?? 0);
            }

            if (!$companyId) {
                DB::rollBack();
                return response()->json([
                    'message' => 'CompanyId not found from sector or order.'
                ], 422);
            }

            $feed_order->companyId = $companyId;
            $feed_order->status    = $newStatus;
            $feed_order->appBy     = auth()->id();

            /*
        |----------------------------------------------------------------------
        | APPROVED = only status update
        |----------------------------------------------------------------------
        */
            if ($newStatus === 'approved') {
                $feed_order->save();

                DB::commit();

                return response()->json([
                    'message' => 'Order approved successfully. No stock/accounts action executed.',
                    'data' => [
                        'id'             => $feed_order->id,
                        'feedId'         => $feed_order->feedId,
                        'oldStatus'      => $oldStatus,
                        'status'         => $feed_order->status,
                        'companyId'      => $feed_order->companyId,
                        'saleCategoryId' => $feed_order->saleCategoryId,
                    ]
                ], 200);
            }

            /*
        |----------------------------------------------------------------------
        | DELIVERED = stock + accounts posting
        |----------------------------------------------------------------------
        */
            if ($newStatus === 'delivered') {

                $saleCategoryId = (int) $feed_order->saleCategoryId;

                $isLiveBird = ($saleCategoryId === 2);
                $isCullBird = ($saleCategoryId === 3);
                $isWastage  = ($saleCategoryId === 7);

                $trType = $isWastage
                    ? 'LbWastageSalesDelivery'
                    : ($isCullBird ? 'CullBirdSalesDelivery' : 'LbSalesDelivery');

                $remarks = $isWastage
                    ? 'Stock deduction for LB Wastage order delivery'
                    : ($isCullBird
                        ? 'Stock deduction for Cull Bird order delivery'
                        : 'Stock deduction for LB order delivery');

                /*
            |----------------------------------------------------------------------
            | 1) STOCK DEDUCTION + STOCK LEDGER
            |----------------------------------------------------------------------
            */
                foreach ($feed_order->feedDetails as $detail) {
                    // Existing KG
                    $qty = (float) ($detail->qty ?? 0);

                    // NEW PCS
                    $pcsQty = (float) ($detail->pcsQty ?? 0);

                    // if ($qty <= 0) {
                    //     continue;
                    // }

                    if ($qty <= 0 && $pcsQty <= 0) {
                        continue;
                    }

                    $product = $detail->product
                        ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                        ->find($detail->productId);

                    $categoryId      = $product->categoryId ?? null;
                    $subCategoryId   = $product->subCategoryId ?? null;
                    $childCategoryId = $product->childCategoryId ?? null;

                    // stock deduct
                    $this->feedStockService->FeedstoreOrUpdateStockdeDuction(
                        $sectorId,
                        $detail->productId,
                        // KG
                        $qty,
                        $feed_order->invoiceDate,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId,
                        // NEW PCS - last parameter
                        $pcsQty
                    );

                    // stock ledger
                    $this->feedLedgerService->createFeedStockAdjLedgerEntry(
                        $sectorId,
                        $detail->productId,
                        $feed_order->feedId,
                        $trType,
                        $feed_order->invoiceDate,
                        // KG deduction
                        -$qty,
                        $remarks,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId,
                        // NEW PCS deduction
                        -$pcsQty
                    );
                }

                /*
            |----------------------------------------------------------------------
            | 2) DEALER LEDGER HEAD
            |----------------------------------------------------------------------
            */
                $dealerHead = AccountLedgerName::where([
                    'partyId'   => $feed_order->dealerId,
                    'partyType' => 'D',
                ])->first();

                if (!$dealerHead) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'Dealer ledger head not found.'
                    ], 422);
                }

                /*
                |----------------------------------------------------------------------
                | 3) PAYMENT / DUE CALC
                |----------------------------------------------------------------------
                */
                $totalAmount    = (float) $feed_order->totalAmount;
                $currentBalance = (float) $dealerHead->current_balance;

                $invoiceStatus = 'Due';
                $invoiceNote   = 'Unpaid / Due';
                $paidAmount    = 0;
                $dueAmount     = $totalAmount;

                if ($currentBalance < 0) {
                    $availableBalance = abs($currentBalance);

                    if ($availableBalance >= $totalAmount) {
                        $invoiceStatus = 'Paid';
                        $invoiceNote   = 'Paid in full';
                        $paidAmount    = $totalAmount;
                        $dueAmount     = 0;
                    } else {
                        $invoiceStatus = 'Partial';
                        $invoiceNote   = 'Partially paid';
                        $paidAmount    = $availableBalance;
                        $dueAmount     = $totalAmount - $availableBalance;
                    }
                }

                // order update
                $feed_order->paymentStatus = $invoiceStatus;
                $feed_order->dueAmount     = $dueAmount;

                // invoice wise payment row always create
                $this->invoicePayment->setPaymentInvoice(
                    paymentReceiveId: 0,
                    saleInvoiceId: $feed_order->id,
                    dueAmount: $dueAmount,
                    paidAmount: $paidAmount,
                    paidDate: $feed_order->invoiceDate,
                    status: $invoiceStatus,
                    note: $invoiceNote,
                    invoiceType: $feed_order->saleCategoryId,
                    dealerId: $feed_order->dealerId,
                    voucherNumber: $feed_order->feedId,
                    invoiceDate: $feed_order->invoiceDate
                );
                /*
            |----------------------------------------------------------------------
            | 4) ACCOUNTS POSTING
            |----------------------------------------------------------------------
            */
                $salesCOHId = $this->getSalesRevenueHeadId(
                    $saleCategoryId,
                    (int) $companyId
                );

                if (!$salesCOHId) {
                    DB::rollBack();
                    return response()->json([
                        'message' => "Sales revenue head id not found for saleCategoryId {$feed_order->saleCategoryId} and companyId {$companyId}."
                    ], 422);
                }

                $voucherNo   = $feed_order->feedId;
                $voucherDate = $feed_order->invoiceDate;
                $voucherType = $isWastage
                    ? 'LbWastageSalesDelivery'
                    : ($isCullBird ? 'CullBirdSalesDelivery' : 'LbSalesDelivery');

                $creditNote = $isWastage
                    ? '[LB Wastage] order delivered credit entry'
                    : ($isCullBird
                        ? '[Cull Bird] order delivered credit entry'
                        : '[LB] order delivered credit entry');

                $debitNote = $isWastage
                    ? '[LB Wastage] order delivered debit entry'
                    : ($isCullBird
                        ? '[Cull Bird] order delivered debit entry'
                        : '[LB] order delivered debit entry');

                // Live Bird = 2, Wastage = 7
                // $trCategory = ((int) $feed_order->saleCategoryId === 7) ? 7 : 2;

                // Live Bird = 2, Cull Bird = 3, Wastage = 7
                $trCategory = $saleCategoryId;

                // Main Sales Credit
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $salesCOHId,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: $creditNote,
                    credit: (float) $feed_order->totalAmount,
                    trCategory: $trCategory
                );

                // Dealer Debit
                $this->accountDebit->setDebitData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: $debitNote,
                    debit: (float) $feed_order->totalAmount,
                    trCategory: $trCategory
                );

                /*
            |----------------------------------------------------------------------
            | 5) CURRENT BALANCE UPDATE
            |----------------------------------------------------------------------
            */
                $dealerHead->update([
                    'current_balance' => (float) $dealerHead->current_balance + (float) $feed_order->totalAmount
                ]);

                $companyHead = AccountLedgerName::find($salesCOHId);

                if ($companyHead) {
                    $companyHead->update([
                        'current_balance' => (float) $companyHead->current_balance + (float) $feed_order->totalAmount
                    ]);
                }
            }

            $feed_order->save();

            DB::commit();

            return response()->json([
                'message' => 'Order Status changed successfully',
                'data' => [
                    'id'             => $feed_order->id,
                    'feedId'         => $feed_order->feedId,
                    'oldStatus'      => $oldStatus,
                    'status'         => $feed_order->status,
                    'companyId'      => $feed_order->companyId,
                    'saleCategoryId' => $feed_order->saleCategoryId,
                    'paymentStatus'  => $feed_order->paymentStatus,
                    'dueAmount'      => $feed_order->dueAmount,
                ]
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }




public function statusUpdateOthers(Request $request, $id)
{
    $validated = $request->validate([
        'status' => [
            'required',
            'string',
            'in:approved,declined',
        ],
    ]);

    try {
        return DB::transaction(function () use ($id, $validated) {

            // 1. Find Order
            $order = LbOrder::query()
                ->lockForUpdate()
                ->find($id);

            if (!$order) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Order not found.',
                ], 404);
            }

            // 2. Others Category Only
            if ((int) $order->saleCategoryId !== 8) {
                return response()->json([
                    'status' => 'error',
                    'message' =>
                        'This API supports only Others category (8).',
                ], 422);
            }

            $oldStatus = strtolower(
                (string) $order->status
            );

            $newStatus = $validated['status'];

            // 3. Only Pending can transition
            if ($oldStatus !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' =>
                        'Only pending Others orders can be updated.',
                ], 422);
            }

            // =====================================
            // 4. DECLINED
            // Only status update
            // No accounts, no stock
            // =====================================
            if ($newStatus === 'declined') {

                $order->status = 'declined';
                $order->save();

                return response()->json([
                    'status' => 'success',
                    'message' =>
                        'Others order declined successfully.',
                    'data' => [
                        'id' => $order->id,
                        'feedId' => $order->feedId,
                        'saleCategoryId' =>
                            $order->saleCategoryId,
                        'companyId' => $order->companyId,
                        'oldStatus' => $oldStatus,
                        'status' => $order->status,
                        'appBy' => $order->appBy,
                    ],
                ], 200);
            }

            // =====================================
            // 5. APPROVED
            // Existing accounting logic
            // =====================================

            $companyId = (int) $order->companyId;

            if ($companyId <= 0) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Order company is missing.',
                ], 422);
            }

            // Dealer Ledger
            $dealerHead = AccountLedgerName::where([
                'partyId' => $order->dealerId,
                'partyType' => 'D',
            ])
                ->lockForUpdate()
                ->first();

            if (!$dealerHead) {
                return response()->json([
                    'status' => 'error',
                    'message' =>
                        'Dealer ledger head not found.',
                ], 422);
            }

            // Company Revenue Head
            $salesCOHId = $this->getSalesRevenueHeadId(
                8,
                $companyId
            );

            if (!$salesCOHId) {
                return response()->json([
                    'status' => 'error',
                    'message' =>
                        "Sales revenue head not configured for companyId {$companyId}.",
                ], 422);
            }

            $companyHead = AccountLedgerName::query()
                ->where('id', $salesCOHId)
                ->lockForUpdate()
                ->first();

            if (!$companyHead) {
                return response()->json([
                    'status' => 'error',
                    'message' =>
                        'Company sales revenue ledger head not found.',
                ], 422);
            }

            // =====================================
            // 6. Payment Calculation
            // =====================================
            $totalAmount = (float) $order->totalAmount;

            $currentBalance =
                (float) $dealerHead->current_balance;

            $invoiceStatus = 'Due';
            $invoiceNote = 'Unpaid / Due';

            $paidAmount = 0;
            $dueAmount = $totalAmount;

            if ($currentBalance < 0) {

                $availableBalance = abs($currentBalance);

                if ($availableBalance >= $totalAmount) {

                    $invoiceStatus = 'Paid';
                    $invoiceNote = 'Paid in full';

                    $paidAmount = $totalAmount;
                    $dueAmount = 0;

                } else {

                    $invoiceStatus = 'Partial';
                    $invoiceNote = 'Partially paid';

                    $paidAmount = $availableBalance;

                    $dueAmount =
                        $totalAmount - $availableBalance;
                }
            }

            // =====================================
            // 7. Voucher
            // =====================================
            $voucherNo = $order->feedId;
            $voucherDate = $order->invoiceDate;

            $voucherType = 'OthersSalesApproval';
            $trCategory = 8;

            $creditNote =
                '[Others] order approved credit entry';

            $debitNote =
                '[Others] order approved debit entry';

            // =====================================
            // 8. Invoice-wise Payment
            // =====================================
            $this->invoicePayment->setPaymentInvoice(
                paymentReceiveId: 0,
                saleInvoiceId: $order->id,
                dueAmount: $dueAmount,
                paidAmount: $paidAmount,
                paidDate: $order->invoiceDate,
                status: $invoiceStatus,
                note: $invoiceNote,
                invoiceType: $order->saleCategoryId,
                dealerId: $order->dealerId,
                voucherNumber: $voucherNo,
                invoiceDate: $order->invoiceDate
            );

            // =====================================
            // 9. Company Revenue Credit
            // =====================================
            $this->accountCredit->setCreditData(
                chartOfHeadId: $salesCOHId,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: $voucherType,
                voucherDate: $voucherDate,
                note: $creditNote,
                credit: $totalAmount,
                trCategory: $trCategory
            );

            // =====================================
            // 10. Dealer Ledger Debit
            // =====================================
            $this->accountDebit->setDebitData(
                chartOfHeadId: $dealerHead->id,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: $voucherType,
                voucherDate: $voucherDate,
                note: $debitNote,
                debit: $totalAmount,
                trCategory: $trCategory
            );

            // =====================================
            // 11. Balance Updates
            // =====================================
            $dealerHead->update([
                'current_balance' =>
                    $currentBalance + $totalAmount,
            ]);

            $companyHead->update([
                'current_balance' =>
                    (float) $companyHead->current_balance
                    + $totalAmount,
            ]);

            // =====================================
            // 12. Final Approval
            // =====================================
            $order->status = 'approved';
            $order->appBy = auth()->id();

            $order->paymentStatus = $invoiceStatus;
            $order->dueAmount = $dueAmount;

            $order->save();

            // No stock deduction
            // No stock ledger
            // No delivered status

            return response()->json([
                'status' => 'success',
                'message' =>
                    'Others order approved and accounts posted successfully.',
                'data' => [
                    'id' => $order->id,
                    'feedId' => $order->feedId,
                    'saleCategoryId' => $order->saleCategoryId,
                    'companyId' => $order->companyId,
                    'oldStatus' => $oldStatus,
                    'status' => $order->status,
                    'appBy' => $order->appBy,

                    'totalAmount' => $totalAmount,
                    'paidAmount' => $paidAmount,
                    'dueAmount' => $dueAmount,
                    'paymentStatus' => $invoiceStatus,

                    'dealerHeadId' => $dealerHead->id,
                    'salesCOHId' => $salesCOHId,
                ],
            ], 200);
        });

    } catch (\Throwable $e) {
        report($e);

        return response()->json([
            'status' => 'error',
            'message' =>
                'Failed to update Others order status.',
        ], 500);
    }
}




    // private function getSalesRevenueHeadId000(int $saleCategoryId, int $companyId): ?int
    // {
    //     $map = [
    //         // Normal LB Sales
    //         2 => [
    //             3 => 1434,
    //             7 => 1435,
    //         ],

    //         // LB Wastage Sales
    //         7 => [
    //             2 => 1296, // Demo Feed Wastage Sale
    //             3 => 1295, // Sales & Accounts Wastage Sales
    //             7 => 1294, // Fair Farms Wastage Sales
    //             8 => 1293, // Fertilizer Wastage Sales
    //         ],
    //     ];

    //     return $map[$saleCategoryId][$companyId] ?? null;
    // }



    private function getSalesRevenueHeadId(int $saleCategoryId, int $companyId): ?int
    {
        $map = [
            // Live Bird Sales
            2 => [
                3 => 1434,
                7 => 1435,
            ],

            // Cull Bird Sales
            3 => [
                3 => 1490, // Demo Trading Ltd. - Cull Bird Sales Sales & Accounts
                7 => 1491, // Fair Farms - Cull Bird Sales FF
            ],

            // LB Wastage Sales
            7 => [
                2 => 1296, // Demo Feed Wastage Sale
                3 => 1295, // Sales & Accounts Wastage Sales
                7 => 1294, // Fair Farms Wastage Sales
                8 => 1293, // Fertilizer Wastage Sales
            ],

            // Others / Service Sales
            8 => [
                3 => 2156, // Others Income (Sales & Accounts)
            ],
        ];

        return $map[$saleCategoryId][$companyId] ?? null;
    }


    private function postCompany2AccountsOLD($feed_order, $dealerHead, $voucherNo, $voucherType, $voucherDate)
    {
        $companyId     = 2;
        $chartOfHeadId = 96;   // Feed Sales Revenue COH

        $companyHead   = AccountLedgerName::find($chartOfHeadId);
        $transportHead = AccountLedgerName::find(32); // existing transport head

        // Main Sales Credit/Debit
        $this->accountCredit->setCreditData(
            chartOfHeadId: $chartOfHeadId,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: 'Feed order approved credit entry',
            credit: $feed_order->totalAmount
        );

        $this->accountDebit->setDebitData(
            chartOfHeadId: $dealerHead->id,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: 'Feed order approved debit entry',
            debit: $feed_order->totalAmount
        );

        // Transport Revenue
        $transportCost = (float) $feed_order->transportCost;
        if ($transportCost > 0) {
            $transportCOHId = 115;
            $this->accountCredit->setCreditData(
                chartOfHeadId: $transportCOHId,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: 'FeedTransportationRevenue',
                voucherDate: $voucherDate,
                note: "\"{$feed_order->id}-{$feed_order->feedId}\" Feed order approved credit entry",
                credit: -$transportCost
            );
        }

        // Depot Revenue
        $depotCost = (float) $feed_order->depotCost;
        if ($depotCost > 0) {
            $depotHead = AccountLedgerName::where([
                'partyId'   => $feed_order->salesPointId,
                'partyType' => 'S',
            ])->first();

            if ($depotHead) {
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $depotHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: 'DepotRevenue',
                    voucherDate: $voucherDate,
                    note: "\"{$feed_order->id}-{$feed_order->feedId}\" Feed order approved credit entry",
                    credit: -$depotCost
                );

                $depotHead->update([
                    'current_balance' => $depotHead->current_balance + $depotCost
                ]);
            }
        }

        // Running balances
        $dealerHead->update([
            'current_balance' => $dealerHead->current_balance + $feed_order->totalAmount
        ]);
        if ($companyHead) {
            $companyHead->update([
                'current_balance' => $companyHead->current_balance + $feed_order->totalAmount
            ]);
        }
        if ($transportHead) {
            $transportHead->update([
                'current_balance' => $transportHead->current_balance + $transportCost
            ]);
        }
    }

    private function postCompany8AccountsOLD($feed_order, $dealerHead, $voucherNo, $voucherType, $voucherDate)
    {
        $companyId        = 8;

        $salesCOHId       = 961; // Fertilizer Sales Revenue
        $transportCOHId   = 962; // Fertilizer Transport Revenue
        $depotRevenueCOH  = 958; // Fertilizer Depot Revenue
        $transportLedgerId = 32; // Fertilizer Transport Ledger (if any)

        $companyHead   = AccountLedgerName::find($salesCOHId);
        $transportHead = AccountLedgerName::find($transportLedgerId);

        // Main Sales Credit/Debit
        $this->accountCredit->setCreditData(
            chartOfHeadId: $salesCOHId,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: '[Fertilizer] order approved credit entry',
            credit: $feed_order->totalAmount
        );

        $this->accountDebit->setDebitData(
            chartOfHeadId: $dealerHead->id,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: '[Fertilizer] order approved debit entry',
            debit: $feed_order->totalAmount
        );

        // Transport Revenue
        $transportCost = (float) $feed_order->transportCost;
        if ($transportCost > 0) {
            $this->accountCredit->setCreditData(
                chartOfHeadId: $transportCOHId,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: 'FertilizerTransportationRevenue',
                voucherDate: $voucherDate,
                note: "[Fertilizer] \"{$feed_order->id}-{$feed_order->feedId}\" transport revenue",
                credit: -$transportCost
            );
        }

        // Depot Revenue
        $depotCost = (float) $feed_order->depotCost;
        if ($depotCost > 0) {
            $depotHead = AccountLedgerName::where([
                'partyId'   => $feed_order->salesPointId,
                'partyType' => 'S',
            ])->first();

            if ($depotHead) {
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $depotRevenueCOH,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: 'FertilizerDepotRevenue',
                    voucherDate: $voucherDate,
                    note: "[Fertilizer] \"{$feed_order->id}-{$feed_order->feedId}\" Depot revenue",
                    credit: -$depotCost
                );

                $depotHead->update([
                    'current_balance' => $depotHead->current_balance + $depotCost
                ]);
            }
        }

        // Balances
        $dealerHead->update([
            'current_balance' => $dealerHead->current_balance + $feed_order->totalAmount
        ]);
        if ($companyHead) {
            $companyHead->update([
                'current_balance' => $companyHead->current_balance + $feed_order->totalAmount
            ]);
        }
        if ($transportHead) {
            $transportHead->update([
                'current_balance' => $transportHead->current_balance + $transportCost
            ]);
        }
    }



    public function destroy($id)
    {
        $feed_order = LbOrder::find($id);
        if (!$feed_order) {
            return response()->json(['message' => 'LB Order not found'], 404);
        }
        $feed_order->delete();
        return response()->json([
            'message' => 'LB Order deleted successfully',
        ], 200);
    }


    public function getLbOrderList(Request $request)
    {
        $categoryId = (int) ($request->categoryId ?? $request->saleCategoryId ?? 0);

        $query = LbOrder::with(['dealer.zone'])
            ->where('status', 'delivered');

        /*
    |--------------------------------------------------------------------------
    | Category Filter
    |--------------------------------------------------------------------------
    | categoryId = 2 => Live Bird
    | categoryId = 3 => Cull Bird
    | empty/all     => Live + Cull both
    |--------------------------------------------------------------------------
    */
        if ($categoryId === 2) {
            $query->where('saleCategoryId', 2);
        } elseif ($categoryId === 3) {
            $query->where('saleCategoryId', 3);
        } else {
            $query->whereIn('saleCategoryId', [2, 3]);
        }

        $orderList = $query
            ->select(
                'id',
                'feedId',
                'dealerId',
                'invoiceDate',
                'saleCategoryId'
            )
            ->orderBy('id', 'desc')
            ->get();

        $orderList = $orderList->map(function ($order) {
            return [
                'id'             => $order->id,
                'feedId'         => $order->feedId,
                'saleCategoryId' => $order->saleCategoryId,

                'dealer' => [
                    'id'            => $order->dealer->id ?? null,
                    'tradeName'     => $order->dealer->tradeName ?? null,
                    'dealerCode'    => $order->dealer->dealerCode ?? null,
                    'contactPerson' => $order->dealer->contactPerson ?? null,
                    'phone'         => $order->dealer->phone ?? null,
                    'zoneName'      => $order->dealer->zone->zoneName ?? null,
                ],

                'invoiceDate' => $order->invoiceDate,
            ];
        });

        return response()->json([
            'data' => $orderList
        ], 200);
    }

    public function getWsOrderList()
    {

        $orderList = LbOrder::with(['dealer'])
            ->where('status', 'approved')
            ->where('saleCategoryId', 7)
            ->select('id', 'feedId', 'dealerId', 'invoiceDate')
            ->get();


        $orderList = $orderList->map(function ($order) {
            return [
                'id' => $order->id,
                'feedId' => $order->feedId,
                'saleCategoryId' => $order->saleCategoryId,
                'dealer' => [
                    'id' => $order->dealer->id ?? null,
                    'tradeName' => $order->dealer->tradeName ?? null,
                    'dealerCode' => $order->dealer->dealerCode ?? null,
                    'contactPerson' => $order->dealer->contactPerson ?? null,
                    'phone' => $order->dealer->phone ?? null,
                    'zoneName' => $order->dealer->zone->zoneName ?? null,
                ],
                'invoiceDate' => $order->invoiceDate,

            ];
        });

        return response()->json([
            'data' => $orderList
        ], 200);
    }



    //  dealerId wise
    public function getLbOrdersData(Request $request)
    {

        $dealerId = $request->input('dealerId');


        $feedOrders = LbOrder::with(['feedDetails', 'dealer'])
            ->select('id', 'feedId', 'dealerId', 'subTotal', 'totalAmount', 'dueAmount', 'invoiceDate', 'dueDate', 'status')
            ->whereIn('status', ['approved', 'delivered'])
            ->whereIn('paymentStatus', ['Partial', 'DUE'])
            ->when($dealerId, function ($query) use ($dealerId) {
                return $query->where('dealerId', $dealerId);
            })
            ->orderBy('id')
            ->get()
            ->map(function ($order) {

                $productNames = $order->feedDetails->pluck('productId')->toArray();
                $concatenatedProductNames = Product::whereIn('id', $productNames)
                    ->pluck('productName')
                    ->join(', ');


                $dealerInfo = ($order->dealer->dealerCode ?? '') . ' ' . ($order->dealer->tradeName ?? '');

                return [
                    'id' => $order->id,
                    'feedId' => $order->feedId,
                    'subTotal' => $order->subTotal,
                    'totalAmount' => $order->totalAmount,
                    'dueAmount' => $order->dueAmount,
                    'dealer' => trim($dealerInfo),
                    'invoiceDate' => $order->invoiceDate,
                    'dueDate' => $order->dueDate,
                    'productNames' => $concatenatedProductNames,
                ];
            });

        return response()->json([
            'message' => 'Feed orders fetched successfully',
            'data' => $feedOrders,
        ]);
    }


    public function getLbProductDailyPrice(Request $request)
    {
        $productId = $request->input('productId');

        if (!$productId) {
            return response()->json(['error' => 'Product ID is required'], 400);
        }

        $dailyPrice = DailyPrice::where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('updated_at', 'desc')
            ->first();

        if (!$dailyPrice) {
            return response()->json(['error' => 'Price not found for the selected product'], 404);
        }

        return response()->json([
            'tradePrice' => $dailyPrice->currentPrice
        ], 200);
    }


    //     public function getLReOrderList000()
    // {
    //     $today = Carbon::today();
    //     $oneMonthAgo = Carbon::today()->subDays(60);

    //     $orderList = LbOrder::with(['dealer', 'salesReturns' => function ($q) {
    //             $q->where('status', 'delivered');
    //         }])
    //         ->where('status', 'delivered')
    //         ->where('feedId', 'LIKE', 'LFO%')  // ⭐ prefix
    //         ->whereBetween('invoiceDate', [$oneMonthAgo, $today])
    //         ->select('id', 'feedId', 'dealerId', 'invoiceDate')
    //         ->get();

    //     $orderList = $orderList->map(function ($order) {
    //         return [
    //             'id' => $order->id,
    //             'feedId' => $order->feedId,
    //             'dealer' => [
    //                 'id' => $order->dealer->id ?? null,
    //                 'tradeName' => $order->dealer->tradeName ?? null,
    //                 'dealerCode' => $order->dealer->dealerCode ?? null,
    //                 'contactPerson' => $order->dealer->contactPerson ?? null,
    //                 'phone' => $order->dealer->phone ?? null,
    //                 'zoneName' => $order->dealer->zone->zoneName ?? null,
    //             ],
    //             'invoiceDate' => $order->invoiceDate,
    //             'hasApprovedReturn' => $order->salesReturns->count() > 0, // ✅ Flag add
    //         ];
    //     });

    //     return response()->json([
    //         'data' => $orderList
    //     ], 200);
    // }


    public function getLReOrderList(Request $request)
    {
        $today = Carbon::today();
        $oneMonthAgo = Carbon::today()->subDays(60);

        $categoryId = (int) ($request->categoryId ?? $request->saleCategoryId ?? 0);

        $orderQuery = LbOrder::with([
            'dealer.zone',
            'salesReturns' => function ($q) {
                $q->where('status', 'delivered');
            }
        ])
            ->where('status', 'delivered')
            ->whereBetween('invoiceDate', [$oneMonthAgo, $today]);

        /*
    |--------------------------------------------------------------------------
    | Category wise order filter
    |--------------------------------------------------------------------------
    | Live Bird = 2 => LFO
    | Cull Bird = 3 => CLO
    | All/empty => LFO + CLO
    |--------------------------------------------------------------------------
    */

        if ($categoryId === 2) {
            $orderQuery
                ->whereRaw('COALESCE("saleCategoryId", 2) = ?', [2])
                ->where('feedId', 'LIKE', 'LFO%');
        } elseif ($categoryId === 3) {
            $orderQuery
                ->whereRaw('COALESCE("saleCategoryId", 2) = ?', [3])
                ->where('feedId', 'LIKE', 'CLO%');
        } else {
            $orderQuery->where(function ($q) {
                $q->where('feedId', 'LIKE', 'LFO%')
                    ->orWhere('feedId', 'LIKE', 'CLO%');
            });
        }

        $orderList = $orderQuery
            ->select(
                'id',
                'feedId',
                'dealerId',
                'invoiceDate',
                DB::raw('COALESCE("saleCategoryId", 2) as "saleCategoryId"')
            )
            ->orderBy('id', 'desc')
            ->get();

        $orderList = $orderList->map(function ($order) {
            return [
                'id'             => $order->id,
                'feedId'         => $order->feedId,
                'saleCategoryId' => (int) ($order->saleCategoryId ?? 2),
                'dealer' => [
                    'id'            => $order->dealer->id ?? null,
                    'tradeName'     => $order->dealer->tradeName ?? null,
                    'dealerCode'    => $order->dealer->dealerCode ?? null,
                    'contactPerson' => $order->dealer->contactPerson ?? null,
                    'phone'         => $order->dealer->phone ?? null,
                    'zoneName'      => $order->dealer->zone->zoneName ?? null,
                ],
                'invoiceDate'       => $order->invoiceDate,
                'hasApprovedReturn' => $order->salesReturns->count() > 0,
            ];
        });

        return response()->json([
            'data' => $orderList
        ], 200);
    }

    public function getWsReOrderList()
    {
        $today = Carbon::today();
        $oneMonthAgo = Carbon::today()->subDays(60);

        $orderList = LbOrder::with(['dealer', 'salesReturns' => function ($q) {
            $q->where('status', 'approved');
        }])
            ->where('status', 'approved')
            ->where('feedId', 'LIKE', 'WSO%')  // ⭐ prefix
            ->whereBetween('invoiceDate', [$oneMonthAgo, $today])
            ->select('id', 'feedId', 'dealerId', 'invoiceDate')
            ->get();

        $orderList = $orderList->map(function ($order) {
            return [
                'id' => $order->id,
                'feedId' => $order->feedId,
                'dealer' => [
                    'id' => $order->dealer->id ?? null,
                    'tradeName' => $order->dealer->tradeName ?? null,
                    'dealerCode' => $order->dealer->dealerCode ?? null,
                    'contactPerson' => $order->dealer->contactPerson ?? null,
                    'phone' => $order->dealer->phone ?? null,
                    'zoneName' => $order->dealer->zone->zoneName ?? null,
                ],
                'invoiceDate' => $order->invoiceDate,
                'hasApprovedReturn' => $order->salesReturns->count() > 0, // ✅ Flag add
            ];
        });

        return response()->json([
            'data' => $orderList
        ], 200);
    }



    private function postCompany2Accounts($feed_order, $dealerHead, $voucherNo, $voucherType, $voucherDate, int $companyId)
    {
        // ✅ hardcode বাদ: $companyId = 2;

        $chartOfHeadId = 96;   // Feed Sales Revenue COH (আপনার system অনুযায়ী)

        $companyHead   = AccountLedgerName::find($chartOfHeadId);
        $transportHead = AccountLedgerName::find(32);

        $this->accountCredit->setCreditData(
            chartOfHeadId: $chartOfHeadId,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: 'Order approved credit entry',
            credit: $feed_order->totalAmount
        );

        $this->accountDebit->setDebitData(
            chartOfHeadId: $dealerHead->id,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: 'Order approved debit entry',
            debit: $feed_order->totalAmount
        );

        // Transport Revenue
        $transportCost = (float) $feed_order->transportCost;
        if ($transportCost > 0) {
            $transportCOHId = 115;
            $this->accountCredit->setCreditData(
                chartOfHeadId: $transportCOHId,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: 'TransportationRevenue',
                voucherDate: $voucherDate,
                note: "\"{$feed_order->id}-{$feed_order->feedId}\" transport revenue",
                credit: -$transportCost
            );
        }

        // Depot Revenue
        $depotCost = (float) $feed_order->depotCost;
        if ($depotCost > 0) {
            $depotHead = AccountLedgerName::where([
                'partyId'   => $feed_order->salesPointId,
                'partyType' => 'S',
            ])->first();

            if ($depotHead) {
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $depotHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: 'DepotRevenue',
                    voucherDate: $voucherDate,
                    note: "\"{$feed_order->id}-{$feed_order->feedId}\" depot revenue",
                    credit: -$depotCost
                );

                $depotHead->update([
                    'current_balance' => $depotHead->current_balance + $depotCost
                ]);
            }
        }

        // Running balances
        $dealerHead->update([
            'current_balance' => $dealerHead->current_balance + $feed_order->totalAmount
        ]);

        if ($companyHead) {
            $companyHead->update([
                'current_balance' => $companyHead->current_balance + $feed_order->totalAmount
            ]);
        }

        if ($transportHead) {
            $transportHead->update([
                'current_balance' => $transportHead->current_balance + $transportCost
            ]);
        }
    }
    private function postCompany8Accounts($feed_order, $dealerHead, $voucherNo, $voucherType, $voucherDate, int $companyId)
    {
        // ✅ hardcode বাদ: $companyId = 8;

        $salesCOHId        = 961;
        $transportCOHId    = 962;
        $depotRevenueCOH   = 958;
        $transportLedgerId = 32;

        $companyHead   = AccountLedgerName::find($salesCOHId);
        $transportHead = AccountLedgerName::find($transportLedgerId);

        $this->accountCredit->setCreditData(
            chartOfHeadId: $salesCOHId,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: '[Company8] order approved credit entry',
            credit: $feed_order->totalAmount
        );

        $this->accountDebit->setDebitData(
            chartOfHeadId: $dealerHead->id,
            companyId: $companyId,
            voucherNo: $voucherNo,
            voucherType: $voucherType,
            voucherDate: $voucherDate,
            note: '[Company8] order approved debit entry',
            debit: $feed_order->totalAmount
        );

        $transportCost = (float) $feed_order->transportCost;
        if ($transportCost > 0) {
            $this->accountCredit->setCreditData(
                chartOfHeadId: $transportCOHId,
                companyId: $companyId,
                voucherNo: $voucherNo,
                voucherType: 'TransportationRevenue',
                voucherDate: $voucherDate,
                note: "[Company8] \"{$feed_order->id}-{$feed_order->feedId}\" transport revenue",
                credit: -$transportCost
            );
        }

        $depotCost = (float) $feed_order->depotCost;
        if ($depotCost > 0) {
            $depotHead = AccountLedgerName::where([
                'partyId'   => $feed_order->salesPointId,
                'partyType' => 'S',
            ])->first();

            if ($depotHead) {
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $depotRevenueCOH,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: 'DepotRevenue',
                    voucherDate: $voucherDate,
                    note: "[Company8] \"{$feed_order->id}-{$feed_order->feedId}\" depot revenue",
                    credit: -$depotCost
                );

                $depotHead->update([
                    'current_balance' => $depotHead->current_balance + $depotCost
                ]);
            }
        }

        $dealerHead->update([
            'current_balance' => $dealerHead->current_balance + $feed_order->totalAmount
        ]);

        if ($companyHead) {
            $companyHead->update([
                'current_balance' => $companyHead->current_balance + $feed_order->totalAmount
            ]);
        }

        if ($transportHead) {
            $transportHead->update([
                'current_balance' => $transportHead->current_balance + $transportCost
            ]);
        }
    }
}
