<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chicks\ChicksSaleRequest;
use App\Http\Resources\Chicks\ChicksSaleResource;
use App\Models\ChicksSales;
use App\Models\ChicksSalesDetail;
use App\Models\Commission;
use Illuminate\Http\Request;
use App\Traits\SectorFilter;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\ViewChicksSalesSummary;
use App\Models\Product;
use App\Models\DeliveryInfo;
use App\Models\DeliveryDetail;
use App\Models\AccountLedgerName;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use App\Services\AddSmsService;
use App\Services\CacheService;
use Carbon\Carbon;
use App\Services\InvoiceWisePaymentService;
use App\Services\ChicksStockService;
use App\Services\DeliveryAssignmentService;
use Illuminate\Support\Collection;
use App\Models\ChicksStock;
use App\Models\UserManagesSectors;

class ChicksSaleController extends Controller
{
    private $accountDebit;
    private $accountCredit;
    protected $cacheService;
    protected $invoicePayment;
    protected $sendOrderConfirmationSms;
    protected $chicksStockService;

    public function __construct(
        AccountsDebitService $accountDebit,
        AccountsCreditService $accountCredit,
        ChicksStockService $chicksStockService,

        CacheService $cacheService,
        InvoiceWisePaymentService $invoicePayment,
        AddSmsService $sendOrderConfirmationSms
    ) {
        $this->accountDebit = $accountDebit;
        $this->accountCredit = $accountCredit;
        $this->cacheService = $cacheService;
        $this->invoicePayment = $invoicePayment;
        $this->chicksStockService = $chicksStockService;
        $this->sendOrderConfirmationSms = $sendOrderConfirmationSms;
    }
    use SectorFilter;

