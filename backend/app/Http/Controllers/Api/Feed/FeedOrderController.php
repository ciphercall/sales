<?php

namespace App\Http\Controllers\Api\Feed;

use App\Http\Controllers\Controller;
use App\Http\Requests\Feed\FeedOrderRequest;
use App\Http\Resources\Feed\FeedOrderResource;
use App\Models\AccountLedgerName;
use App\Models\DailyPrice;
use App\Models\FeedOrder;
use App\Models\FeedOrderDetails;
use App\Models\Product;
use Illuminate\Http\Request;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use App\Services\FeedProductionLedgerService;
use App\Services\FeedStockService;
use App\Services\AddSmsService;
use App\Services\CacheService;
use Illuminate\Support\Facades\DB;
use App\Services\InvoiceWisePaymentService;
use App\Services\LabourDetailsAddService;
use Carbon\Carbon;
use App\Traits\SectorFilter;
use App\Models\Commission;
use App\Services\Feed\FeedSaleCommissionService;

class FeedOrderController extends Controller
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
    protected $feedSaleCommissionService;
    public function __construct(
        AccountsDebitService $accountDebit,
        AccountsCreditService $accountCredit,
        FeedProductionLedgerService $feedLedgerService,
        FeedStockService $feedStockService,
        CacheService $cacheService,
        InvoiceWisePaymentService $invoicePayment,
        LabourDetailsAddService $labourDetailsAddService,
        AddSmsService $sendOrderConfirmationSms, // Inject it correctly
        FeedSaleCommissionService $feedSaleCommissionService
    ) {
        $this->accountDebit = $accountDebit;
        $this->accountCredit = $accountCredit;
        $this->feedLedgerService = $feedLedgerService;
        $this->feedStockService = $feedStockService;
        $this->cacheService = $cacheService;
        $this->invoicePayment = $invoicePayment;
        $this->labourDetailsAddService = $labourDetailsAddService;
        $this->sendOrderConfirmationSms = $sendOrderConfirmationSms; // ✅ FIXED
        $this->feedSaleCommissionService = $feedSaleCommissionService; // ✅ FIXED
    }
    public function index1(Request $request)
    {

        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $feedId = $request->feedId ?? null;
        $dealerId = $request->dealerId ?? null;
        $bookingId = $request->bookingId ?? null;
        $salesPointId = $request->salesPointId ?? null;
        $salesPerson = $request->salesPerson ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;

        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);

        $status = $request->status ?? null;

        $query = FeedOrder::query();

        // Filter by feedId
        if ($feedId) {
            $query->where('feedId', 'LIKE', '%' . $feedId . '%');
        }
        // Filter by dealerId
        if ($dealerId) {
            $query->orWhere('dealerId', $dealerId);
        }

        // Filter by bookingId
        if ($bookingId) {
            $query->orWhere('bookingId', $bookingId);
        }
        // Filter by salesPointId
        if ($salesPointId) {
            $query->orWhere('salesPointId', $salesPointId);
        }
        // Filter by salesPerson
        if ($salesPerson) {
            $query->orWhere('salesPerson', operator: $salesPerson);
        }

        // Filter by productId within feedOrderDetails
        if ($productId) {
            $query->whereHas('feedDetails', function ($q) use ($productId) {
                $q->where('productId', $productId);
            });
        }
        // Filter by childCategoryId within feedOrderDetails' products
        if ($childCategoryId) {
            $query->whereHas('feedDetails.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }
        //Filter Date
        if ($startDate && $endDate) {
            $query->whereBetween('invoiceDate', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch feed order with eager loading of related data
        //$feed_orders = $query->latest()->get();
        $feed_orders = $query->with(['dealer', 'sector', 'feedDetails.product.childCategory'])->latest()->get();


        // Check if any feed orders found
        if ($feed_orders->isEmpty()) {
            return response()->json(['message' => 'No Feed Order found', 'data' => []], 200);
        }

        // Use the FeedOrderResource to transform the data
        $transformedFeedOrders = FeedOrderResource::collection($feed_orders);

        // Return FeedOrder transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedFeedOrders
        ], 200);
    }

    public function index00000(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $feedId         = $request->feedId;
        $dealerId       = $request->dealerId;
        $bookingId      = $request->bookingId;
        $salesPointId   = $request->salesPointId;
        $salesPerson    = $request->salesPerson;
        $productId      = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $startDate      = $request->input('startDate', $oneYearAgo);
        $endDate        = $request->input('endDate', $today);
        $status         = $request->status;
        $limit          = $request->input('limit', 100);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $query = FeedOrder::query()
            ->select('feed_orders.*')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            ->with(['dealer', 'sector', 'feedDetails.product.childCategory']);

        // Sector filter
        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (!empty($sectorIds)) {
                $query->whereIn('salesPointId', $sectorIds);
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // Additional filters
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

        $feed_orders = $query->latest()->paginate($limit);

        return response()->json([
            'message' => 'Success!',
            'data' => FeedOrderResource::collection($feed_orders),
            'meta' => [
                'current_page' => $feed_orders->currentPage(),
                'last_page' => $feed_orders->lastPage(),
                'per_page' => $feed_orders->perPage(),
                'total' => $feed_orders->total(),
            ]
        ], 200);
    }

    public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $feedId          = $request->feedId;
        $dealerId        = $request->dealerId;
        $zoneId = $request->input('zoneId');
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

        $query = FeedOrder::query()
            ->select('feed_orders.*')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            // ->with(['dealer', 'sector', 'feedDetails.product.childCategory'])
            ->with([
                'dealer',
                'sector',
                'feedDetails.product.childCategory',
                'feedDetails.unit',
                'feedDetails.feed.commission.commissionProducts.product',
            ])
            ->where('feed_orders.saleCategoryId', 5); // ✅ Only Feed data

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

        // Zone Wise Feed Order Filter
        // Zone is stored in dealers table, not feed_orders

        if (
            $zoneId !== null &&
            $zoneId !== '' &&
            strtolower((string) $zoneId) !== 'all'
        ) {
            $query->whereHas('dealer', function ($q) use ($zoneId) {
                $q->where('zoneId', $zoneId);
            });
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

        $feed_orders = $query->latest()->paginate($limit);

        ////
        // Count approved orders after applying all search filters
        $approvedOrdersQuery = (clone $query)
            ->where('feed_orders.status', 'approved');

        // Total approved feed orders
        $totalApprovedOrders = (clone $approvedOrdersQuery)
            ->count('feed_orders.id');

        // Distinct dealer count across all matching orders
        $uniqueSellingDealers = (clone $approvedOrdersQuery)
            ->whereNotNull('feed_orders.dealerId')
            ->distinct()
            ->count('feed_orders.dealerId');

        // Paginate only after counting
        $feed_orders = $query->latest()->paginate($limit);
        ////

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
                'returnPurpose',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
                'totalReturnAmount',
            ])
            ->whereBetween('returnDate', [$startDate, $endDate])
            ->where('feed_order_code', 'LIKE', 'CFO%') // ✅ Only Feed returns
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
            'data' => FeedOrderResource::collection($feed_orders),
            'returns' => $groupedReturns, // ✅ Include return data
            'meta' => [
                'current_page' => $feed_orders->currentPage(),
                'last_page'    => $feed_orders->lastPage(),
                'per_page'     => $feed_orders->perPage(),
                'total'        => $feed_orders->total(),
                'approved_orders_count' => $totalApprovedOrders,
                'unique_selling_dealers' => $uniqueSellingDealers,
            ]
        ], 200);
    }

    // public function indexWastage(Request $request)
    // {
    //     $oneYearAgo = now()->subYear()->format('Y-m-d');
    //     $today = today()->format('Y-m-d');

    //     // Filters
    //     $feedId          = $request->feedId;
    //     $dealerId        = $request->dealerId;
    //     $bookingId       = $request->bookingId;
    //     $salesPointId    = $request->salesPointId;
    //     $salesPerson     = $request->salesPerson;
    //     $productId       = $request->productId;
    //     $childCategoryId = $request->childCategoryId;
    //     $startDate       = $request->input('startDate', $oneYearAgo);
    //     $endDate         = $request->input('endDate', $today);
    //     $status          = $request->status;
    //     $limit           = $request->input('limit', 100);

    //     $userId = auth()->id();
    //     $canPass = $this->adminFilter($userId);

    //     $query = FeedOrder::query()
    //         ->select('feed_orders.*')
    //         ->selectSub(function ($sub) {
    //             $sub->from('feed_sales_returns')
    //                 ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
    //                 ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
    //                 ->where('feed_sales_returns.status', 'approved')
    //                 ->whereNull('feed_sales_returns.deleted_at')
    //                 ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
    //         }, 'return_qty')
    //         ->selectSub(function ($sub) {
    //             $sub->from('feed_sales_returns')
    //                 ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
    //                 ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
    //                 ->where('feed_sales_returns.status', 'approved')
    //                 ->whereNull('feed_sales_returns.deleted_at')
    //                 ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
    //         }, 'return_amount')
    //         ->with(['dealer', 'sector', 'feedDetails.product.childCategory'])
    //         ->where('feed_orders.saleCategoryId', 7); // ✅ Only Wastage data

    //     // Sector filter
    //     if (!$canPass) {
    //         $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

    //         if (!empty($sectorIds)) {
    //             $query->whereIn('salesPointId', $sectorIds);
    //         } else {
    //             return response()->json(['message' => 'No sector access assigned.'], 403);
    //         }
    //     }

    //     // Filters
    //     if ($feedId) {
    //         $query->where('feedId', 'LIKE', '%' . $feedId . '%');
    //     }
    //     if ($dealerId) {
    //         $query->where('dealerId', $dealerId);
    //     }
    //     if ($bookingId) {
    //         $query->where('bookingId', $bookingId);
    //     }
    //     if ($salesPointId) {
    //         $query->where('salesPointId', $salesPointId);
    //     }
    //     if ($salesPerson) {
    //         $query->where('salesPerson', $salesPerson);
    //     }
    //     if ($productId) {
    //         $query->whereHas('feedDetails', function ($q) use ($productId) {
    //             $q->where('productId', $productId);
    //         });
    //     }
    //     if ($childCategoryId) {
    //         $query->whereHas('feedDetails.product', function ($q) use ($childCategoryId) {
    //             $q->where('childCategoryId', $childCategoryId);
    //         });
    //     }
    //     if ($startDate && $endDate) {
    //         $query->whereBetween('invoiceDate', [$startDate, $endDate]);
    //     }
    //     if ($status) {
    //         $query->where('status', $status);
    //     }

    //     $feed_orders = $query->latest()->paginate($limit);

    //     /**
    //      * 🟨 Extra Step: Fetch Feed Return Details using same date filter
    //      */
    //     $returnRows = DB::table('view_feed_sale_return')
    //         ->select([
    //             'return_id',
    //             'saleReturnId',
    //             'saleId',
    //             'feed_order_code',
    //             'totalAmount',
    //             'invoiceDate',
    //             'returnDate',
    //             'dealername',
    //             'productId',
    //             'productname',
    //             'sizeOrWeight',
    //             'qty',
    //             'rQty',
    //             'salePrice',
    //             'totalReturnAmount',
    //         ])
    //         ->whereBetween('returnDate', [$startDate, $endDate])
    //         ->where('feed_order_code', 'LIKE', 'WSO%') // ✅ Only Wastage returns
    //         ->orderBy('returnDate', 'asc')
    //         ->get();

    //     // Add bag calculations
    //     $returnRowsWithBags = $returnRows->map(function ($item) {
    //         $size = floatval($item->sizeOrWeight) ?: 0;
    //         $qty = floatval($item->qty) ?: 0;
    //         $rQty = floatval($item->rQty) ?: 0;
    //         $salePrice = floatval($item->salePrice);

    //         // Bag quantity calculation
    //         $item->bagQty  = $size > 0 ? round($qty / $size, 2) : 0;
    //         $item->rBagQty = $size > 0 ? round($rQty / $size, 2) : 0;

    //         // Return amount using returnBagQty * salePrice (same as Resource)
    //         $item->totalReturnAmount = round($item->rBagQty * $salePrice, 2);

    //         // Net amount = totalAmount - return amount
    //         $item->netAmount = floatval($item->totalAmount) - $item->totalReturnAmount;

    //         return $item;
    //     });


    //     $groupedReturns = $returnRowsWithBags->groupBy('return_id');

    //     return response()->json([
    //         'message' => 'Success!',
    //         'data' => FeedOrderResource::collection($feed_orders),
    //         'returns' => $groupedReturns, // ✅ Include return data
    //         'meta' => [
    //             'current_page' => $feed_orders->currentPage(),
    //             'last_page'    => $feed_orders->lastPage(),
    //             'per_page'     => $feed_orders->perPage(),
    //             'total'        => $feed_orders->total(),
    //         ]
    //     ], 200);
    // }

    public function indexFertilizer(Request $request)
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

        $query = FeedOrder::query()
            ->select('feed_orders.*')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('feed_sales_returns')
                    ->join('feed_sales_return_details', 'feed_sales_return_details.saleReturnId', '=', 'feed_sales_returns.id')
                    ->whereColumn('feed_sales_returns.saleId', 'feed_orders.id')
                    ->where('feed_sales_returns.status', 'approved')
                    ->whereNull('feed_sales_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            ->with(['dealer', 'sector', 'feedDetails.product.childCategory'])
            ->where('feed_orders.saleCategoryId', 6); // ✅ Only Fertilizer data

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

        $feed_orders = $query->latest()->paginate($limit);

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
            ->where('feed_order_code', 'LIKE', 'FSO%') // ✅ Only Fertilizer returns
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
            'data' => FeedOrderResource::collection($feed_orders),
            'returns' => $groupedReturns, // ✅ Include return data
            'meta' => [
                'current_page' => $feed_orders->currentPage(),
                'last_page'    => $feed_orders->lastPage(),
                'per_page'     => $feed_orders->perPage(),
                'total'        => $feed_orders->total(),
            ]
        ], 200);
    }

    public function store(FeedOrderRequest $request)
    {
        try {

            foreach ($request->input('feed_details', []) as $index => $detail) {
                if (
                    (float)($detail['qty'] ?? 0) <= 0 ||
                    (float)($detail['salePrice'] ?? 0) <= 0 ||
                    (float)($detail['tradePrice'] ?? 0) <= 0
                ) {
                    return response()->json([
                        'message' => '0 value order not created.',
                        'error' => 'Row ' . ($index + 1) . ': Qty, Sale Price, Trade Price must be greater than 0.',
                    ], 422);
                }
            }

            DB::beginTransaction();

            $feed_order = new FeedOrder();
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
            $feed_order->isLabourBill = $request->boolean('isLabourBill') ? 'true' : 'false';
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

                $dbDetail = new FeedOrderDetails();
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
            } else {
                $message = 'Feed Order created successfully';
            }

            return response()->json([
                'message' => $message,
                'data' => new FeedOrderResource($feed_order),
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
        $feed_order = FeedOrder::find($id);
        if (!$feed_order) {
            return response()->json(['message' => 'Feed Order not found'], 404);
        }
        return new FeedOrderResource($feed_order);
    }


    public function update(FeedOrderRequest $request,  $id)
    {
        try {
            $feed_order = FeedOrder::find($id);

            if (!$feed_order) {
                return $this->sendError('Feed Order not found.');
            }

            // Check if the FeedOrder is approved
            if ($feed_order->status === 'approved') {
                return response()->json(['message' => 'Cannot modify products for approved Feed Order.'], 403);
            }

            foreach ($request->input('feed_details', []) as $index => $detail) {
                if (
                    (float)($detail['qty'] ?? 0) <= 0 ||
                    (float)($detail['salePrice'] ?? 0) <= 0 ||
                    (float)($detail['tradePrice'] ?? 0) <= 0
                ) {
                    return response()->json([
                        'message' => '0 value order not updated.',
                        'error' => 'Row ' . ($index + 1) . ': Qty, Sale Price, Trade Price must be greater than 0.',
                    ], 422);
                }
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
            $feed_order->isLabourBill = $request->boolean('isLabourBill') ? 'true' : 'false';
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
            // $feed_order->status = $request->status;
            $feed_order->status = 'pending';

            $feed_order->save();

            // Update FeedOrderDetails
            $existingDetailIds = $feed_order->details()->pluck('id')->toArray();

            foreach ($request->input('feed_details', []) as $detail) {
                if (isset($detail['id']) && in_array($detail['id'], $existingDetailIds)) {
                    // Update existing detail
                    $sbDetail = FeedOrderDetails::find($detail['id']);
                    $sbDetail->productId = $detail['productId'];
                    $sbDetail->tradePrice = $detail['tradePrice'];
                    $sbDetail->salePrice = $detail['salePrice'];
                    $sbDetail->qty = $detail['qty'];
                    $sbDetail->unitId = $detail['unitId'];
                    $sbDetail->unitBatchNo = $detail['unitBatchNo'] ?? null;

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
                    $sbDetail = new FeedOrderDetails();
                    $sbDetail->feedId = $feed_order->id;
                    $sbDetail->productId = $detail['productId'];
                    $sbDetail->tradePrice = $detail['tradePrice'];
                    $sbDetail->salePrice = $detail['salePrice'];
                    $sbDetail->qty = $detail['qty'];
                    $sbDetail->unitId = $detail['unitId'];
                    $sbDetail->unitBatchNo = $detail['unitBatchNo'];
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
            FeedOrderDetails::whereIn('id', $existingDetailIds)->delete();

            // $message = $feed_order->saleCategoryId == 2
            // ? 'Live Bird updated successfully'
            // : 'Feed Order updated successfully';

            if ($feed_order->saleCategoryId == 2) {
                $message = 'Live Bird updated successfully';
            } elseif ($feed_order->saleCategoryId == 7) {
                $message = 'Wastage updated successfully';
            } elseif ($feed_order->saleCategoryId == 6) {
                $message = 'Fertilizer updated successfully';
            } else {
                $message = 'Feed Order updated successfully';
            }

            return response()->json([
                'message' => $message,
                'data' => new FeedOrderResource($feed_order),
            ], 200);

            // return response()->json([
            //     'message' => 'Feed Order updated successfully',
            //     'data' => new FeedOrderResource($feed_order),
            // ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }



    public function statusUpdate000(Request $request, $id)
    {
        DB::beginTransaction();
        try {
            // 1) Validate
            $request->validate([
                'status' => 'required|string|in:approved,pending,delivered,due,declined'
            ]);

            // 2) Order load
            $feed_order = FeedOrder::with(['feedDetails.product', 'dealer'])->find($id);
            if (!$feed_order) {
                return response()->json(['message' => 'Feed Order not found'], 404);
            }

            // 3) Already approved/delivered হলে আর কিছু না
            if (in_array($feed_order->status, ['approved', 'delivered'])) {
                return response()->json([
                    'message' => 'Cannot change the status of an Approved Sales Order.'
                ], 403);
            }

            $newStatus          = $request->status;
            $feed_order->status = $newStatus;
            $feed_order->appBy  = auth()->id();


            if ($newStatus === 'approved') {

                if ($feed_order->invoiceDate !== now()->toDateString()) {
                    return response()->json([
                        'message' => 'Status cannot be approved because Invoice Date does not match today\'s date.'
                    ], 422);
                }

                if ($feed_order->bookingId) {
                    $booking = \App\Models\FeedBooking::find($feed_order->bookingId);
                    if ($booking) {
                        $booking->status = 'sold';
                        $booking->save();
                    }
                }

                // ---------- STOCK + PRODUCTION LEDGER ----------
                foreach ($feed_order->feedDetails as $detail) {
                    $qty     = $detail->qty;

                    // product + category info
                    $product = $detail->product
                        ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                        ->find($detail->productId);

                    $categoryId      = $product->categoryId      ?? null;
                    $subCategoryId   = $product->subCategoryId   ?? null;
                    $childCategoryId = $product->childCategoryId ?? null;

                    // 👉 এটা দিয়ে বুঝব fertilizer নাকি feed
                    $isFertilizer = ($categoryId == 6)            // product category
                        || ($feed_order->saleCategoryId == 6)     // চাইলে saleCategoryId ব্যবহার করতে পারো
                        || ($feed_order->companyId == 8);         // fertilizer company

                    $sectorId = $feed_order->salesPointId;

                    $trType  = $isFertilizer ? 'FertilizerSalesOrder' : 'FeedSalesOrder';
                    $remarks = $isFertilizer
                        ? 'Stock deduction for fertilizer order approval'
                        : 'Stock deduction for feed order approval';

                    // 1) STOCK DEDUCT – feed এবং fertilizer দুইটার জন্যই same function
                    $this->feedStockService->FeedstoreOrUpdateStockdeDuction(
                        $sectorId,
                        $detail->productId,
                        $detail->qty,
                        $feed_order->invoiceDate,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );

                    // 2) LEDGER ENTRY – শুধু trType / remarks আলাদা
                    $this->feedLedgerService->createFeedStockAdjLedgerEntry(
                        $sectorId,
                        $detail->productId,
                        $feed_order->feedId,
                        $trType,                    // 👈 এখানে এখন fertilizer / feed আলাদা
                        $feed_order->invoiceDate,
                        -$detail->qty,
                        $remarks,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );

                    // 3) LABOUR – যদি দু’টার জন্যই একই হয়, 그대로 রাখো
                    //    fertilizer এ যদি আলাদা rule থাকে, $isFertilizer দেখে ব্রাঞ্চ করতে পারো
                    if (!empty($feed_order->loadBy)) {
                        $this->labourDetailsAddService->addLabourDetail(
                            labourId: $feed_order->loadBy,
                            depotId: $sectorId,
                            transactionId: $feed_order->feedId,
                            transactionType: $isFertilizer ? 'fertilizerSale' : 'productionSale',
                            workType: $isFertilizer ? 'Fertilizer Order' : 'Feed Order',
                            tDate: $feed_order->invoiceDate,
                            qty: $qty,
                            status: 'approved'
                        );
                    }
                }


                // ---------- PAYMENT / DUE CALC ----------
                $voucherNo   = $feed_order->feedId;
                $voucherDate = $feed_order->invoiceDate;
                $voucherType = 'SalesOrder';
                $companyId   = $feed_order->companyId ?? 2;  // 👈 Feed=2, Fert=8

                $dealerHead = AccountLedgerName::where([
                    'partyId'   => $feed_order->dealerId,
                    'partyType' => 'D',
                ])->first();
                // $this->feedSaleCommissionService->postForApprovedSale($feed_order, $dealerHead);
                $res = $this->feedSaleCommissionService->postForApprovedSale($feed_order, $dealerHead);
                // \Log::info('CommissionPostResult', $res);


                if ($dealerHead && $dealerHead->current_balance < 0) {
                    $currentBalance = abs($dealerHead->current_balance);

                    if ($currentBalance >= $feed_order->totalAmount) {
                        $invoiceStatus = 'Paid';
                        $invoiceNote   = 'Paid in full';
                        $paidAmount    = $feed_order->totalAmount;
                        $dueAmount     = 0;
                    } else {
                        $invoiceStatus = 'Partial';
                        $invoiceNote   = 'Partially paid';
                        $paidAmount    = $currentBalance;
                        $dueAmount     = $feed_order->totalAmount - $currentBalance;
                    }

                    $this->invoicePayment->setPaymentInvoice(
                        paymentReceiveId: 0,
                        saleInvoiceId: $id,
                        dueAmount: $dueAmount,
                        paidAmount: $paidAmount,
                        paidDate: $feed_order->invoiceDate,
                        note: $invoiceNote,
                        status: $invoiceStatus,
                        invoiceType: 1,
                        dealerId: $feed_order->dealerId,
                        voucherNumber: $feed_order->feedId,
                        invoiceDate: $feed_order->invoiceDate,
                    );

                    $feed_order->paymentStatus = $invoiceStatus;
                    $feed_order->dueAmount     = $dueAmount;
                }

                // ---------- COMPANY-WISE ACCOUNTS ----------
                if ($dealerHead) {
                    if ($companyId == 2) {
                        // Feed কোম্পানির accounts
                        $this->postCompany2Accounts(
                            $feed_order,
                            $dealerHead,
                            $voucherNo,
                            $voucherType,
                            $voucherDate
                        );
                    } elseif ($companyId == 8) {
                        // Fertilizer কোম্পানির accounts
                        $this->postCompany8Accounts(
                            $feed_order,
                            $dealerHead,
                            $voucherNo,
                            $voucherType,
                            $voucherDate
                        );
                    } else {
                        // অন্য হলে default হিসেবে company 2 rules মানা যেতে পারে
                        $this->postCompany2Accounts(
                            $feed_order,
                            $dealerHead,
                            $voucherNo,
                            $voucherType,
                            $voucherDate
                        );
                    }
                }

                // ---------- SMS (same for both companies) ----------
                try {
                    $dealer = $feed_order->dealer;

                    if ($dealer && $dealer->phone) {

                        // Company wise sender/company name
                        $smsCompanyName = 'Demo Feed'; // default

                        if ((int) $feed_order->companyId === 2) {
                            $smsCompanyName = 'Demo Feed';
                        } elseif ((int) $feed_order->companyId === 8) {
                            $smsCompanyName = 'Demo Fertilizer';
                        }

                        $productLines = $feed_order->feedDetails->map(function ($item) {
                            $productName = $item->product->shortName
                                ?? $item->product->name
                                ?? 'Product';

                            $sizeOrWeight = $item->product->sizeOrWeight ?? 1;
                            $bags = $sizeOrWeight > 0 ? ($item->qty / $sizeOrWeight) : $item->qty;

                            return "$productName x {$bags} Bags";
                        })->implode(', ');

                        $smsBody = "Dear {$dealer->tradeName}, Your Order#{$feed_order->feedId} has been confirmed.#{$productLines}. From ({$smsCompanyName})";

                        $this->sendOrderConfirmationSms->sendCustomSms(
                            $dealer->phone,
                            $smsBody
                        );
                    }
                } catch (\Exception $e) {
                    // log optional
                }
            }

            // Save status
            $feed_order->update();
            DB::commit();

            return response()->json([
                'message' => 'Feed Order Status changed successfully',
                'data' => [
                    'id'     => $feed_order->id,
                    'status' => $feed_order->status,
                ]
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    // ?//////////////////////////////////////////////////////////////////

    public function statusUpdate(Request $request, $id)
    {

        //Request status Validation
        $request->validate([
            'status' => 'required|string|in:approved,pending,delivered,due,declined',
        ]);

        $newStatus = strtolower(trim((string) $request->status));

        DB::beginTransaction();

        try {

            //Order Load With Row Lock

            $feed_order = FeedOrder::with([
                'feedDetails.product',
                'dealer',
            ])
                ->whereKey($id)
                ->lockForUpdate()
                ->first();

            if (!$feed_order) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Feed Order not found',
                ], 404);
            }

            $currentStatus = strtolower(trim((string) $feed_order->status));


            //Approved Protection

            if (in_array($currentStatus, ['approved', 'delivered'], true)) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Cannot change the status of an Approved Sales Order.',
                    'data' => [
                        'id'     => $feed_order->id,
                        'status' => $currentStatus,
                    ],
                ], 403);
            }
            /*
        |--------------------------------------------------------------------------
        | Same Status Validation
        |--------------------------------------------------------------------------
        | pending  → pending
        | declined → declined
        */
            if ($currentStatus === $newStatus) {
                DB::rollBack();

                return response()->json([
                    'message' => "Feed Order status is already {$currentStatus}. No update was made.",
                    'data' => [
                        'id'      => $feed_order->id,
                        'status'  => $currentStatus,
                        'changed' => false,
                    ],
                ], 409);
            }

            $feed_order->status = $newStatus;
            $feed_order->appBy  = auth()->id();


            if ($newStatus === 'approved') {

                if ($feed_order->invoiceDate !== now()->toDateString()) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'Status cannot be approved because Invoice Date does not match today\'s date.'
                    ], 422);
                }

                if ($feed_order->bookingId) {
                    $booking = \App\Models\FeedBooking::find($feed_order->bookingId);
                    if ($booking) {
                        $booking->status = 'sold';
                        $booking->save();
                    }
                }

                // ---------- STOCK + PRODUCTION LEDGER ----------
                foreach ($feed_order->feedDetails as $detail) {
                    $qty     = $detail->qty;

                    // product + category info
                    $product = $detail->product
                        ?? Product::select('categoryId', 'subCategoryId', 'childCategoryId')
                        ->find($detail->productId);

                    $categoryId      = $product->categoryId      ?? null;
                    $subCategoryId   = $product->subCategoryId   ?? null;
                    $childCategoryId = $product->childCategoryId ?? null;

                    // 👉 এটা দিয়ে বুঝব fertilizer নাকি feed
                    $isFertilizer = ($categoryId == 6)            // product category
                        || ($feed_order->saleCategoryId == 6)     // চাইলে saleCategoryId ব্যবহার করতে পারো
                        || ($feed_order->companyId == 8);         // fertilizer company

                    $sectorId = $feed_order->salesPointId;

                    $trType  = $isFertilizer ? 'FertilizerSalesOrder' : 'FeedSalesOrder';
                    $remarks = $isFertilizer
                        ? 'Stock deduction for fertilizer order approval'
                        : 'Stock deduction for feed order approval';

                    // 1) STOCK DEDUCT – feed এবং fertilizer দুইটার জন্যই same function
                    $this->feedStockService->FeedstoreOrUpdateStockdeDuction(
                        $sectorId,
                        $detail->productId,
                        $detail->qty,
                        $feed_order->invoiceDate,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );

                    // 2) LEDGER ENTRY – শুধু trType / remarks আলাদা
                    $this->feedLedgerService->createFeedStockAdjLedgerEntry(
                        $sectorId,
                        $detail->productId,
                        $feed_order->feedId,
                        $trType,                    // 👈 এখানে এখন fertilizer / feed আলাদা
                        $feed_order->invoiceDate,
                        -$detail->qty,
                        $remarks,
                        $categoryId,
                        $subCategoryId,
                        $childCategoryId
                    );

                    // 3) LABOUR – যদি দু’টার জন্যই একই হয়, 그대로 রাখো
                    //    fertilizer এ যদি আলাদা rule থাকে, $isFertilizer দেখে ব্রাঞ্চ করতে পারো
                    if (!empty($feed_order->loadBy)) {
                        $this->labourDetailsAddService->addLabourDetail(
                            labourId: $feed_order->loadBy,
                            depotId: $sectorId,
                            transactionId: $feed_order->feedId,
                            transactionType: $isFertilizer ? 'fertilizerSale' : 'productionSale',
                            workType: $isFertilizer ? 'Fertilizer Order' : 'Feed Order',
                            tDate: $feed_order->invoiceDate,
                            qty: $qty,
                            status: 'approved'
                        );
                    }
                }


                // ---------- PAYMENT / DUE CALC ----------
                $voucherNo   = $feed_order->feedId;
                $voucherDate = $feed_order->invoiceDate;
                $voucherType = 'SalesOrder';
                $companyId   = $feed_order->companyId ?? 2;  // 👈 Feed=2, Fert=8

                $dealerHead = AccountLedgerName::where([
                    'partyId'   => $feed_order->dealerId,
                    'partyType' => 'D',
                ])->first();
                // $this->feedSaleCommissionService->postForApprovedSale($feed_order, $dealerHead);
                $res = $this->feedSaleCommissionService->postForApprovedSale($feed_order, $dealerHead);
                // \Log::info('CommissionPostResult', $res);


                if ($dealerHead && $dealerHead->current_balance < 0) {
                    $currentBalance = abs($dealerHead->current_balance);

                    if ($currentBalance >= $feed_order->totalAmount) {
                        $invoiceStatus = 'Paid';
                        $invoiceNote   = 'Paid in full';
                        $paidAmount    = $feed_order->totalAmount;
                        $dueAmount     = 0;
                    } else {
                        $invoiceStatus = 'Partial';
                        $invoiceNote   = 'Partially paid';
                        $paidAmount    = $currentBalance;
                        $dueAmount     = $feed_order->totalAmount - $currentBalance;
                    }

                    $this->invoicePayment->setPaymentInvoice(
                        paymentReceiveId: 0,
                        saleInvoiceId: $id,
                        dueAmount: $dueAmount,
                        paidAmount: $paidAmount,
                        paidDate: $feed_order->invoiceDate,
                        note: $invoiceNote,
                        status: $invoiceStatus,
                        invoiceType: 1,
                        dealerId: $feed_order->dealerId,
                        voucherNumber: $feed_order->feedId,
                        invoiceDate: $feed_order->invoiceDate,
                    );

                    $feed_order->paymentStatus = $invoiceStatus;
                    $feed_order->dueAmount     = $dueAmount;
                }

                // ---------- COMPANY-WISE ACCOUNTS ----------
                if ($dealerHead) {
                    if ($companyId == 2) {
                        // Feed কোম্পানির accounts
                        $this->postCompany2Accounts(
                            $feed_order,
                            $dealerHead,
                            $voucherNo,
                            $voucherType,
                            $voucherDate
                        );
                    } elseif ($companyId == 8) {
                        // Fertilizer কোম্পানির accounts
                        $this->postCompany8Accounts(
                            $feed_order,
                            $dealerHead,
                            $voucherNo,
                            $voucherType,
                            $voucherDate
                        );
                    } else {
                        // অন্য হলে default হিসেবে company 2 rules মানা যেতে পারে
                        $this->postCompany2Accounts(
                            $feed_order,
                            $dealerHead,
                            $voucherNo,
                            $voucherType,
                            $voucherDate
                        );
                    }
                }

                // ---------- SMS (same for both companies) ----------
                try {
                    $dealer = $feed_order->dealer;

                    if ($dealer && $dealer->phone) {

                        // Company wise sender/company name
                        $smsCompanyName = 'Demo Feed'; // default

                        if ((int) $feed_order->companyId === 2) {
                            $smsCompanyName = 'Demo Feed';
                        } elseif ((int) $feed_order->companyId === 8) {
                            $smsCompanyName = 'Demo Fertilizer';
                        }

                        $productLines = $feed_order->feedDetails->map(function ($item) {
                            $productName = $item->product->shortName
                                ?? $item->product->name
                                ?? 'Product';

                            $sizeOrWeight = $item->product->sizeOrWeight ?? 1;
                            $bags = $sizeOrWeight > 0 ? ($item->qty / $sizeOrWeight) : $item->qty;

                            return "$productName x {$bags} Bags";
                        })->implode(', ');

                        $smsBody = "Dear {$dealer->tradeName}, Your Order#{$feed_order->feedId} has been confirmed.#{$productLines}. From ({$smsCompanyName})";

                        $this->sendOrderConfirmationSms->sendCustomSms(
                            $dealer->phone,
                            $smsBody
                        );
                    }
                } catch (\Exception $e) {
                    // log optional
                }
            }

            // Save status
            $feed_order->update();
            DB::commit();

            return response()->json([
                'message' => 'Feed Order Status changed successfully',
                'data' => [
                    'id'     => $feed_order->id,
                    'status' => $feed_order->status,
                    'changed' => true,
                ]
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    private function postCompany2Accounts($feed_order, $dealerHead, $voucherNo, $voucherType, $voucherDate)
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

    private function postCompany8Accounts($feed_order, $dealerHead, $voucherNo, $voucherType, $voucherDate)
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
        $feed_order = FeedOrder::find($id);
        if (!$feed_order) {
            return response()->json(['message' => 'Feed Order not found'], 404);
        }
        $feed_order->delete();
        return response()->json([
            'message' => 'Feed Order deleted successfully',
        ], 200);
    }

    public function getFeedOrderList()
    {

        $orderList = FeedOrder::with(['dealer'])
            ->where('status', 'approved')
            ->where('saleCategoryId', 5)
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

            ];
        });

        return response()->json([
            'data' => $orderList
        ], 200);
    }

    public function getFzOrderList()
    {

        $orderList = FeedOrder::with(['dealer'])
            ->where('status', 'approved')
            ->where('saleCategoryId', 6)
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
    public function getFeedOrdersData(Request $request)
    {

        $dealerId = $request->input('dealerId');


        $feedOrders = FeedOrder::with(['feedDetails', 'dealer'])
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


    public function getFeedProductDailyPrice(Request $request)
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

    public function getFReOrderList00Main()
    {
        // Get the current date and the date one month ago
        $today = Carbon::today();
        //$oneMonthAgo = Carbon::today()->subDays(35);
        $oneMonthAgo = Carbon::today()->subDays(60);

        $orderList = FeedOrder::with(['dealer'])
            ->where('status', 'approved')
            ->whereBetween('invoiceDate', [$oneMonthAgo, $today]) // Filtering the dates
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


            ];
        });

        return response()->json([
            'data' => $orderList
        ], 200);
    }

    public function getFReOrderList()
    {
        $today = Carbon::today();
        $oneMonthAgo = Carbon::today()->subDays(60);

        $orderList = FeedOrder::with(['dealer', 'salesReturns' => function ($q) {
            $q->where('status', 'approved');
        }])
            ->where('status', 'approved')
            ->where('feedId', 'LIKE', 'CFO%')  // ⭐ prefix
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


    public function getFZReOrderList()
    {
        $today = Carbon::today();
        $oneMonthAgo = Carbon::today()->subDays(60);

        $orderList = FeedOrder::with(['dealer', 'salesReturns' => function ($q) {
            $q->where('status', 'approved');
        }])
            ->where('status', 'approved')
            ->where('feedId', 'LIKE', 'FSO%')  // ⭐ prefix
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


    ///

    //  dealerId wise
    public function getFeedSalesOrdersData0001(Request $request)
    {

        $dealerId = $request->input('dealerId');


        $feedOrders = FeedOrder::with(['feedDetails', 'dealer'])
            ->select('id', 'feedId', 'dealerId', 'totalAmount', 'dueAmount', 'invoiceDate', 'dueDate', 'status')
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

    public function getFeedSalesOrdersData(Request $request)
    {
        $dealerId = $request->input('dealerId');
        $paymentFor = (int) $request->input('paymentFor');

        // Payment Receive paymentFor -> Feed Order saleCategoryId
        $saleCategoryId = null;

        if ($paymentFor === 1) {
            // Feed
            $saleCategoryId = 5;
        } elseif ($paymentFor === 7) {
            // Fertilizer
            $saleCategoryId = 6;
        }

        $feedOrders = FeedOrder::with(['feedDetails', 'dealer'])
            ->select(
                'id',
                'feedId',
                'dealerId',
                'saleCategoryId',
                'totalAmount',
                'dueAmount',
                'invoiceDate',
                'dueDate',
                'status'
            )
            ->whereIn('status', ['approved', 'delivered'])
            ->whereIn('paymentStatus', ['Partial', 'DUE'])

            ->when($dealerId, function ($query) use ($dealerId) {
                return $query->where('dealerId', $dealerId);
            })

            // Feed / Fertilizer filter
            ->when($saleCategoryId, function ($query) use ($saleCategoryId) {
                return $query->where('saleCategoryId', $saleCategoryId);
            })

            ->orderBy('id')
            ->get()
            ->map(function ($order) {

                $productIds = $order->feedDetails
                    ->pluck('productId')
                    ->filter()
                    ->unique()
                    ->toArray();

                $concatenatedProductNames = Product::whereIn('id', $productIds)
                    ->pluck('productName')
                    ->join(', ');

                $dealerInfo =
                    ($order->dealer->dealerCode ?? '') . ' ' .
                    ($order->dealer->tradeName ?? '');

                return [
                    'id' => $order->id,
                    'feedId' => $order->feedId,
                    'saleCategoryId' => $order->saleCategoryId,
                    'totalAmount' => $order->totalAmount,
                    'dueAmount' => $order->dueAmount,
                    'dealer' => trim($dealerInfo),
                    'invoiceDate' => $order->invoiceDate,
                    'dueDate' => $order->dueDate,
                    'productNames' => $concatenatedProductNames,
                ];
            });

        return response()->json([
            'message' => 'Sales orders fetched successfully',
            'data' => $feedOrders,
        ]);
    }
    ///

}