    public function index000(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // --- normalize routeIds from query ---
        $routeIds = $request->input('routeIds'); // can be int|string|array
        if (is_string($routeIds)) {
            // support CSV or JSON string
            $decoded = json_decode($routeIds, true);
            if (is_array($decoded)) {
                $routeIds = $decoded;
            } else {
                $routeIds = array_filter(array_map('trim', explode(',', $routeIds)));
            }
        }
        if (is_int($routeIds)) $routeIds = [$routeIds];
        if (!is_array($routeIds)) $routeIds = [];

        // force ints
        $routeIds = array_values(array_unique(array_map(fn($v) => (int)$v, array_filter($routeIds, fn($v) => $v !== null && $v !== ''))));

        $chicksId        = $request->chicksId;
        $dealerId        = $request->dealerId;
        $bookingId       = $request->bookingId;
        $salesPointId    = $request->salesPointId;
        $salesPerson     = $request->salesPerson;
        $pId             = $request->pId;
        $childCategoryId = $request->childCategoryId;
        $startDate       = $request->input('startDate', $oneYearAgo);
        $endDate         = $request->input('endDate', $today);
        $status          = $request->status;
        $limit           = $request->input('limit', 100);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $query = ChicksSales::query()
            ->select('chicks_sales.*')
            ->selectSub(function ($sub) {
                $sub->from('chicks_sale_returns')
                    ->join('chicks_sale_return_details', 'chicks_sale_return_details.saleReturnId', '=', 'chicks_sale_returns.id')
                    ->whereColumn('chicks_sale_returns.saleId', 'chicks_sales.id')
                    ->where('chicks_sale_returns.status', 'approved')
                    ->whereNull('chicks_sale_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('chicks_sale_returns')
                    ->join('chicks_sale_return_details', 'chicks_sale_return_details.saleReturnId', '=', 'chicks_sale_returns.id')
                    ->whereColumn('chicks_sale_returns.saleId', 'chicks_sales.id')
                    ->where('chicks_sale_returns.status', 'approved')
                    ->whereNull('chicks_sale_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            ->with(['dealer', 'sector', 'chicksDetails.product.childCategory']);

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (!empty($sectorIds)) {
                $query->whereIn('salesPointId', $sectorIds);
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // ----- basic filters -----
        if ($chicksId)     $query->where('chicksId', 'LIKE', "%{$chicksId}%");
        if ($dealerId)     $query->where('dealerId', $dealerId);
        if ($bookingId)    $query->where('bookingId', $bookingId);
        if ($salesPointId) $query->where('salesPointId', $salesPointId);
        if ($salesPerson)  $query->where('salesPerson', $salesPerson);

        if ($pId) {
            $query->whereHas('chicksDetails', fn($q) => $q->where('pId', $pId));
        }
        if ($childCategoryId) {
            $query->whereHas('chicksDetails.product', fn($q) => $q->where('childCategoryId', $childCategoryId));
        }

        // ----- routeIds filter (uses whereJsonContains for Postgres) -----
        if (!empty($routeIds)) {
            $query->where(function ($q) use ($routeIds) {
                foreach ($routeIds as $i => $rid) {
                    // works when routeIds is a JSON array of numbers
                    $method = $i === 0 ? 'whereJsonContains' : 'orWhereJsonContains';
                    $q->{$method}('routeIds', $rid);
                }
            });
        }

        if ($startDate && $endDate) $query->whereBetween('invoiceDate', [$startDate, $endDate]);
        if ($status)                $query->where('status', $status);

        $chicks_orders = $query->latest()->paginate($limit);


        $items = collect($chicks_orders->items());

        $dealerIds = $items->pluck('dealerId')
            ->filter()
            ->unique()
            ->values()
            ->all();

        $ledgerMap = AccountLedgerName::query()
            ->where('partyType', 'D')
            ->whereIn('partyId', $dealerIds)
            ->get(['partyId', 'current_balance', 'chicksCurrentBalance'])
            ->keyBy('partyId');

        $items = $items->map(function ($sale) use ($ledgerMap) {
            $ledger = $ledgerMap->get($sale->dealerId);

            $sale->current_balance      = (float) ($ledger->current_balance ?? 0);
            $sale->chicksCurrentBalance = (float) ($ledger->chicksCurrentBalance ?? 0);

            return $sale;
        });
        $chicks_orders->setCollection($items);
        // ===== returns block unchanged =====
        $returnRows = DB::table('view_chicks_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'chicks_order_code',
                'totalAmount',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productName',
                'sizeOrWeight',
                'sQty',
                'rQty',
                'salePrice',
                'totalReturnAmount',
            ])
            ->whereBetween('returnDate', [$startDate, $endDate])
            ->orderBy('returnDate', 'asc')
            ->get();

        $returnRowsWithBoxes = $returnRows->map(function ($item) {
            $size = floatval($item->sizeOrWeight) ?: 0;
            $sQty = floatval($item->sQty) ?: 0;
            $rQty = floatval($item->rQty) ?: 0;
            $salePrice = floatval($item->salePrice);

            $item->boxQty  = $size > 0 ? round($sQty / $size, 2) : 0;
            $item->rBoxQty = $size > 0 ? round($rQty / $size, 2) : 0;
            $item->totalReturnAmount = round($rQty * $salePrice, 2);
            $item->netAmount = floatval($item->totalAmount) - $item->totalReturnAmount;
            return $item;
        });

        $groupedReturns = $returnRowsWithBoxes->groupBy('return_id');

        return response()->json([
            'message' => 'Success!',
            'data'    => ChicksSaleResource::collection($chicks_orders),
            'returns' => $groupedReturns,
            'meta'    => [
                'current_page' => $chicks_orders->currentPage(),
                'last_page'    => $chicks_orders->lastPage(),
                'per_page'     => $chicks_orders->perPage(),
                'total'        => $chicks_orders->total(),
            ]
        ]);
    }


     public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // --- normalize routeIds from query ---
        $routeIds = $request->input('routeIds'); // can be int|string|array
        if (is_string($routeIds)) {
            // support CSV or JSON string
            $decoded = json_decode($routeIds, true);
            if (is_array($decoded)) {
                $routeIds = $decoded;
            } else {
                $routeIds = array_filter(array_map('trim', explode(',', $routeIds)));
            }
        }
        if (is_int($routeIds)) $routeIds = [$routeIds];
        if (!is_array($routeIds)) $routeIds = [];

        // force ints
        $routeIds = array_values(array_unique(array_map(fn($v) => (int)$v, array_filter($routeIds, fn($v) => $v !== null && $v !== ''))));

        $chicksId        = $request->chicksId;
        $dealerId        = $request->dealerId;
        $bookingId       = $request->bookingId;
        $salesPointId    = $request->salesPointId;
        $salesPerson     = $request->salesPerson;
        $pId             = $request->pId;
        $childCategoryId = $request->childCategoryId;
        // NEW: Batch Group Filter
        $request->validate([
            'batchGroup' => ['nullable', 'string', 'max:255'],
        ]);

        $batchGroup = strtoupper(
            trim((string) $request->input('batchGroup', ''))
        );
        $startDate       = $request->input('startDate', $oneYearAgo);
        $endDate         = $request->input('endDate', $today);
        $status          = $request->status;
        $limit           = $request->input('limit', 100);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        $query = ChicksSales::query()
            ->select('chicks_sales.*')
            ->selectSub(function ($sub) {
                $sub->from('chicks_sale_returns')
                    ->join('chicks_sale_return_details', 'chicks_sale_return_details.saleReturnId', '=', 'chicks_sale_returns.id')
                    ->whereColumn('chicks_sale_returns.saleId', 'chicks_sales.id')
                    ->where('chicks_sale_returns.status', 'approved')
                    ->whereNull('chicks_sale_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('chicks_sale_returns')
                    ->join('chicks_sale_return_details', 'chicks_sale_return_details.saleReturnId', '=', 'chicks_sale_returns.id')
                    ->whereColumn('chicks_sale_returns.saleId', 'chicks_sales.id')
                    ->where('chicks_sale_returns.status', 'approved')
                    ->whereNull('chicks_sale_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            ->with(['dealer', 'sector', 'chicksDetails.product.childCategory']);

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (!empty($sectorIds)) {
                $query->whereIn('salesPointId', $sectorIds);
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // ----- basic filters -----
        if ($chicksId)     $query->where('chicksId', 'LIKE', "%{$chicksId}%");
        if ($dealerId)     $query->where('dealerId', $dealerId);
        if ($bookingId)    $query->where('bookingId', $bookingId);
        if ($salesPointId) $query->where('salesPointId', $salesPointId);
        if ($salesPerson)  $query->where('salesPerson', $salesPerson);

        if ($pId) {
            $query->whereHas('chicksDetails', fn($q) => $q->where('pId', $pId));
        }
        if ($childCategoryId) {
            $query->whereHas('chicksDetails.product', fn($q) => $q->where('childCategoryId', $childCategoryId));
        }

        // ===== NEW: Batch Group Wise Filter =====

     // ===== NEW: Batch Group Wise Filter =====

if ($batchGroup !== '' && $batchGroup !== '__ALL__') {

    $batchGroupExpression = $this->batchGroupExpression();

    // Common filter for parent order and child details
    $batchFilter = function ($q) use (
        $batchGroup,
        $batchGroupExpression,
        $pId,
        $childCategoryId
    ) {
        $q->whereNotNull('chicks_sale_details.batchNo')

            ->whereRaw(
                '"chicks_sale_details"."batchNo" ~ ?',
                ['^[^-]+-[^-]+-[^-]+-.+$']
            )

            ->whereRaw(
                $batchGroupExpression . ' = ?',
                [$batchGroup]
            );

        // Product filter
        if ($pId) {
            $q->where('chicks_sale_details.pId', $pId);
        }

        // Child category filter
        if ($childCategoryId) {
            $q->whereHas(
                'product',
                function ($productQuery) use ($childCategoryId) {
                    $productQuery->where(
                        'childCategoryId',
                        $childCategoryId
                    );
                }
            );
        }
    };

    // 1. Filter parent sales orders
    $query->whereHas('chicksDetails', $batchFilter);

    // 2. Load only matching batch details
    $query->with([
        'chicksDetails' => function ($q) use ($batchFilter) {

            $batchFilter($q);

            $q->with(['product.childCategory']);
        },
    ]);
}

// ===== END: Batch Group Wise Filter =====


        // ----- routeIds filter (uses whereJsonContains for Postgres) -----
        if (!empty($routeIds)) {
            $query->where(function ($q) use ($routeIds) {
                foreach ($routeIds as $i => $rid) {
                    // works when routeIds is a JSON array of numbers
                    $method = $i === 0 ? 'whereJsonContains' : 'orWhereJsonContains';
                    $q->{$method}('routeIds', $rid);
                }
            });
        }

        if ($startDate && $endDate) $query->whereBetween('invoiceDate', [$startDate, $endDate]);
        if ($status)                $query->where('status', $status);

        $chicks_orders = $query->latest()->paginate($limit);


        $items = collect($chicks_orders->items());

        $dealerIds = $items->pluck('dealerId')
            ->filter()
            ->unique()
            ->values()
            ->all();

        $ledgerMap = AccountLedgerName::query()
            ->where('partyType', 'D')
            ->whereIn('partyId', $dealerIds)
            ->get(['partyId', 'current_balance', 'chicksCurrentBalance'])
            ->keyBy('partyId');

        $items = $items->map(function ($sale) use ($ledgerMap) {
            $ledger = $ledgerMap->get($sale->dealerId);

            $sale->current_balance      = (float) ($ledger->current_balance ?? 0);
            $sale->chicksCurrentBalance = (float) ($ledger->chicksCurrentBalance ?? 0);

            return $sale;
        });
        $chicks_orders->setCollection($items);
        // ===== returns block unchanged =====
        $returnRows = DB::table('view_chicks_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'chicks_order_code',
                'totalAmount',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productName',
                'sizeOrWeight',
                'sQty',
                'rQty',
                'salePrice',
                'totalReturnAmount',
            ])
            ->whereBetween('returnDate', [$startDate, $endDate])
            ->orderBy('returnDate', 'asc')
            ->get();

        $returnRowsWithBoxes = $returnRows->map(function ($item) {
            $size = floatval($item->sizeOrWeight) ?: 0;
            $sQty = floatval($item->sQty) ?: 0;
            $rQty = floatval($item->rQty) ?: 0;
            $salePrice = floatval($item->salePrice);

            $item->boxQty  = $size > 0 ? round($sQty / $size, 2) : 0;
            $item->rBoxQty = $size > 0 ? round($rQty / $size, 2) : 0;
            $item->totalReturnAmount = round($rQty * $salePrice, 2);
            $item->netAmount = floatval($item->totalAmount) - $item->totalReturnAmount;
            return $item;
        });

        $groupedReturns = $returnRowsWithBoxes->groupBy('return_id');

        return response()->json([
            'message' => 'Success!',
            'data'    => ChicksSaleResource::collection($chicks_orders),
            'returns' => $groupedReturns,
            'meta'    => [
                'current_page' => $chicks_orders->currentPage(),
                'last_page'    => $chicks_orders->lastPage(),
                'per_page'     => $chicks_orders->perPage(),
                'total'        => $chicks_orders->total(),
            ]
        ]);
    }

    public function show($id)
    {
        $chicks_order = ChicksSales::with([
            'booking.dealer.zone',
            'saleCategory',
            'dealer.zone',
            'sector',
            'company',
            'commission',
            'cZone',
            'createdBy',
            'approvedBy',
            'authBy',
            'chicksDetails.chicks',
            'chicksDetails.product',
            'chicksDetails.category',
            'chicksDetails.subCategory',
            'chicksDetails.childCategory'
        ])->find($id);

        if (!$chicks_order) {
            return response()->json(['message' => 'Chicks Order not found'], 404);
        }

        return new ChicksSaleResource($chicks_order);
    }
    public function store(ChicksSaleRequest $request)
    {
        DB::beginTransaction();
        // ✅ Duplicate sale block: same dealer + same sector + same date (pending/approved)
        if (!empty($request->dealerId) && !empty($request->salesPoint) && !empty($request->invoiceDate)) {

            $alreadyExists = ChicksSales::where('dealerId', $request->dealerId)
                ->where('salesPointId', $request->salesPoint)
                ->whereDate('invoiceDate', $request->invoiceDate)
                ->whereIn('status', ['pending', 'approved'])
                ->exists();

            if ($alreadyExists) {
                DB::rollBack();
                return response()->json([
                    'message' => 'এই ডিলার + এই সেলস পয়েন্টে আজকের তারিখে আগে থেকেই Pending/Approved Sale আছে। নতুন করে Sale add করা যাবে না।'
                ], 422);
            }
        }
        // ✅ Batch must match selected sales point/sector
        $stockValidationError = $this->validateChicksSaleBatchBySector(
            $request->salesPoint,
            (array) $request->input('chicks_details', [])
        );

        if ($stockValidationError) {
            DB::rollBack();
            return $stockValidationError;
        }
        try {
            // ✅ Derive routeIds from mainDelivery + subDeliveries (handles single or list)
            $main = $request->input('mainDelivery', []);
            $routes = [];
            if ($request->filled('mainDelivery.route')) {
                $routes[] = (int) $request->input('mainDelivery.route');
            }
            $subs = $request->input('subDeliveries', []);
            if (is_array($subs) && !empty($subs)) {
                $isIndexed = array_keys($subs) === range(0, count($subs) - 1);
                foreach ($isIndexed ? $subs : [$subs] as $sub) {
                    if (!empty($sub['route'])) {
                        $routes[] = (int) $sub['route'];
                    }
                }
            }
            $routes = array_values(array_unique(array_filter($routes, fn($v) => $v !== null)));

            // ✅ Normalize booleans/arrays
            $isMulti    = filter_var($request->input('isMultiDelivery', false), FILTER_VALIDATE_BOOLEAN);
            $othersCost = $request->input('othersCost', []);           // rely on $casts['othersCost']='array'
            $pOverride  = $request->input('pOverRideBy');
            if (is_string($pOverride) && strtolower($pOverride) === 'no') {
                $pOverride = null;
            }
            $deliveryAddress = $main['contactAddress'] ?? null;
            // Save Chicks Order
            $chicks_order = new ChicksSales();
            $chicks_order->bookingId        = $request->bookingId;
            $chicks_order->dealerId         = $request->dealerId ?? null;
            $chicks_order->saleCategoryId   = 4;
            $chicks_order->salesPointId     = $request->salesPoint;
            $chicks_order->companyId        = 3;
            $chicks_order->saleType         = $request->saleType ?? null;
            $chicks_order->salesPerson      = $request->salesPerson;
            $chicks_order->commissionId     = 0;
            $chicks_order->cZoneId          = $request->cZoneId ?? null;
            $chicks_order->routeIds         = !empty($routes) ? $routes : ($request->routeIds ?? []); // ✅
            $chicks_order->isMultiDelivery  = $isMulti;
            $chicks_order->subTotal         = $request->subTotal;
            $chicks_order->totalAmount      = $request->totalAmount;
            $chicks_order->dueAmount        = $request->totalAmount;
            $chicks_order->discount         = $request->discount ?? 0;
            $chicks_order->discountType     = $request->discountType ?? 'flat';
            $chicks_order->fDiscount        = $request->fDiscount ?? 0;
            $chicks_order->vat              = $request->vat ?? 0;
            $chicks_order->invoiceDate      = $request->invoiceDate;
            $chicks_order->dueDate          = $request->dueDate;
            $chicks_order->note             = $request->note ?? null;
            $chicks_order->hNote            = $request->hNote ?? null;
            $chicks_order->deliveryAddress  = $deliveryAddress ?? null;
            // Tally
            $chicks_order->tallySessionId = $request->tallySessionId ?? null;
            $chicks_order->isTallyPosting = $request->boolean('isTallyPosting');
            $chicks_order->pOverRideBy      = $pOverride;
            $chicks_order->transportCost    = $request->transportCost ?? 0;
            $chicks_order->othersCost       = is_array($othersCost) ? $othersCost : []; // ✅ no json_encode
            $chicks_order->paymentType      = $request->paymentType ?? 'Cash';
            $chicks_order->paymentStatus    = 'DUE';
            $chicks_order->crBy             = auth()->id();
            $chicks_order->status           = 'pending';
            $chicks_order->save();

            // Save Chicks Details
            foreach ($request->input('chicks_details', []) as $detail) {
                $productId = $detail['productId'] ?? $detail['pid'] ?? null;
                if (!$productId) throw new \Exception("Product ID missing in chicks_details.");

                $product = Product::select('categoryId', 'subCategoryId', 'childCategoryId')->find($productId);
                if (!$product) throw new \Exception("Product not found for ID {$productId}");

                ChicksSalesDetail::create([
                    'chicksId'        => $chicks_order->id,
                    'pId'             => $productId,
                    'categoryId'      => $product->categoryId,
                    'subCategoryId'   => $product->subCategoryId,
                    'childCategoryId' => $product->childCategoryId,
                    'invoiceName'     => $detail['invoiceName'] ?? null,
                    'saleQty'         => (int)($detail['saleQty'] ?? 0),
                    'dQty'            => (int)($detail['saleQty'] ?? 0),
                    'zonePrice'       => (float)($detail['trPrice'] ?? 0),
                    'salePrice'       => (float)($detail['salePrice'] ?? 0),
                    'batchNo'         => $detail['batchNo'] ?? null,
                    'note'            => null,
                ]);
            }

            $assignmentSvc = new DeliveryAssignmentService();

            // ---------- Save mainDelivery ----------
            if ($request->filled('mainDelivery')) {
                $main = $request->mainDelivery;

                $mainDelivery = new DeliveryInfo();
                $mainDelivery->dealerId      = $request->dealerId ?? null;
                $mainDelivery->sectorId      = $request->salesPoint;
                $mainDelivery->saleId        = $chicks_order->id;
                $mainDelivery->routeId       = $main['route'] ?? null;
                $mainDelivery->recName       = $main['contactName'] ?? null;
                $mainDelivery->recPhone      = ($main['contactNumber'] ?? null) ?: null;
                $mainDelivery->dAddress      = $main['contactAddress'] ?? null;
                $mainDelivery->note          = $request->note ?? null;
                $mainDelivery->receiverType  = 'main';
                $mainDelivery->invoiceDate   = $request->invoiceDate;
                $mainDelivery->deliveryDate  = $request->invoiceDate;
                $mainDelivery->isOurEmployee = null;
                $mainDelivery->status        = 'pending';
                $mainDelivery->crBy          = auth()->id();

                // ✅ একই route + invoiceDate এ আগে ড্রাইভার/হেল্পার/ভেহিকল থাকলে অটো-কপি
                if (!empty($mainDelivery->routeId)) {
                    $src = $assignmentSvc->latestForRouteAndDate((int)$mainDelivery->routeId, $mainDelivery->invoiceDate);
                    $assignmentSvc->applyAssignmentIfAvailable($mainDelivery, $src);
                }

                $mainDelivery->save();
                $invoiceMap = collect($request->input('chicks_details', []))
                    ->mapWithKeys(function ($d) {
                        $pid   = $d['productId'] ?? $d['pid'] ?? null;
                        $batch = $d['batchNo'] ?? null;
                        return ["{$pid}|{$batch}" => ($d['invoiceName'] ?? null)];
                    });

                foreach (($main['remainingProducts'] ?? []) as $product) {
                    $pId     = $product['productId'] ?? $product['pid'] ?? null;
                    $batchNo = $product['batchNo'] ?? null;
                    $key     = "{$pId}|{$batchNo}";
                    DeliveryDetail::create([
                        'deliveryId'  => $mainDelivery->id,
                        'pId'         => $pId,
                        'invoiceName' => $invoiceMap[$key] ?? ($product['invoiceName'] ?? $product['productname'] ?? null),
                        'batchNo'     => $batchNo,
                        'sQty'        => (int)($product['remainingQty'] ?? $product['saleQty'] ?? 0),
                        'recQty'      => 0,
                        'dQty'        => null,
                        'note'        => null,
                    ]);
                }
            }

            // ---------- Save subDeliveries ----------
            $subs = $request->input('subDeliveries', []);
            if (is_array($subs) && !empty($subs)) {
                $isIndexed = array_keys($subs) === range(0, count($subs) - 1);
                foreach ($isIndexed ? $subs : [$subs] as $sub) {
                    $subDelivery = new DeliveryInfo();
                    $subDelivery->dealerId      = $request->dealerId ?? null;
                    $subDelivery->sectorId      = $request->salesPoint;
                    $subDelivery->saleId        = $chicks_order->id;
                    $subDelivery->routeId       = $sub['route'] ?? null;
                    $subDelivery->recName       = $sub['name'] ?? null;
                    $subDelivery->recPhone      = $sub['phone'] ?? null;
                    $subDelivery->dAddress      = $sub['address'] ?? null;
                    $subDelivery->receiverType  = 'sub';
                    $subDelivery->invoiceDate   = $request->invoiceDate;
                    $subDelivery->deliveryDate  = $request->invoiceDate;
                    $subDelivery->isOurEmployee = null;
                    $subDelivery->status        = 'pending';
                    $subDelivery->crBy          = auth()->id();

                    // ✅ একই route + invoiceDate এ আগে ড্রাইভার/হেল্পার/ভেহিকল থাকলে অটো-কপি
                    if (!empty($subDelivery->routeId)) {
                        $src = $assignmentSvc->latestForRouteAndDate((int)$subDelivery->routeId, $subDelivery->invoiceDate);
                        $assignmentSvc->applyAssignmentIfAvailable($subDelivery, $src);
                    }

                    $subDelivery->save();

                    foreach (($sub['products'] ?? []) as $product) {
                        $pId     = $product['productId'] ?? $product['pid'] ?? null;
                        $batchNo = $product['batchNo'] ?? null;
                        $key     = "{$pId}|{$batchNo}";

                        DeliveryDetail::create([
                            'deliveryId'  => $subDelivery->id,
                            'pId'         => $pId,
                            'invoiceName' => $invoiceMap[$key] ?? ($product['invoiceName'] ?? $product['productname'] ?? null),
                            'batchNo'     => $batchNo,
                            'sQty'        => (int)($product['quantity'] ?? 0),
                            'recQty'      => 0,
                            'dQty'        => null,
                            'note'        => null,
                        ]);
                    }
                }
            }

            DB::commit();

            return response()->json([
                'message'  => 'Chicks Order, Main & Sub Deliveries saved successfully (driver/helper/vehicle auto-applied if available).',
                'chicksId' => $chicks_order->id,
                'routeIds' => $routes,
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred', 500);
        }
    }

    public function update(ChicksSaleRequest $request, $id)
    {
        DB::beginTransaction();

        try {
            /* ========== 0) Safety checks ========== */
            // $order = ChicksSales::find($id);
            $order = ChicksSales::where('id', $id)
                ->lockForUpdate()
                ->first();
            if (!$order) return response()->json(['message' => 'Chicks Order not found'], 404);

            if (in_array(strtolower((string) $order->status), ['approved', 'delivered', 'declined'], true)) {
                DB::rollBack();
                return response()->json(['message' => 'Approved বা Delivered অর্ডার আপডেট করা যাবে না।'], 422);
            }

            $lockedDeliveries = DeliveryInfo::where('saleId', $id)
                ->whereIn('status', ['shipped', 'delivered'])
                ->exists();
            if ($lockedDeliveries) {
                DB::rollBack();

                return response()->json(['message' => 'এই সেলের একটি বা একাধিক ডেলিভারি Shipped/Delivered। অর্ডার আপডেট করা যাবে না।'], 422);
            }

            /* ========== helpers ========== */
            $fetchLatestAssignment = function (?int $routeId, ?string $invoiceDate): ?DeliveryInfo {
                if (!$routeId || !$invoiceDate) return null;
                return DeliveryInfo::where('routeId', $routeId)
                    ->whereDate('invoiceDate', $invoiceDate)
                    ->where(function ($q) {
                        $q->whereNotNull('driverId')
                            ->orWhereNotNull('helperId')
                            ->orWhereNotNull('vehicleId')
                            ->orWhereNotNull('outDriverInfo')
                            ->orWhereNotNull('isOurEmployee')
                            ->orWhereNotNull('isOutDriver'); // <-- fixed name
                    })
                    ->orderByDesc('updated_at')
                    ->first();
            };

            $clearAssignment = function (DeliveryInfo $t): void {
                $t->driverId      = null;
                $t->helperId      = null;
                $t->vehicleId     = null;
                $t->outDriverInfo = null;
                $t->isOurEmployee = null;
                $t->isOutDriver   = null;   // <-- fixed name
            };

            $overwriteAssignment = function (DeliveryInfo $t, DeliveryInfo $src): void {
                $t->driverId      = $src->driverId;
                $t->helperId      = $src->helperId;
                $t->vehicleId     = $src->vehicleId;
                $t->outDriverInfo = $src->outDriverInfo;
                $t->isOurEmployee = $src->isOurEmployee;
                $t->isOutDriver   = $src->isOutDriver; // <-- fixed name
            };

            /* ========== 1) Normalize inputs ========== */
            $dealerId    = $request->input('dealerId');
            $salesPoint  = $request->input('salesPoint');
            $invoiceDate = $request->input('invoiceDate');

            // ✅ Duplicate sale block on update:
            // same dealer + same sales point + same invoice date
            // but exclude current sale id
            if (!empty($dealerId) && !empty($salesPoint) && !empty($invoiceDate)) {

                $alreadyExists = ChicksSales::where('dealerId', $dealerId)
                    ->where('salesPointId', $salesPoint)
                    ->whereDate('invoiceDate', $invoiceDate)
                    ->whereIn('status', ['pending', 'approved'])
                    ->where('id', '!=', $id) // ✅ current updating sale বাদ
                    ->exists();

                if ($alreadyExists) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'এই ডিলার + এই সেলস পয়েন্টে এই তারিখে আগে থেকেই Pending/Approved Sale আছে। একই তথ্য দিয়ে Sale update করা যাবে না।'
                    ], 422);
                }
            }
            // ✅ Batch must match selected sales point/sector
            $stockValidationError = $this->validateChicksSaleBatchBySector(
                $salesPoint,
                (array) $request->input('chicks_details', [])
            );

            if ($stockValidationError) {
                DB::rollBack();
                return $stockValidationError;
            }
            $mainInput = (array) $request->input('mainDelivery', []);
            $othersCost = $request->input('othersCost', []);
            if (!is_array($othersCost)) $othersCost = array_filter([$othersCost]);

            // routeIds derive (main + subs)
            $routes = [];
            if ($request->filled('mainDelivery.route')) {
                $routes[] = (int) $request->input('mainDelivery.route');
            }
            $subsRaw = (array) $request->input('subDeliveries', []);
            $subsList = [];
            if (!empty($subsRaw)) {
                $subsList = is_assoc($subsRaw) ? [$subsRaw] : $subsRaw;
                foreach ($subsList as $sub) {
                    if (!empty($sub['route'])) $routes[] = (int) $sub['route'];
                }
            }
            $routes = array_values(array_unique(array_filter($routes, fn($v) => $v !== null)));
            $deliveryAddress = $mainInput['contactAddress'] ?? null;

            if (!$deliveryAddress) {
                $deliveryAddress = $order->deliveryAddress; // keep previous if nothing provided
            }
            /* ========== 2) Update order basics ========== */
            $order->fill([
                'dealerId'        => $dealerId,
                'saleCategoryId'  => 4,
                'salesPointId'    => $salesPoint,
                'companyId'       => 3,
                'saleType'        => $request->input('saleType'),
                'salesPerson'     => $request->input('salesPerson'),
                'commissionId'    => 0,
                'cZoneId'         => $request->input('cZoneId'),
                'routeIds'        => $routes, // JSON
                'isMultiDelivery' => filter_var($request->input('isMultiDelivery', false), FILTER_VALIDATE_BOOLEAN),
                'subTotal'        => $request->input('subTotal'),
                'totalAmount'     => $request->input('totalAmount'),
                'dueAmount'       => $request->input('totalAmount'),
                'discount'        => $request->input('discount', 0),
                'discountType'    => $request->input('discountType', 'flat'),
                'fDiscount'       => $request->input('fDiscount', 0),
                'vat'             => $request->input('vat', 0),
                'invoiceDate'     => $invoiceDate,
                'dueDate'         => $request->input('dueDate'),
                'note'            => $request->input('note'),
                'hNote'           => $request->input('hNote'),
                'pOverRideBy'     => $request->input('pOverRideBy'),
                'transportCost'   => $request->input('transportCost', 0),
                'othersCost'      => $othersCost,
                'paymentType'     => $request->input('paymentType', 'Cash'),
                'paymentStatus'   => $request->input('paymentStatus', 'DUE'),
                'status'          => 'pending',
                'deliveryAddress' => $deliveryAddress,
                // Tally
                'tallySessionId'  => $request->input('tallySessionId', null),
                'isTallyPosting'   => $request->boolean('isTallyPosting'),
            ])->save();

            /* =======================================================================
             * 3) SYNC ChicksSalesDetail (update/create, delete missing)
             * ======================================================================= */
            $incomingDetails = (array) $request->input('chicks_details', []);
            $existingRows = ChicksSalesDetail::where('chicksId', $order->id)->get();

            $existMap = [];
            foreach ($existingRows as $row) {
                $k = $row->pId . '|' . ($row->batchNo ?? '');
                $existMap[$k] = $row;
            }

            $keepKeys = [];
            $invNameByKey = [];

            foreach ($incomingDetails as $d) {
                $pId = $d['pId'] ?? $d['pid'] ?? $d['productId'] ?? null;
                if (!$pId) continue;

                $prod = Product::select('categoryId', 'subCategoryId', 'childCategoryId')->find($pId);
                if (!$prod) continue;

                $batch = trim((string)($d['batchNo'] ?? ''));
                $batch = ($batch === '') ? null : $batch;

                $saleQty   = (float)($d['saleQty'] ?? 0);
                $zonePrice = (float)($d['zonePrice'] ?? $d['trPrice'] ?? 0);
                $salePrice = (float)($d['salePrice'] ?? 0);
                $invoiceNm = $d['invoiceName'] ?? null;

                $key = $pId . '|' . ($batch ?? '');
                $keepKeys[] = $key;

                $payload = [
                    'chicksId'        => $order->id,
                    'pId'             => $pId,
                    'categoryId'      => $prod->categoryId,
                    'subCategoryId'   => $prod->subCategoryId,
                    'childCategoryId' => $prod->childCategoryId,
                    'invoiceName'     => $invoiceNm,
                    'saleQty'         => $saleQty,
                    'dQty'            => $saleQty,
                    'zonePrice'       => $zonePrice,
                    'salePrice'       => $salePrice,
                    'batchNo'         => $batch,
                    'settingId'       => null,
                    'note'            => $d['note'] ?? null,
                ];

                if (isset($existMap[$key])) {
                    $existMap[$key]->fill($payload)->save();
                } else {
                    ChicksSalesDetail::create($payload);
                }

                if ($invoiceNm) $invNameByKey[$key] = $invoiceNm;
            }

            foreach ($existingRows as $row) {
                $key = $row->pId . '|' . ($row->batchNo ?? '');
                if (!in_array($key, $keepKeys, true)) {
                    $row->delete();
                }
            }

            /* =======================================================================
             * 4) DeliveryInfo upsert + SYNC DeliveryDetail
             * ======================================================================= */

            // ---- 4.1 MAIN
            $mainInput = $request->input('mainDelivery', null);
            $mainInfo = null;
            $processedDeliveryIds = [];

            if ($mainInput) {
                $mainInfo = DeliveryInfo::where('saleId', $order->id)
                    ->where('receiverType', 'main')
                    ->first();

                $newRouteId   = $mainInput['route'] ?? null;
                $prevRouteId  = $mainInfo?->routeId;
                $routeChanged = (int)($prevRouteId ?? 0) !== (int)($newRouteId ?? 0);

                $mainPayload = [
                    'dealerId'     => $dealerId,
                    'sectorId'     => $salesPoint,
                    'saleId'       => $order->id,
                    'routeId'      => $newRouteId,
                    'recName'      => $mainInput['contactName'] ?? null,
                    'recPhone'     => $mainInput['contactNumber'] ?? null,
                    'dAddress'     => $mainInput['contactAddress'] ?? null,
                    'receiverType' => 'main',
                    'invoiceDate'  => $invoiceDate,
                    'deliveryDate' => $invoiceDate,
                    'status'       => 'pending',
                ];
                if (array_key_exists('driverId', $mainInput))      $mainPayload['driverId']      = $mainInput['driverId'];
                if (array_key_exists('helperId', $mainInput))      $mainPayload['helperId']      = $mainInput['helperId'];
                if (array_key_exists('vehicleId', $mainInput))     $mainPayload['vehicleId']     = $mainInput['vehicleId'];
                if (array_key_exists('outDriverInfo', $mainInput)) $mainPayload['outDriverInfo'] = $mainInput['outDriverInfo'];
                if (array_key_exists('isOurEmployee', $mainInput)) $mainPayload['isOurEmployee'] = $mainInput['isOurEmployee'];
                if (array_key_exists('isOutDriver', $mainInput))   $mainPayload['isOutDriver']   = $mainInput['isOutDriver']; // fixed

                if ($mainInfo) {
                    $mainInfo->fill($mainPayload)->save();
                } else {
                    $mainInfo = DeliveryInfo::create($mainPayload + ['crBy' => auth()->id()]);
                }
                $processedDeliveryIds[] = $mainInfo->id;

                // route change policy: clear then copy-from-same-date+route
                if (!empty($newRouteId) && $routeChanged) {
                    $clearAssignment($mainInfo);
                    $src = $fetchLatestAssignment((int)$newRouteId, $invoiceDate);
                    if ($src) {
                        $overwriteAssignment($mainInfo, $src);
                    }
                    $mainInfo->save();
                }

                // SYNC main delivery_details
                $incomingDD = (array) ($mainInput['remainingProducts'] ?? []);
                $existDD = DeliveryDetail::where('deliveryId', $mainInfo->id)->get();
                $existMapDD = [];
                foreach ($existDD as $row) {
                    $k = $row->pId . '|' . ($row->batchNo ?? '');
                    $existMapDD[$k] = $row;
                }
                $keepDD = [];

                foreach ($incomingDD as $prod) {
                    $pId = $prod['pId'] ?? $prod['productId'] ?? $prod['pid'] ?? null;
                    if (!$pId) continue;

                    $batch = trim((string)($prod['batchNo'] ?? ''));
                    $batch = ($batch === '') ? null : $batch;

                    $sQty = (int)($prod['remainingQty'] ?? $prod['sQty'] ?? $prod['saleQty'] ?? 0);
                    $key  = $pId . '|' . ($batch ?? '');
                    $keepDD[] = $key;

                    $payloadDD = [
                        'deliveryId'  => $mainInfo->id,
                        'pId'         => $pId,
                        'invoiceName' => $prod['invoiceName'] ?? ($invNameByKey[$key] ?? null),
                        'batchNo'     => $batch,
                        'sQty'        => $sQty,
                        'recQty'      => isset($existMapDD[$key]) ? $existMapDD[$key]->recQty : 0,
                        'dQty'        => null,
                        'note'        => $prod['note'] ?? null,
                    ];

                    if (isset($existMapDD[$key])) {
                        $existMapDD[$key]->fill($payloadDD)->save();
                    } else {
                        DeliveryDetail::create($payloadDD);
                    }
                }

                foreach ($existDD as $row) {
                    $key = $row->pId . '|' . ($row->batchNo ?? '');
                    if (!in_array($key, $keepDD, true)) {
                        $row->delete();
                    }
                }
            }

            // ===== wipe subs if not multi or not provided =====
            $hasSubsInRequest = !empty($subsList);
            $isMultiFlag = filter_var($request->input('isMultiDelivery', false), FILTER_VALIDATE_BOOLEAN);

            if (!$hasSubsInRequest || !$isMultiFlag) {
                $subIds = DeliveryInfo::where('saleId', $order->id)
                    ->where('receiverType', 'sub')
                    ->pluck('id');

                if ($subIds->isNotEmpty()) {
                    DeliveryDetail::whereIn('deliveryId', $subIds)->delete();
                    DeliveryInfo::whereIn('id', $subIds)->delete();
                }
            }

            // ---- 4.2 SUB (only if multi + provided)
            $hasSubsInRequest = !empty($subsList);
            $isMultiFlag = filter_var($request->input('isMultiDelivery', false), FILTER_VALIDATE_BOOLEAN);

            if ($hasSubsInRequest && $isMultiFlag) {
                foreach ($subsList as $sub) {
                    $subId = $sub['id'] ?? null;

                    $subInfo = null;
                    if (!empty($subId)) {
                        $subInfo = DeliveryInfo::where('id', $subId)
                            ->where('saleId', $order->id)
                            ->where('receiverType', 'sub')
                            ->first();
                    }

                    $newRouteId   = $sub['route'] ?? null;
                    $prevRouteId  = $subInfo?->routeId;
                    $routeChanged = (int)($prevRouteId ?? 0) !== (int)($newRouteId ?? 0);

                    $subPayload = [
                        'dealerId'     => $dealerId,
                        'sectorId'     => $salesPoint,
                        'saleId'       => $order->id,
                        'routeId'      => $newRouteId,
                        'recName'      => $sub['name'] ?? null,
                        'recPhone'     => $sub['phone'] ?? null,
                        'dAddress'     => $sub['address'] ?? null,
                        'receiverType' => 'sub',
                        'invoiceDate'  => $invoiceDate,
                        'deliveryDate' => $invoiceDate,
                        'status'       => 'pending',
                    ];
                    if (array_key_exists('driverId', $sub))      $subPayload['driverId']      = $sub['driverId'];
                    if (array_key_exists('helperId', $sub))      $subPayload['helperId']      = $sub['helperId'];
                    if (array_key_exists('vehicleId', $sub))     $subPayload['vehicleId']     = $sub['vehicleId'];
                    if (array_key_exists('outDriverInfo', $sub)) $subPayload['outDriverInfo'] = $sub['outDriverInfo'];
                    if (array_key_exists('isOurEmployee', $sub)) $subPayload['isOurEmployee'] = $sub['isOurEmployee'];
                    if (array_key_exists('isOutDriver', $sub))   $subPayload['isOutDriver']   = $sub['isOutDriver']; // fixed

                    if ($subInfo) {
                        $subInfo->fill($subPayload)->save();
                    } else {
                        $subInfo = DeliveryInfo::create($subPayload + ['crBy' => auth()->id()]);
                    }

                    // route change policy
                    if (!empty($newRouteId) && $routeChanged) {
                        $clearAssignment($subInfo);
                        $src = $fetchLatestAssignment((int)$newRouteId, $invoiceDate);
                        if ($src) {
                            $overwriteAssignment($subInfo, $src);
                        }
                        $subInfo->save();
                    }

                    $processedDeliveryIds[] = $subInfo->id;

                    // SYNC sub delivery_details
                    $incomingDD = (array) ($sub['products'] ?? []);
                    $existDD = DeliveryDetail::where('deliveryId', $subInfo->id)->get();
                    $existMapDD = [];
                    foreach ($existDD as $row) {
                        $k = $row->pId . '|' . ($row->batchNo ?? '');
                        $existMapDD[$k] = $row;
                    }
                    $keepDD = [];

                    foreach ($incomingDD as $prod) {
                        $pId = $prod['pId'] ?? $prod['productId'] ?? $prod['pid'] ?? null;
                        if (!$pId) continue;

                        $batch = trim((string)($prod['batchNo'] ?? ''));
                        $batch = ($batch === '') ? null : $batch;

                        $qty = (int)($prod['quantity'] ?? $prod['sQty'] ?? 0);
                        $key = $pId . '|' . ($batch ?? '');
                        $keepDD[] = $key;

                        $payloadDD = [
                            'deliveryId'  => $subInfo->id,
                            'pId'         => $pId,
                            'invoiceName' => $prod['invoiceName'] ?? ($invNameByKey[$key] ?? null),
                            'batchNo'     => $batch,
                            'sQty'        => $qty,
                            'recQty'      => isset($existMapDD[$key]) ? $existMapDD[$key]->recQty : 0,
                            'dQty'        => $qty,
                            'note'        => $prod['note'] ?? null,
                        ];

                        if (isset($existMapDD[$key])) {
                            $existMapDD[$key]->fill($payloadDD)->save();
                        } else {
                            DeliveryDetail::create($payloadDD);
                        }
                    }

                    foreach ($existDD as $row) {
                        $key = $row->pId . '|' . ($row->batchNo ?? '');
                        if (!in_array($key, $keepDD, true)) {
                            $row->delete();
                        }
                    }
                }
            }

            if (!empty($processedDeliveryIds)) {
                $allSaleDeliveryIds = DeliveryInfo::where('saleId', $order->id)->pluck('id')->all();
                $leftover = array_diff($allSaleDeliveryIds, $processedDeliveryIds);
                if (!empty($leftover)) {
                    DeliveryDetail::whereIn('deliveryId', $leftover)->delete();
                }
            }

            DB::commit();

            return response()->json([
                'message'  => 'Chicks Order & Deliveries synced (updated/created, missing deleted)',
                'chicksId' => $order->id,
                'routeIds' => $routes,
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred', 500);
        }
    }
    private function validateChicksSaleBatchBySector($salesPointId, array $details)
    {
        if (empty($salesPointId)) {
            return response()->json([
                'message' => 'Sales Point/Sector is required.'
            ], 422);
        }

        foreach ($details as $index => $detail) {
            $productId = $detail['productId']
                ?? $detail['pid']
                ?? $detail['pId']
                ?? null;

            $batchNo = trim((string)($detail['batchNo'] ?? ''));

            $saleQty = (float) (
                $detail['saleQty']
                ?? $detail['quantity']
                ?? $detail['sQty']
                ?? 0
            );

            if (empty($productId) || empty($batchNo)) {
                continue;
            }

            $stock = ChicksStock::where('sectorId', $salesPointId)
                ->where('productId', $productId)
                ->where('batchNo', $batchNo)
                ->whereIn('stockType', ['finalized', 'approx'])
                ->whereNull('deleted_at')
                ->orderByDesc('id')
                ->first();

            if (!$stock) {
                return response()->json([
                    'message' => "Batch mismatch: Product ID {$productId}, Batch {$batchNo} এই Sales Point/Sector ID {$salesPointId} এর stock-এ পাওয়া যায়নি। অন্য sector-এর batch দিয়ে sale করা যাবে না।",
                    'errors' => [
                        "chicks_details.{$index}.batchNo" => [
                            "Invalid batch for selected Sales Point/Sector."
                        ]
                    ]
                ], 422);
            }

            // if ((float)$stock->closing < $saleQty) {
            //     return response()->json([
            //         'message' => "Stock not enough: Product ID {$productId}, Batch {$batchNo}. Available {$stock->closing}, Required {$saleQty}.",
            //         'errors' => [
            //             "chicks_details.{$index}.saleQty" => [
            //                 "Sale quantity is greater than available stock."
            //             ]
            //         ]
            //     ], 422);
            // }
        }

        return null;
    }
    protected function copyAssignmentIfMissing(DeliveryInfo $info, ?string $date, ?DeliveryInfo $mainInfo = null): void
    {
        $cols = ['driverId', 'helperId', 'vehicleId'];

        // main → sub (same route)
        if ($mainInfo && $info->routeId && $mainInfo->routeId == $info->routeId) {
            foreach ($cols as $c) {
                if (empty($info->{$c}) && !empty($mainInfo->{$c})) {
                    $info->{$c} = $mainInfo->{$c};
                }
            }
        }

        if ($info->routeId && $date) {
            // self-sale, same date+route
            $peer = DeliveryInfo::where('routeId', $info->routeId)
                ->where('invoiceDate', $date)
                ->where(function ($q) use ($info) {
                    $q->where('saleId', $info->saleId);
                    if ($info->id) $q->where('id', '<>', $info->id);
                })
                ->orderByDesc('id')
                ->first();

            // না পেলে global (same date+route)
            if (!$peer) {
                $peer = DeliveryInfo::where('routeId', $info->routeId)
                    ->where('invoiceDate', $date)
                    ->orderByDesc('id')
                    ->first();
            }

            if ($peer) {
                foreach ($cols as $c) {
                    if (empty($info->{$c}) && !empty($peer->{$c})) {
                        $info->{$c} = $peer->{$c};
                    }
                }
            }
        }
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            $order = ChicksSales::find($id);
            if (!$order) {
                return response()->json(['message' => 'Chicks order not found.'], 404);
            }

            $status = strtolower((string) $order->status);

            // 1) Block if approved
            if ($status === 'approved') {
                return response()->json([
                    'message' => 'Approved order cannot be deleted.'
                ], 422);
            }

            // 2) Allow only pending / declined
            if (!in_array($status, ['pending', 'declined', 'decline'], true)) {
                return response()->json([
                    'message' => 'Only Pending or Declined orders can be deleted.'
                ], 422);
            }

            // 3) Check related deliveries; block if shipped/delivered
            $deliveries = DeliveryInfo::where('saleId', $id)->get();

            foreach ($deliveries as $d) {
                $dStatus = strtolower((string) $d->status);
                if (in_array($dStatus, ['shipped', 'delivered'], true)) {
                    return response()->json([
                        'message' => 'Cannot delete this order because one or more deliveries are Shipped or Delivered.'
                    ], 422);
                }
            }

            // 4) Delete related records: delivery details → delivery info → sale details → sale
            if ($deliveries->isNotEmpty()) {
                $deliveryIds = $deliveries->pluck('id');

                // Delete delivery details
                DeliveryDetail::whereIn('deliveryId', $deliveryIds)->delete();

                // Delete delivery info
                DeliveryInfo::whereIn('id', $deliveryIds)->delete();
            }

            // Delete chicks sale details
            ChicksSalesDetail::where('saleId', $id)->delete();

            // Delete the order
            $order->delete(); // Use ->forceDelete() if you want to permanently delete (bypassing soft delete)

            DB::commit();

            return response()->json([
                'message' => 'Chicks order and all related deliveries have been deleted successfully.'
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while deleting the chicks order.', 500);
        }
    }

    public function getChicksOrderList()
    {

        $orderList = ChicksSales::with(['dealer'])
            ->where('status', 'approved')
            ->select('id', 'chicksId', 'dealerId', 'invoiceDate')
            ->get();


        $orderList = $orderList->map(function ($order) {
            return [
                'id' => $order->id,
                'chicksId' => $order->chicksId,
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


    public function getChicksSaleShortSummary()
    {
        $today = Carbon::today()->toDateString();

        // One pass: (approved & today) OR (pending & any date)
        $rows = DB::table('view_chicks_sales_summary as v')
            ->select(
                'salesPointId',
                'salespointname',
                'pId',
                'productname',
                DB::raw('SUM("saleQty") AS "qty"')
            )
            ->where(function ($q) use ($today) {
                $q->where(function ($qa) use ($today) {
                    $qa->where('invoiceDate', '=', $today)
                        ->where('status', '=', 'approved');         // exact match -> indexable
                })->orWhere('status', '=', 'pending');              // all dates
            })
            ->groupBy('salesPointId', 'salespointname', 'pId', 'productname')
            ->orderBy('salespointname')
            ->orderBy('productname')
            ->get();

        // Build response shape
        $sectors = [];
        $grandTotal = 0.0;

        foreach ($rows as $r) {
            $sid  = (int) $r->salesPointId;
            if (!isset($sectors[$sid])) {
                $sectors[$sid] = [
                    'sectorId'       => $sid,
                    'sectorName'     => (string) $r->salespointname,
                    'totalQty'       => 0.0,
                    'productSummary' => ['data' => [], 'total' => 0.0],
                ];
            }

            $qty = (float) $r->qty;
            $sectors[$sid]['productSummary']['data'][] = [
                'pId'         => (int) $r->pId,
                'productName' => (string) $r->productname,
                'totalQty'    => $qty,
            ];
            $sectors[$sid]['totalQty'] += $qty;
            $sectors[$sid]['productSummary']['total'] += $qty;
            $grandTotal += $qty;
        }

        $sectorTotal = array_reduce($sectors, fn($t, $s) => $t + (float)$s['totalQty'], 0.0);

        return response()->json([
            'sectorSummary' => [
                'data'  => array_values($sectors),
                'total' => $sectorTotal,
            ],
            'grandTotal' => $grandTotal,
        ]);
    }

    public function statusUpdate(Request $request, $id)
    {
        DB::beginTransaction();
        try {
            // ✅ Validate input
            $request->validate([
                'status' => 'required|string|in:approved,pending,delivered,due,declined'
            ]);

            // ✅ Find chicks order
            $chicksSale = ChicksSales::with(['chicksDetails.product', 'dealer'])->find($id);
            if (!$chicksSale) {
                return response()->json(['message' => 'Chicks Sale not found'], 404);
            }

            // ✅ Prevent status change if already approved or delivered
            if (in_array($chicksSale->status, ['approved', 'delivered'])) {
                return response()->json([
                    'message' => 'Cannot change the status of an Approved or Delivered Chicks Sale.'
                ], 403);
            }
            $currentStatus = $chicksSale->status;
            $newStatus = $request->status;
            // approved / delivered হলে আর change করা যাবে না
            if (in_array($currentStatus, ['approved', 'delivered'])) {
                return response()->json([
                    'message' => 'Cannot change the status of an Approved or Delivered Chicks Sale.'
                ], 403);
            }

            // pending -> only approved or declined
            if ($currentStatus === 'pending' && !in_array($newStatus, ['approved', 'declined'])) {
                return response()->json([
                    'message' => 'Pending Chicks Sale can only be changed to approved or declined.'
                ], 422);
            }

            // declined -> cannot approve again
            if ($currentStatus === 'declined' && $newStatus === 'approved') {
                return response()->json([
                    'message' => 'Declined Chicks Sale cannot be approved again.'
                ], 422);
            }
            // declined -> optionally no further status change at all
            // এটা চাইলে uncomment করো
            /*
        if ($currentStatus === 'declined' && $newStatus !== 'declined') {
            return response()->json([
                'message' => 'Declined Chicks Sale status cannot be changed.'
            ], 422);
        }
        */
            // === If status is approved ===
            if ($newStatus === 'approved') {
                $invoiceDate = \Carbon\Carbon::parse($chicksSale->invoiceDate)->startOfDay();
                $today       = now()->startOfDay();
                $tomorrow    = now()->copy()->addDay()->startOfDay();

                // if (!($invoiceDate->equalTo($today) || $invoiceDate->equalTo($tomorrow))) {
                //     return response()->json([
                //         'message' => 'Chicks Sale can only be approved for today or tomorrow\'s invoice date.'
                //     ], 422);
                // }

                // 🟨 Linked booking থাকলে sold করো (যদি প্রযোজ্য হয়)
                if ($chicksSale->bookingId) {
                    $booking = \App\Models\ChicksBooking::find($chicksSale->bookingId);
                    if ($booking) {
                        $booking->status = 'sold';
                        $booking->save();
                    }
                }

                // approved ব্লকে (statusUpdate-এর ভিতরে)
                $this->chicksStockService->bulkDeductByBatch(
                    sectorId: (int)$chicksSale->salesPointId,
                    details: $chicksSale->chicksDetails->map(function ($d) {
                        return [
                            'productId' => (int)($d->pId ?? $d->productId),
                            'batchNo'   => (string)$d->batchNo,
                            'saleQty'   => (float)$d->saleQty,   // ✅ ensure saleQty is provided
                        ];
                    }),
                    trxDate: $chicksSale->invoiceDate,
                    opts: ['refId' => $chicksSale->id, 'chicksId' => $chicksSale->chicksId, 'refType' => 'ChicksSale', 'withLedger' => true]
                );


                // ========== Accounting (Credit/Debit) ==========
                $voucherNo     = $chicksSale->chicksId;
                $voucherType   = 'ChicksSalesOrder';
                $voucherDate   = $chicksSale->invoiceDate;
                $companyId     = (int)($chicksSale->companyId ?? 3);
                $chartOfHeadId = 523;

                $dealerHead  = AccountLedgerName::where(['partyId' => $chicksSale->dealerId, 'partyType' => 'D'])->first();
                $companyHead = AccountLedgerName::where(['id' => $chartOfHeadId])->first();

                // ✅ পুরনো ব্যালেন্স আগে ধরে রাখি (Advance হিসাবের জন্য)
                $oldBalance = $dealerHead ? (float)$dealerHead->chicksCurrentBalance : 0.0;

                if ($dealerHead && $companyHead) {
                    // Credit → Company
                    $this->accountCredit->setCreditData(
                        chartOfHeadId: $chartOfHeadId,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: 'Chicks order approved credit entry',
                        credit: $chicksSale->totalAmount,
                        trCategory: '2',
                    );

                    // Debit → Dealer
                    $this->accountDebit->setDebitData(
                        chartOfHeadId: $dealerHead->id,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: 'Chicks order approved debit entry',
                        debit: $chicksSale->totalAmount,
                        trCategory: '2'
                    );

                    // Ledger balance update (Sale যোগ হলো)
                    $dealerHead->update([
                        'chicksCurrentBalance' => $oldBalance + (float)$chicksSale->totalAmount
                    ]);
                    $companyHead->update([
                        'current_balance' => (float)$companyHead->current_balance + (float)$chicksSale->totalAmount
                    ]);
                }

                // ========== Invoice Payment Logic (Advance adjust) ==========
                // Advance = পুরনো ব্যালেন্স negative হলে তার absolute মান
                $advanceBalance = $oldBalance < 0 ? abs($oldBalance) : 0.0;

                if ($advanceBalance <= 0) {
                    // ➜ কোনো Advance নেই → পুরোটা Due
                    $invoiceStatus = 'Due';
                    $invoiceNote   = 'No advance, full due';
                    $paidAmount    = 0.0;
                    $dueAmount     = (float)$chicksSale->totalAmount;
                } else {
                    // ➜ Advance আছে → সে অনুযায়ী Paid/Partial
                    if ($advanceBalance >= (float)$chicksSale->totalAmount) {
                        $invoiceStatus = 'Paid';
                        $invoiceNote   = 'Covered by advance';
                        $paidAmount    = (float)$chicksSale->totalAmount;
                        $dueAmount     = 0.0;
                    } else {
                        $invoiceStatus = 'Partial';
                        $invoiceNote   = 'Partially covered by advance';
                        $paidAmount    = (float)$advanceBalance;
                        $dueAmount     = (float)$chicksSale->totalAmount - (float)$advanceBalance;
                    }
                }

                $this->invoicePayment->setPaymentInvoice(
                    paymentReceiveId: 0,
                    saleInvoiceId: $chicksSale->id,
                    dueAmount: $dueAmount,
                    paidAmount: $paidAmount,
                    paidDate: $chicksSale->invoiceDate,
                    note: $invoiceNote,
                    status: $invoiceStatus,
                    invoiceType: 2
                );

                $chicksSale->paymentStatus = $invoiceStatus;
                $chicksSale->dueAmount     = $dueAmount;

                // ===== NEW: Approve all deliveries for this sale =====
                // main + sub সব DeliveryInfo approve করে দিচ্ছি
                DeliveryInfo::where('saleId', $chicksSale->id)
                    ->update([
                        'status'       => 'approved',
                        'invoiceDate'  => $chicksSale->invoiceDate,  // চাইলে রাখো
                        'deliveryDate' => $chicksSale->invoiceDate,  // চাইলে রাখো
                        'updated_at'   => now(),
                    ]);
            }
            if ($newStatus === 'declined') {
                // ➤ Decline all related deliveries
                DeliveryInfo::where('saleId', $chicksSale->id)
                    ->update([
                        'status'     => 'declined',
                        'updated_at' => now(),
                    ]);
                // (Optional) You could also clear paymentStatus/dueAmount here if you want.
                $chicksSale->paymentStatus = "Declined";
                $chicksSale->dueAmount = 0;
            }
            // ✅ Save new status
            $chicksSale->status = $newStatus;
            $chicksSale->appBy  = auth()->id();
            $chicksSale->save();

            DB::commit();

            return response()->json([
                'message' => 'Chicks Sale status updated successfully',
                'data' => [
                    'id'            => $chicksSale->id,
                    'status'        => $chicksSale->status,
                    'paymentStatus' => $chicksSale->paymentStatus,
                    'dueAmount'     => $chicksSale->dueAmount,
                ]
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function getCReOrderList()
    {
        $today = Carbon::today();
        $oneWeekAgo = Carbon::today()->subDays(value: 7);

        $orderList = ChicksSales::with(['dealer', 'salesReturns' => function ($q) {
            $q->where('status', 'approved');
        }])
            ->where('status', 'approved')
            ->whereBetween('invoiceDate', [$oneWeekAgo, $today])
            ->select('id', 'chicksId', 'dealerId', 'invoiceDate')
            ->get();

        $orderList = $orderList->map(function ($order) {
            return [
                'id' => $order->id,
                'chicksId' => $order->chicksId,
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

    public function listAllPendingBySectorFast(Request $req, int $sectorId)
    {
        $from = $req->input('from'); // YYYY-MM-DD
        $to   = $req->input('to');   // YYYY-MM-DD

        // Sector meta (nice-to-have)
        $sector = DB::selectOne(
            'SELECT id, name, description FROM sectors WHERE id = :sid',
            ['sid' => $sectorId]
        );
        $sectorMeta = $sector
            ? ['id' => (int)$sector->id, 'name' => $sector->name, 'description' => $sector->description]
            : null;

        // Build dynamic filters
        $filters = ' WHERE cs."salesPointId"::bigint = :sid
                       AND cs.status = :st
                       AND cs.deleted_at IS NULL';
        $bind = ['sid' => $sectorId, 'st' => 'pending'];

        if ($from) {
            $filters .= ' AND cs."invoiceDate" >= :from';
            $bind['from'] = $from;
        }
        if ($to) {
            $filters .= ' AND cs."invoiceDate" <= :to';
            $bind['to']   = $to;
        }

        $sql = <<<SQL
        WITH rows AS (
          SELECT
            cs.id AS id,
            cs."invoiceDate" AS iDate,
            jsonb_build_object(
              'id', cs.id,
              'chicksId', cs."chicksId",
              'sector', jsonb_build_object('id', sp.id, 'name', sp.name),
              'invoiceDate', cs."invoiceDate",
              'dealerId', cs."dealerId",
              'dueDate', cs."dueDate",
              'status', cs."status",
              'chicks_details',
                COALESCE(
                  (
                    SELECT jsonb_agg(
                      jsonb_build_object(
                        'id', csd.id,
                        'chicks', jsonb_build_object('id', cs.id, 'chicksId', cs."chicksId"),
                        'product', jsonb_build_object(
                          'id', p.id,
                          'productName', p."productName",
                          'sizeOrWeight', p."sizeOrWeight",
                          'shortName', p."shortName"
                        ),
                        'category', CASE WHEN c.id IS NULL THEN NULL
                                         ELSE jsonb_build_object('id', c.id, 'name', c.name, 'companyId', c."companyId") END,
                        'subCategory', CASE WHEN ssc.id IS NULL THEN NULL
                                            ELSE jsonb_build_object('id', ssc.id, 'subCategoryName', ssc."subCategoryName") END,
                        'childCategory', jsonb_build_object('id', cc.id, 'childCategoryName', cc."childCategoryName"),
                        'invoiceName', csd."invoiceName",
                        -- boxQty = saleQty / sizeOrWeight (numeric safe, avoid div0)
                        'boxQty', (NULLIF(csd."saleQty", '0')::numeric / NULLIF(p."sizeOrWeight"::numeric, 0)),
                        'saleQty', csd."saleQty",
                        'dQty', csd."dQty",
                        'zonePrice', csd."zonePrice",
                        'salePrice', csd."salePrice",
                        'batchNo', csd."batchNo",
                        'note', csd."note"
                      )
                      ORDER BY csd.id
                    )
                    FROM chicks_sale_details csd
                    LEFT JOIN products        p   ON p.id  = csd."pId"::bigint
                    LEFT JOIN categories      c   ON c.id  = csd."categoryId"::bigint
                    LEFT JOIN sub_categories  ssc ON ssc.id = csd."subCategoryId"::bigint
                    LEFT JOIN child_categories cc ON cc.id  = csd."childCategoryId"::bigint
                    WHERE csd."chicksId" = cs.id
                  ),
                  '[]'::jsonb
                )
            ) AS item
          FROM chicks_sales cs
          LEFT JOIN sectors sp ON sp.id = cs."salesPointId"::bigint
          $filters
        )
        SELECT
          COALESCE(jsonb_agg(item ORDER BY iDate DESC, id DESC), '[]'::jsonb) AS items,
          COUNT(*) AS cnt
        FROM rows;
        SQL;

        $row = DB::selectOne($sql, $bind);

        // Decode items array
        $items = [];
        if ($row && isset($row->items)) {
            $items = is_string($row->items) ? json_decode($row->items, true) : (array)$row->items;
        }

        return response()->json([
            'sector' => $sectorMeta,
            'status' => 'pending',
            'count'  => (int)($row->cnt ?? count($items)),
            'items'  => $items, // ← প্রতিটি আইটেম আপনার exact JSON শেপে
        ], 200, [], JSON_UNESCAPED_UNICODE);
    }

    ////
    //  dealerId wise
    public function getChicksSalesOrdersData(Request $request)
    {

        $dealerId = $request->input('dealerId');


        $chicksOrders = ChicksSales::with(['chicksDetails', 'dealer'])
            ->select('id', 'chicksId', 'dealerId', 'totalAmount', 'dueAmount', 'invoiceDate', 'dueDate', 'status')
            ->whereIn('status', ['approved', 'delivered'])
            ->whereIn('paymentStatus', ['Partial', 'DUE'])
            ->when($dealerId, function ($query) use ($dealerId) {
                return $query->where('dealerId', $dealerId);
            })
            ->orderBy('id')
            ->get()
            ->map(function ($order) {

                $productNames = $order->chicksDetails->pluck('pId')->toArray();
                $concatenatedProductNames = Product::whereIn('id', $productNames)
                    ->pluck('productName')
                    ->join(', ');


                $dealerInfo = ($order->dealer->dealerCode ?? '') . ' ' . ($order->dealer->tradeName ?? '');

                return [
                    'id' => $order->id,
                    'chicksId' => $order->chicksId,
                    'totalAmount' => $order->totalAmount,
                    'dueAmount' => $order->dueAmount,
                    'dealer' => trim($dealerInfo),
                    'invoiceDate' => $order->invoiceDate,
                    'dueDate' => $order->dueDate,
                    'productNames' => $concatenatedProductNames,
                ];
            });

        return response()->json([
            'message' => 'Chicks orders fetched successfully',
            'data' => $chicksOrders,
        ]);
    }
    ////

    ///////////////////////////////////////////////
    private function batchGroupExpression(): string
{
    return <<<'SQL'
        UPPER(
            TRIM(SPLIT_PART("chicks_sale_details"."batchNo", '-', 2))
            || '-' ||
            TRIM(SPLIT_PART("chicks_sale_details"."batchNo", '-', 3))
        )
    SQL;
}

public function getBatchGroupList(Request $request)
{
    $userId = auth()->id();
    $canPass = $this->adminFilter($userId);

    $batchGroupExpression = $this->batchGroupExpression();

    $query = ChicksSalesDetail::query()
        ->whereNotNull('chicks_sale_details.batchNo')

        // Only valid batch numbers
        ->whereRaw(
            '"chicks_sale_details"."batchNo" ~ ?',
            ['^[^-]+-[^-]+-[^-]+-.+$']
        )

        // Exclude empty batch groups
        ->whereRaw(
            'TRIM(SPLIT_PART("chicks_sale_details"."batchNo", \'-\', 2)) <> ?',
            ['']
        )
        ->whereRaw(
            'TRIM(SPLIT_PART("chicks_sale_details"."batchNo", \'-\', 3)) <> ?',
            ['']
        )

        // Only existing, non-deleted sales orders
        ->whereHas('chicks');

    // Existing sector permission
    if (!$canPass) {
        $sectorIds = UserManagesSectors::where('userId', $userId)
            ->pluck('sectorId')
            ->toArray();

        if (empty($sectorIds)) {
            return response()->json([
                'message' => 'No sector access assigned.',
            ], 403);
        }

        $query->whereHas('chicks', function ($q) use ($sectorIds) {
            $q->whereIn('salesPointId', $sectorIds);
        });
    }

    // Get unique batch groups
    $batchGroups = $query
        ->selectRaw(
            $batchGroupExpression . ' AS "batchGroup"'
        )
        ->distinct()
        ->orderBy('batchGroup', 'asc')
        ->get()
        ->map(function ($item) {
            return [
                'label' => $item->batchGroup,
                'value' => $item->batchGroup,
            ];
        })
        ->values();

    return response()->json([
        'message' => 'Success!',
        'data'    => $batchGroups,
        'total'   => $batchGroups->count(),
    ]);
}

}
/** assoc array detector */
if (!function_exists('is_assoc')) {
    function is_assoc(array $arr): bool
    {
        if ($arr === []) return false;
        return array_keys($arr) !== range(0, count($arr) - 1);
    }
}
