<?php

namespace App\Services\DashboardReports;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ChicksSalesDashboardReportService
{
    private const CHICKS_PAYMENT_FOR_ID = 2; // paymentFor=2 means Chicks

    public function index(array $request): array
    {
        $f = $this->filters($request);

        $salesPoints = $this->salesPointInfos($f['pointIds']);

        $bucket = [];

        foreach ($this->productionRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'production', [
                'count' => (int) $r->count,
                'qty'   => $this->num($r->qty),
            ]);
        }

        foreach ($this->ledgerRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'ledger', [
                'count'          => (int) $r->count,
                'qty'            => $this->num($r->qty),
                'closingBalance' => $this->num($r->closing_balance),
            ]);
        }

        foreach ($this->stockRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'stock', [
                'count'   => (int) $r->count,
                'closing' => $this->num($r->closing),
            ]);
        }

        foreach ($this->adjustmentRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'adjustment', [
                'count'      => (int) $r->count,
                'initialQty' => $this->num($r->initial_qty),
                'adjQty'     => $this->num($r->adj_qty),
                'finalQty'   => $this->num($r->final_qty),
            ]);
        }

        foreach ($this->bookingRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'booking', [
                'count'       => (int) $r->count,
                'qty'         => $this->num($r->qty),
                'amount'      => $this->num($r->amount),
                'dealerCount' => (int) $r->dealer_count,
            ]);
        }

        foreach ($this->orderRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'order', [
                'count'       => (int) $r->count,
                'qty'         => $this->num($r->qty),
                'amount'      => $this->num($r->amount),
                'dealerCount' => (int) $r->dealer_count,
            ]);
        }

        foreach ($this->returnRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'return', [
                'count'       => (int) $r->count,
                'qty'         => $this->num($r->qty),
                'amount'      => $this->num($r->amount),
                'dealerCount' => (int) $r->dealer_count,
            ]);
        }

        foreach ($this->deliveryRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'distribution', [
                'count'        => (int) $r->count,
                'saleCount'    => (int) $r->sale_count,
                'dealerCount'  => (int) $r->dealer_count,
                'routeCount'   => (int) $r->route_count,
                'vehicleCount' => (int) $r->vehicle_count,
                'scheduledQty' => $this->num($r->scheduled_qty),
                'deliveredQty' => $this->num($r->delivered_qty),
                'receivedQty'  => $this->num($r->received_qty),
                'pendingQty'   => $this->num($r->pending_qty),
            ]);
        }

        foreach ($this->paymentReceiveRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'paymentReceive', [
                'count'       => (int) $r->count,
                'amount'      => $this->num($r->amount),
                'dealerCount' => (int) $r->dealer_count,
            ]);
        }

        foreach ($this->dealerRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'dealers', [
                'activeDealerCount' => (int) $r->active_dealer_count,
                'currentBalance'    => $this->num($r->current_balance),
            ]);
        }

        $dateWiseData = $this->fillDateRange($bucket, $f);
        $summary      = $this->summary($dateWiseData);

        $productWise         = $f['withBreakdowns'] ? $this->productWiseRows($f) : [];
        $dealerWise          = $f['withBreakdowns'] ? $this->dealerWiseRows($f) : [];
        $salesPersonWise     = $f['withBreakdowns'] ? $this->salesPersonWiseRows($f) : [];
        $salesPointWise      = $f['withBreakdowns'] ? $this->salesPointWiseRows($f) : [];
        $deliveryProductWise = $f['withBreakdowns'] ? $this->deliveryProductWiseRows($f) : [];
        $deliveryRouteWise   = $f['withBreakdowns'] ? $this->deliveryRouteWiseRows($f) : [];

        // Top performers
        $topSalesPersons = $this->topSalesPersons($salesPersonWise, 10);
        $topDealers      = $this->topDealers($dealerWise, 10);
        $highestDueDealers = $this->highestDueDealers($dealerWise, 10);

        // Recent activities
        $last10Sales    = $this->last10Sales($f);
        $last10Payments = $this->last10Payments($f);
        return [
            'filters' => [
                'startDate'            => $f['start'],
                'endDate'              => $f['end'],
                'start_date'           => $f['start'],
                'end_date'             => $f['end'],

                'sectorIds'            => $f['sectorIds'],
                'salesPointIds'        => $f['salesPointIds'],
                'pointIds'             => $f['pointIds'],

                'salesPoints'          => $salesPoints,
                'salesPointNames'      => collect($salesPoints)->pluck('name')->implode(', '),

                'dealerIds'            => $f['dealerIds'],
                'productIds'           => $f['productIds'],
                'companyIds'           => $f['companyIds'],
                'saleCategoryIds'      => $f['saleCategoryIds'],
                'categoryIds'          => $f['categoryIds'],
                'subCategoryIds'       => $f['subCategoryIds'],
                'childCategoryIds'     => $f['childCategoryIds'],

                'routeIds'             => $f['routeIds'],
                'driverIds'            => $f['driverIds'],
                'vehicleIds'           => $f['vehicleIds'],
                'deliveryStatus'       => $f['deliveryStatus'],

                'normalStatus'         => $f['normalStatus'],
                'paymentReceiveStatus' => $f['paymentReceiveStatus'],

                'invoiceType'          => $f['invoiceType'],
                'paymentFor'           => $f['paymentFor'],

                'groupBy'              => $f['groupBy'],
                'withBreakdowns'       => $f['withBreakdowns'],
            ],

            'chicksSales' => [
                'cards'            => $this->chicksSalesCards($summary),
                'financialSummary' => $this->chicksSalesFinancialSummary($summary),
            ],

            'chicksStockMovement' => [
                'cards' => $this->chicksStockMovementCards($summary),
                'chart' => $this->chicksStockMovementChart($dateWiseData),
                'table' => $dateWiseData,
            ],

            'chicksDistribution' => [
                'cards'       => $this->chicksDistributionCards($summary),
                'chart'       => $this->chicksDistributionChart($dateWiseData),
                'productWise' => $deliveryProductWise,
                'routeWise'   => $deliveryRouteWise,
            ],

            'dateWiseSales' => [
                'chart' => $this->dateWiseSalesChart($dateWiseData),
                'table' => $dateWiseData,
            ],

            'productSalesSummary' => [
                'chart' => $this->productSalesChart($productWise),
                'table' => $productWise,
            ],

            'dealerSalesSummary' => [
                'table' => $dealerWise,
            ],

            'salesPersonPerformance' => [
                'table' => $salesPersonWise,
            ],

            'salesPointPerformance' => [
                'chart' => $this->salesPointSalesChart($salesPointWise),
                'table' => $salesPointWise,
            ],

            'topPerformers' => [
                'topSalesPersons' => $topSalesPersons,
                'topDealers'      => $topDealers,
                'highestDueDealers' => $highestDueDealers,
            ],

            'recentActivities' => [
                'last10Sales'    => $last10Sales,
                'last10Payments' => $last10Payments,
            ],


            'breakdowns' => [
                'productWise'         => $productWise,
                'dealerWise'          => $dealerWise,
                'salesPersonWise'     => $salesPersonWise,
                'salesPointWise'      => $salesPointWise,
                'deliveryProductWise' => $deliveryProductWise,
                'deliveryRouteWise'   => $deliveryRouteWise,

                'topSalesPersons'     => $topSalesPersons,
                'topDealers'          => $topDealers,
                'highestDueDealers'   => $highestDueDealers,
            ],

            'summary' => $summary,
            'data'    => $dateWiseData,
        ];
    }

    private function chicksSalesCards(array $summary): array
    {
        return [
            [
                'key'   => 'orderQty',
                'label' => 'Order Qty',
                'value' => $this->num($summary['orderQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'orderAmount',
                'label' => 'Order Amount',
                'value' => $this->num($summary['orderAmount'] ?? 0),
            ],
            [
                'key'   => 'returnQty',
                'label' => 'Return Qty',
                'value' => $this->num($summary['returnQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'returnAmount',
                'label' => 'Return Amount',
                'value' => $this->num($summary['returnAmount'] ?? 0),
            ],
            [
                'key'   => 'netSalesQty',
                'label' => 'Net Sales Qty',
                'value' => $this->num($summary['netSalesQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'netSalesAmount',
                'label' => 'Net Sales Amount',
                'value' => $this->num($summary['netSalesAmount'] ?? 0),
            ],
            [
                'key'   => 'paymentReceiveAmount',
                'label' => 'Payment Receive',
                'value' => $this->num($summary['paymentReceiveAmount'] ?? 0),
            ],
            [
                'key'   => 'dueAgainstPeriod',
                'label' => 'Due Against Period',
                'value' => $this->num(($summary['netSalesAmount'] ?? 0) - ($summary['paymentReceiveAmount'] ?? 0)),
            ],
        ];
    }

    private function chicksSalesFinancialSummary(array $summary): array
    {
        $netSalesAmount = $this->num($summary['netSalesAmount'] ?? 0);
        $paymentReceive = $this->num($summary['paymentReceiveAmount'] ?? 0);
        $dueAmount      = $this->num($netSalesAmount - $paymentReceive);

        return [
            'orderQty'             => $this->num($summary['orderQty'] ?? 0),
            'returnQty'            => $this->num($summary['returnQty'] ?? 0),
            'netSalesQty'          => $this->num($summary['netSalesQty'] ?? 0),

            'orderAmount'          => $this->num($summary['orderAmount'] ?? 0),
            'returnAmount'         => $this->num($summary['returnAmount'] ?? 0),
            'netSalesAmount'       => $netSalesAmount,
            'paymentReceiveAmount' => $paymentReceive,
            'dueAgainstPeriod'     => $dueAmount,

            'chart' => [
                ['label' => 'Order Amount', 'value' => $this->num($summary['orderAmount'] ?? 0)],
                ['label' => 'Return Amount', 'value' => $this->num($summary['returnAmount'] ?? 0)],
                ['label' => 'Net Sales Amount', 'value' => $netSalesAmount],
                ['label' => 'Payment Receive', 'value' => $paymentReceive],
                ['label' => 'Due Against Period', 'value' => $dueAmount],
            ],
        ];
    }

    private function chicksStockMovementCards(array $summary): array
    {
        return [
            [
                'key'   => 'productionQty',
                'label' => 'Production Qty',
                'value' => $this->num($summary['productionQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'stockClosing',
                'label' => 'Stock Closing',
                'value' => $this->num($summary['stockClosing'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'bookingQty',
                'label' => 'Booking Qty',
                'value' => $this->num($summary['bookingQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'orderQty',
                'label' => 'Sales Qty',
                'value' => $this->num($summary['orderQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'returnQty',
                'label' => 'Return Qty',
                'value' => $this->num($summary['returnQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'netSalesQty',
                'label' => 'Net Sales Qty',
                'value' => $this->num($summary['netSalesQty'] ?? 0),
                'unit'  => 'Piece',
            ],
        ];
    }

    private function chicksDistributionCards(array $summary): array
    {
        return [
            [
                'key'   => 'deliveryCount',
                'label' => 'Delivery Count',
                'value' => $this->num($summary['deliveryCount'] ?? 0),
            ],
            [
                'key'   => 'scheduledDeliveryQty',
                'label' => 'Scheduled Qty',
                'value' => $this->num($summary['scheduledDeliveryQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'deliveredQty',
                'label' => 'Delivered Qty',
                'value' => $this->num($summary['deliveredQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'receivedDeliveryQty',
                'label' => 'Received Qty',
                'value' => $this->num($summary['receivedDeliveryQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'pendingDeliveryQty',
                'label' => 'Pending Qty',
                'value' => $this->num($summary['pendingDeliveryQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'deliveryDealerCount',
                'label' => 'Delivery Dealers',
                'value' => $this->num($summary['deliveryDealerCount'] ?? 0),
            ],
        ];
    }

    private function chicksStockMovementChart(array $dateWiseData): array
    {
        return collect($dateWiseData)
            ->map(fn ($row) => [
                'label'         => $row['date'],
                'productionQty' => $this->num($row['production']['qty'] ?? 0),
                'bookingQty'    => $this->num($row['booking']['qty'] ?? 0),
                'salesQty'      => $this->num($row['order']['qty'] ?? 0),
                'returnQty'     => $this->num($row['return']['qty'] ?? 0),
                'netSalesQty'   => $this->num(($row['order']['qty'] ?? 0) - ($row['return']['qty'] ?? 0)),
                'stockClosing'  => $this->num($row['stock']['closing'] ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function chicksDistributionChart(array $dateWiseData): array
    {
        return collect($dateWiseData)
            ->map(fn ($row) => [
                'label'        => $row['date'],
                'scheduledQty' => $this->num($row['distribution']['scheduledQty'] ?? 0),
                'deliveredQty' => $this->num($row['distribution']['deliveredQty'] ?? 0),
                'receivedQty'  => $this->num($row['distribution']['receivedQty'] ?? 0),
                'pendingQty'   => $this->num($row['distribution']['pendingQty'] ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function dateWiseSalesChart(array $dateWiseData): array
    {
        return collect($dateWiseData)
            ->map(fn ($row) => [
                'label'                => $row['date'],
                'orderQty'             => $this->num($row['order']['qty'] ?? 0),
                'orderAmount'          => $this->num($row['order']['amount'] ?? 0),
                'returnQty'            => $this->num($row['return']['qty'] ?? 0),
                'returnAmount'         => $this->num($row['return']['amount'] ?? 0),
                'netSalesQty'          => $this->num(($row['order']['qty'] ?? 0) - ($row['return']['qty'] ?? 0)),
                'netSalesAmount'       => $this->num(($row['order']['amount'] ?? 0) - ($row['return']['amount'] ?? 0)),
                'paymentReceiveAmount' => $this->num($row['paymentReceive']['amount'] ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function productSalesChart(array $productWise): array
    {
        return collect($productWise)
            ->map(fn ($row) => [
                'label'     => $row['productName'] ?? $row['productname'] ?? 'N/A',
                'orderQty'  => $this->num($row['orderQty'] ?? 0),
                'returnQty' => $this->num($row['returnQty'] ?? 0),
                'netQty'    => $this->num($row['netQty'] ?? 0),
                'netAmount' => $this->num($row['netAmount'] ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function salesPointSalesChart(array $salesPointWise): array
    {
        return collect($salesPointWise)
            ->map(fn ($row) => [
                'label'       => $row['salesPointName'] ?? 'N/A',
                'orderQty'    => $this->num($row['orderQty'] ?? 0),
                'orderAmount' => $this->num($row['orderAmount'] ?? 0),
                'orderCount'  => (int) ($row['orderCount'] ?? 0),
                'dealerCount' => (int) ($row['dealerCount'] ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function productWiseRows(array $f): array
    {
        $qty       = $this->sqlNum('o."saleQty"');
        $salePrice = $this->sqlNum('o."salePrice"');

        $orders = DB::table('view_chicks_sales_summary as o')
            ->selectRaw('o."pId" as product_id')
            ->selectRaw('MAX(o.productname) as product_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.pId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']))
            ->groupBy('o.pId')
            ->get()
            ->keyBy('product_id');

        $rQty       = $this->sqlNum('r."rQty"');
        $absRQty    = "ABS({$rQty})";
        $rSalePrice = $this->sqlNum('r."salePrice"');

        $returns = DB::table('view_chicks_sale_return as r')
            ->leftJoin('products as pfilter', 'pfilter.id', '=', 'r.productId')
            ->selectRaw('r."productId" as product_id')
            ->selectRaw('MAX(r."productName") as product_name')
            ->selectRaw("COALESCE(SUM({$absRQty}), 0) as return_qty")
            ->selectRaw("COALESCE(SUM({$absRQty} * {$rSalePrice}), 0) as return_amount")
            ->whereBetween(DB::raw('r."returnDate"::date'), [$f['start'], $f['end']])
            ->whereIn('r.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('r.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('r.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('r.productId', $f['productIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('pfilter.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('pfilter.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('pfilter.childCategoryId', $f['childCategoryIds']))
            ->groupBy('r.productId')
            ->get()
            ->keyBy('product_id');

        $productIds = $orders->keys()
            ->merge($returns->keys())
            ->unique()
            ->values();

        return $productIds->map(function ($productId) use ($orders, $returns) {
            $row = $orders[$productId] ?? null;
            $ret = $returns[$productId] ?? null;

            $orderQty     = $this->num($row->order_qty ?? 0);
            $orderAmount  = $this->num($row->order_amount ?? 0);
            $returnQty    = $this->num($ret->return_qty ?? 0);
            $returnAmount = $this->num($ret->return_amount ?? 0);

            $productName = $row->product_name ?? $ret->product_name ?? 'N/A';

            return [
                'productId'    => (int) $productId,
                'productName'  => $productName,
                'productname'  => $productName,

                'orderQty'     => $orderQty,
                'orderAmount'  => $orderAmount,

                'returnQty'    => $returnQty,
                'returnAmount' => $returnAmount,

                'netQty'       => $this->num($orderQty - $returnQty),
                'netAmount'    => $this->num($orderAmount - $returnAmount),
            ];
        })->values()->toArray();
    }

    private function dealerWiseRows(array $f): array
    {
        $qty       = $this->sqlNum('o."saleQty"');
        $salePrice = $this->sqlNum('o."salePrice"');

        $orders = DB::table('view_chicks_sales_summary as o')
            ->selectRaw('o."dealerId" as dealer_id')
            ->selectRaw('MAX(o.dealername) as dealer_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.id) as order_count')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.pId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']))
            ->groupBy('o.dealerId')
            ->get()
            ->keyBy('dealer_id');

        $rQty       = $this->sqlNum('r."rQty"');
        $absRQty    = "ABS({$rQty})";
        $rSalePrice = $this->sqlNum('r."salePrice"');

        $returns = DB::table('view_chicks_sale_return as r')
            ->selectRaw('r."dealerId" as dealer_id')
            ->selectRaw('MAX(r.dealername) as dealer_name')
            ->selectRaw("COALESCE(SUM({$absRQty}), 0) as return_qty")
            ->selectRaw("COALESCE(SUM({$absRQty} * {$rSalePrice}), 0) as return_amount")
            ->whereBetween(DB::raw('r."returnDate"::date'), [$f['start'], $f['end']])
            ->whereIn('r.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('r.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('r.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('r.productId', $f['productIds']))
            ->groupBy('r.dealerId')
            ->get()
            ->keyBy('dealer_id');

        $amount = $this->sqlNum('p.amount');

        $payments = DB::table('view_payment_receive_infos as p')
            ->selectRaw('p."chartOfHeadId" as dealer_id')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as payment_amount")
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['pointIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $this->dealerIdsByPointQuery($f)))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->whereIn('p.paymentFor', $f['paymentFor'])
            ->groupBy('p.chartOfHeadId')
            ->get()
            ->keyBy('dealer_id');

        $dealerIds = $orders->keys()
            ->merge($returns->keys())
            ->merge($payments->keys())
            ->unique()
            ->values();

        return $dealerIds->map(function ($dealerId) use ($orders, $returns, $payments) {
            $row = $orders[$dealerId] ?? null;
            $ret = $returns[$dealerId] ?? null;
            $pay = $payments[$dealerId] ?? null;

            $orderQty      = $this->num($row->order_qty ?? 0);
            $orderAmount   = $this->num($row->order_amount ?? 0);
            $orderCount    = (int) ($row->order_count ?? 0);
            $returnQty     = $this->num($ret->return_qty ?? 0);
            $returnAmount  = $this->num($ret->return_amount ?? 0);
            $netQty        = $this->num($orderQty - $returnQty);
            $netAmount     = $this->num($orderAmount - $returnAmount);
            $paymentAmount = $this->num($pay->payment_amount ?? 0);

            return [
                'dealerId'             => (int) $dealerId,
                'dealerName'           => $row->dealer_name ?? $ret->dealer_name ?? 'N/A',
                'orderCount'           => $orderCount,

                'orderQty'             => $orderQty,
                'orderAmount'          => $orderAmount,

                'returnQty'            => $returnQty,
                'returnAmount'         => $returnAmount,

                'netQty'               => $netQty,
                'netAmount'            => $netAmount,

                'paymentReceiveAmount' => $paymentAmount,
                'dueAgainstThisPeriod' => $this->num($netAmount - $paymentAmount),
            ];
        })->values()->toArray();
    }

    private function salesPersonWiseRows(array $f): array
    {
        $qty       = $this->sqlNum('o."saleQty"');
        $salePrice = $this->sqlNum('o."salePrice"');

        return DB::table('view_chicks_sales_summary as o')
            ->selectRaw('o."salesPerson" as sales_person')
            ->selectRaw('MAX(o.spname) as sales_person_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.id) as order_count')
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.pId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']))
            ->whereRaw('NULLIF(TRIM(o."salesPerson"::text), \'\') IS NOT NULL')
            ->groupBy(DB::raw('o."salesPerson"'))
            ->orderByDesc(DB::raw("COALESCE(SUM({$qty} * {$salePrice}), 0)"))
            ->get()
            ->map(fn ($row) => [
                'salesPerson'     => $row->sales_person,
                'salesPersonName' => $row->sales_person_name ?? $row->sales_person,
                'orderCount'      => (int) $row->order_count,
                'dealerCount'     => (int) $row->dealer_count,
                'orderQty'        => $this->num($row->order_qty),
                'orderAmount'     => $this->num($row->order_amount),
            ])
            ->values()
            ->toArray();
    }

    private function salesPointWiseRows(array $f): array
    {
        $qty       = $this->sqlNum('o."saleQty"');
        $salePrice = $this->sqlNum('o."salePrice"');

        return DB::table('view_chicks_sales_summary as o')
            ->selectRaw('o."salesPointId" as sales_point_id')
            ->selectRaw('MAX(o.salespointname) as sales_point_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.id) as order_count')
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.pId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']))
            ->whereNotNull('o.salesPointId')
            ->groupBy('o.salesPointId')
            ->get()
            ->map(fn ($row) => [
                'salesPointId'   => (int) $row->sales_point_id,
                'salesPointName' => $row->sales_point_name,
                'orderCount'     => (int) $row->order_count,
                'dealerCount'    => (int) $row->dealer_count,
                'orderQty'       => $this->num($row->order_qty),
                'orderAmount'    => $this->num($row->order_amount),
            ])
            ->values()
            ->toArray();
    }

    private function deliveryProductWiseRows(array $f): array
    {
        $sQty   = $this->sqlNum('d."sQty"');
        $dQty   = $this->sqlNum('d."dQty"');
        $recQty = $this->sqlNum('d."recQty"');

        return DB::table('view_chicks_deliveries as d')
            ->selectRaw('d."pId" as product_id')
            ->selectRaw('MAX(d."productName") as product_name')
            ->selectRaw('COUNT(DISTINCT d.id) as delivery_count')
            ->selectRaw("COALESCE(SUM({$sQty}), 0) as scheduled_qty")
            ->selectRaw("COALESCE(SUM({$dQty}), 0) as delivered_qty")
            ->selectRaw("COALESCE(SUM({$recQty}), 0) as received_qty")
            ->selectRaw("GREATEST(COALESCE(SUM({$sQty}), 0) - COALESCE(SUM({$dQty}), 0), 0) as pending_qty")
            ->whereBetween(DB::raw('d."deliveryDate"::date'), [$f['start'], $f['end']])
            ->when($f['deliveryStatus'], fn ($q) => $q->whereIn('d.status', $f['deliveryStatus']))
            ->when($f['pointIds'], fn ($q) => $q->whereIn(DB::raw('d."sectorId"'), $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn(DB::raw('d."dealerId"'), $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn(DB::raw('d."pId"'), $f['productIds']))
            ->when($f['routeIds'], fn ($q) => $q->whereIn(DB::raw('d."routeId"'), $f['routeIds']))
            ->when($f['driverIds'], fn ($q) => $q->whereIn(DB::raw('d."driverId"'), $f['driverIds']))
            ->when($f['vehicleIds'], fn ($q) => $q->whereIn(DB::raw('d."vehicleId"'), $f['vehicleIds']))
            ->whereRaw('d."pId" IS NOT NULL')
            ->groupBy(DB::raw('d."pId"'))
            ->orderByDesc(DB::raw("COALESCE(SUM({$dQty}), 0)"))
            ->get()
            ->map(fn ($row) => [
                'productId'     => (int) $row->product_id,
                'productName'   => $row->product_name ?? 'N/A',
                'deliveryCount' => (int) $row->delivery_count,
                'scheduledQty'  => $this->num($row->scheduled_qty),
                'deliveredQty'  => $this->num($row->delivered_qty),
                'receivedQty'   => $this->num($row->received_qty),
                'pendingQty'    => $this->num($row->pending_qty),
            ])
            ->values()
            ->toArray();
    }

    private function deliveryRouteWiseRows(array $f): array
    {
        $sQty   = $this->sqlNum('d."sQty"');
        $dQty   = $this->sqlNum('d."dQty"');
        $recQty = $this->sqlNum('d."recQty"');

        return DB::table('view_chicks_deliveries as d')
            ->selectRaw('d."routeId" as route_id')
            // ->selectRaw('MAX(d."routeName") as route_name')
            ->selectRaw('MAX(d.routename) as route_name')
            ->selectRaw('COUNT(DISTINCT d.id) as delivery_count')
            ->selectRaw('COUNT(DISTINCT d."dealerId") as dealer_count')
            ->selectRaw("COALESCE(SUM({$sQty}), 0) as scheduled_qty")
            ->selectRaw("COALESCE(SUM({$dQty}), 0) as delivered_qty")
            ->selectRaw("COALESCE(SUM({$recQty}), 0) as received_qty")
            ->selectRaw("GREATEST(COALESCE(SUM({$sQty}), 0) - COALESCE(SUM({$dQty}), 0), 0) as pending_qty")
            ->whereBetween(DB::raw('d."deliveryDate"::date'), [$f['start'], $f['end']])
            ->when($f['deliveryStatus'], fn ($q) => $q->whereIn('d.status', $f['deliveryStatus']))
            ->when($f['pointIds'], fn ($q) => $q->whereIn(DB::raw('d."sectorId"'), $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn(DB::raw('d."dealerId"'), $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn(DB::raw('d."pId"'), $f['productIds']))
            ->when($f['routeIds'], fn ($q) => $q->whereIn(DB::raw('d."routeId"'), $f['routeIds']))
            ->when($f['driverIds'], fn ($q) => $q->whereIn(DB::raw('d."driverId"'), $f['driverIds']))
            ->when($f['vehicleIds'], fn ($q) => $q->whereIn(DB::raw('d."vehicleId"'), $f['vehicleIds']))
            ->whereRaw('d."routeId" IS NOT NULL')
            ->groupBy(DB::raw('d."routeId"'))
            ->orderByDesc(DB::raw("COALESCE(SUM({$dQty}), 0)"))
            ->get()
            ->map(fn ($row) => [
                'routeId'       => (int) $row->route_id,
                'routeName'     => $row->route_name ?? 'N/A',
                'deliveryCount' => (int) $row->delivery_count,
                'dealerCount'   => (int) $row->dealer_count,
                'scheduledQty'  => $this->num($row->scheduled_qty),
                'deliveredQty'  => $this->num($row->delivered_qty),
                'receivedQty'   => $this->num($row->received_qty),
                'pendingQty'    => $this->num($row->pending_qty),
            ])
            ->values()
            ->toArray();
    }

    private function productionRows(array $f)
    {
        $finalQty  = $this->sqlNum('p."finalQty"');
        $approxQty = $this->sqlNum('p."approxQty"');
        $qty       = "CASE WHEN {$finalQty} > 0 THEN {$finalQty} ELSE {$approxQty} END";

        return DB::table('farm_chicks_productions_view as p')
            ->selectRaw('p."hatchDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT p.id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->whereBetween(DB::raw('p."hatchDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereNull('p.detaildeletedat')
            ->whereIn('p.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('p.hatcheryId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('p.productId', $f['productIds']))
            ->groupBy(DB::raw('p."hatchDate"::date'))
            ->get();
    }

    private function ledgerRows(array $f)
    {
        $finalQty  = $this->sqlNum('l."finalQty"');
        $approxQty = $this->sqlNum('l."approxQty"');
        $qty       = "CASE WHEN {$finalQty} > 0 THEN {$finalQty} ELSE {$approxQty} END";

        return DB::table('view_chicks_production_ledgers as l')
            ->selectRaw('l."date"::date as report_date')
            ->selectRaw('COUNT(DISTINCT l."ledgerId") as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$qty}), 0) as closing_balance")
            ->whereBetween(DB::raw('l."date"::date'), [$f['start'], $f['end']])
            ->whereNull('l.deleted_at')
            ->when($f['pointIds'], fn ($q) => $q->whereIn('l.hatcheryId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('l.productId', $f['productIds']))
            ->groupBy(DB::raw('l."date"::date'))
            ->get();
    }

    private function stockRows(array $f)
    {
        $closing = $this->sqlNum('s.closing');

        return DB::table('view_chicks_stocks as s')
            ->selectRaw('s."stockDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT s.chicks_stock_id) as count')
            ->selectRaw("COALESCE(SUM({$closing}), 0) as closing")
            ->whereBetween(DB::raw('s."stockDate"::date'), [$f['start'], $f['end']])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('s.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('s.productId', $f['productIds']))
            ->groupBy(DB::raw('s."stockDate"::date'))
            ->get();
    }

    private function adjustmentRows(array $f)
    {
        $initialQty = $this->sqlNum('a."initialQty"');
        $adjQty     = $this->sqlNum('a."adjQty"');
        $finalQty   = $this->sqlNum('a."finalQty"');

        return DB::table('view_chicks_stocks_adjustments as a')
            ->selectRaw('a."date"::date as report_date')
            ->selectRaw('COUNT(DISTINCT a.id) as count')
            ->selectRaw("COALESCE(SUM({$initialQty}), 0) as initial_qty")
            ->selectRaw("COALESCE(SUM({$adjQty}), 0) as adj_qty")
            ->selectRaw("COALESCE(SUM({$finalQty}), 0) as final_qty")
            ->whereBetween(DB::raw('a."date"::date'), [$f['start'], $f['end']])
            ->whereNull('a.deleted_at')
            ->whereIn('a.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('a.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('a.productId', $f['productIds']))
            ->groupBy(DB::raw('a."date"::date'))
            ->get();
    }

    private function bookingRows(array $f)
    {
        $bookingQty   = $this->sqlNum('b."bQty"');
        $bookingPrice = $this->sqlNum('b."salePrice"');

        return DB::table('view_chicks_bookings_summary as b')
            ->selectRaw('b."bookingDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT b.id) as count')
            ->selectRaw("COALESCE(SUM({$bookingQty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$bookingQty} * {$bookingPrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT b."dealerId") as dealer_count')
            ->whereBetween(DB::raw('b."bookingDate"::date'), [$f['start'], $f['end']])
            ->whereIn('b.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('b.bookingPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('b.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('b.productId', $f['productIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('b.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('b.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('b.childCategoryId', $f['childCategoryIds']))
            ->groupBy(DB::raw('b."bookingDate"::date'))
            ->get();
    }

    private function orderRows(array $f)
    {
        $qty       = $this->sqlNum('o."saleQty"');
        $salePrice = $this->sqlNum('o."salePrice"');

        return DB::table('view_chicks_sales_summary as o')
            ->selectRaw('o."invoiceDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT o.id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.pId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']))
            ->groupBy(DB::raw('o."invoiceDate"::date'))
            ->get();
    }

    private function returnRows(array $f)
    {
        $rQty      = $this->sqlNum('r."rQty"');
        $absRQty   = "ABS({$rQty})";
        $salePrice = $this->sqlNum('r."salePrice"');

        return DB::table('view_chicks_sale_return as r')
            ->leftJoin('products as pfilter', 'pfilter.id', '=', 'r.productId')
            ->selectRaw('r."returnDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT r.return_id) as count')
            ->selectRaw("COALESCE(SUM({$absRQty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$absRQty} * {$salePrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT r."dealerId") as dealer_count')
            ->whereBetween(DB::raw('r."returnDate"::date'), [$f['start'], $f['end']])
            ->whereIn('r.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('r.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('r.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('r.productId', $f['productIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('pfilter.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('pfilter.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('pfilter.childCategoryId', $f['childCategoryIds']))
            ->groupBy(DB::raw('r."returnDate"::date'))
            ->get();
    }

    private function deliveryRows(array $f)
{
    $sQty   = $this->sqlNum('d."sQty"');
    $dQty   = $this->sqlNum('d."dQty"');
    $recQty = $this->sqlNum('d."recQty"');

    return DB::table('view_chicks_deliveries as d')
        ->selectRaw('d."deliveryDate"::date as report_date')
        ->selectRaw('COUNT(DISTINCT d.id) as count')
        ->selectRaw('COUNT(DISTINCT d."saleId") as sale_count')
        ->selectRaw('COUNT(DISTINCT d."dealerId") as dealer_count')
        ->selectRaw('COUNT(DISTINCT d."routeId") as route_count')
        ->selectRaw('COUNT(DISTINCT d."vehicleId") as vehicle_count')
        ->selectRaw("COALESCE(SUM({$sQty}), 0) as scheduled_qty")
        ->selectRaw("COALESCE(SUM({$dQty}), 0) as delivered_qty")
        ->selectRaw("COALESCE(SUM({$recQty}), 0) as received_qty")
        ->selectRaw("GREATEST(COALESCE(SUM({$sQty}), 0) - COALESCE(SUM({$dQty}), 0), 0) as pending_qty")
        ->whereBetween(DB::raw('d."deliveryDate"::date'), [$f['start'], $f['end']])
        ->when($f['deliveryStatus'], fn ($q) => $q->whereIn('d.status', $f['deliveryStatus']))
        ->when($f['pointIds'], fn ($q) => $q->whereIn(DB::raw('d."sectorId"'), $f['pointIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn(DB::raw('d."dealerId"'), $f['dealerIds']))
        ->when($f['productIds'], fn ($q) => $q->whereIn(DB::raw('d."pId"'), $f['productIds']))
        ->when($f['routeIds'], fn ($q) => $q->whereIn(DB::raw('d."routeId"'), $f['routeIds']))
        ->when($f['driverIds'], fn ($q) => $q->whereIn(DB::raw('d."driverId"'), $f['driverIds']))
        ->when($f['vehicleIds'], fn ($q) => $q->whereIn(DB::raw('d."vehicleId"'), $f['vehicleIds']))
        ->groupBy(DB::raw('d."deliveryDate"::date'))
        ->get();
}

    private function paymentReceiveRows(array $f)
    {
        $amount = $this->sqlNum('p.amount');

        return DB::table('view_payment_receive_infos as p')
            ->selectRaw('p."recDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT p.id) as count')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT p."chartOfHeadId") as dealer_count')
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['pointIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $this->dealerIdsByPointQuery($f)))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->whereIn('p.paymentFor', $f['paymentFor'])
            ->groupBy(DB::raw('p."recDate"::date'))
            ->get();
    }

    private function dealerRows(array $f)
    {
        $bookingDealers = DB::table('view_chicks_bookings_summary as b')
            ->selectRaw('DISTINCT b."bookingDate"::date as report_date, b."dealerId" as dealer_id')
            ->whereBetween(DB::raw('b."bookingDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('b.dealerId')
            ->whereIn('b.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('b.bookingPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('b.dealerId', $f['dealerIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('b.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('b.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('b.childCategoryId', $f['childCategoryIds']));

        $orderDealers = DB::table('view_chicks_sales_summary as o')
            ->selectRaw('DISTINCT o."invoiceDate"::date as report_date, o."dealerId" as dealer_id')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('o.dealerId')
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']));

        $paymentDealers = DB::table('view_payment_receive_infos as p')
            ->selectRaw('DISTINCT p."recDate"::date as report_date, p."chartOfHeadId" as dealer_id')
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('p.chartOfHeadId')
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['pointIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $this->dealerIdsByPointQuery($f)))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->whereIn('p.paymentFor', $f['paymentFor']);

        $union = $bookingDealers
            ->union($orderDealers)
            ->union($paymentDealers);

        $currentBalance = $this->sqlNum('d."chicksCurrentBalance"');

        return DB::query()
            ->fromSub($union, 'x')
            ->leftJoin('dealer_account_ledger_view as d', 'd.dealerId', '=', 'x.dealer_id')
            ->selectRaw('x.report_date')
            ->selectRaw('COUNT(DISTINCT x.dealer_id) as active_dealer_count')
            ->selectRaw("COALESCE(SUM({$currentBalance}), 0) as current_balance")
            ->groupBy('x.report_date')
            ->get();
    }

    private function dealerIdsByPointQuery(array $f)
    {
        $bookingDealers = DB::table('view_chicks_bookings_summary as b')
            ->selectRaw('DISTINCT b."dealerId" as dealer_id')
            ->whereBetween(DB::raw('b."bookingDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('b.dealerId')
            ->whereIn('b.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('b.bookingPointId', $f['pointIds']));

        $orderDealers = DB::table('view_chicks_sales_summary as o')
            ->selectRaw('DISTINCT o."dealerId" as dealer_id')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('o.dealerId')
            ->whereIn('o.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']));

        $union = $bookingDealers->union($orderDealers);

        return DB::query()
            ->fromSub($union, 'dp')
            ->select('dp.dealer_id')
            ->whereNotNull('dp.dealer_id');
    }

    private function salesPointInfos(array $pointIds): array
    {
        if (empty($pointIds)) {
            return [];
        }

        return DB::table('sectors')
            ->whereIn('id', $pointIds)
            ->select('id', 'name')
            ->orderBy('name')
            ->get()
            ->map(fn ($row) => [
                'id'   => (int) $row->id,
                'name' => $row->name,
            ])
            ->values()
            ->toArray();
    }

    private function filters(array $r): array
    {
        $sectorIds = $this->ids(
            $r['sectorIds']
            ?? $r['sectorId']
            ?? $r['sector_ids']
            ?? $r['sector_id']
            ?? null
        );

        $salesPointIds = $this->ids(
            $r['salesPointIds']
            ?? $r['salesPointId']
            ?? $r['sales_point_ids']
            ?? $r['sales_point_id']
            ?? null
        );

        $pointIds = array_values(array_unique(array_merge($sectorIds, $salesPointIds)));

        return [
            'start' => Carbon::parse(
                $r['start_date'] ?? $r['startDate'] ?? now()->subMonth()->toDateString()
            )->toDateString(),

            'end' => Carbon::parse(
                $r['end_date'] ?? $r['endDate'] ?? now()->toDateString()
            )->toDateString(),

            'sectorIds'     => $sectorIds,
            'salesPointIds' => $salesPointIds,
            'pointIds'      => $pointIds,

            'dealerIds' => $this->ids(
                $r['dealerIds']
                ?? $r['dealerId']
                ?? $r['dealer_ids']
                ?? $r['dealer_id']
                ?? null
            ),

            'productIds' => $this->ids(
                $r['productIds']
                ?? $r['productId']
                ?? $r['product_ids']
                ?? $r['product_id']
                ?? null
            ),

            'companyIds' => $this->ids(
                $r['companyIds']
                ?? $r['companyId']
                ?? $r['company_ids']
                ?? $r['company_id']
                ?? null
            ),

            'saleCategoryIds' => $this->ids(
                $r['saleCategoryIds']
                ?? $r['saleCategoryId']
                ?? $r['sale_category_ids']
                ?? $r['sale_category_id']
                ?? null
            ),

            'categoryIds' => $this->ids(
                $r['categoryIds']
                ?? $r['categoryId']
                ?? $r['category_ids']
                ?? $r['category_id']
                ?? null
            ),

            'subCategoryIds' => $this->ids(
                $r['subCategoryIds']
                ?? $r['subCategoryId']
                ?? $r['sub_category_ids']
                ?? $r['sub_category_id']
                ?? null
            ),

            'childCategoryIds' => $this->ids(
                $r['childCategoryIds']
                ?? $r['childCategoryId']
                ?? $r['child_category_ids']
                ?? $r['child_category_id']
                ?? null
            ),

            'routeIds' => $this->ids(
                $r['routeIds']
                ?? $r['routeId']
                ?? $r['route_ids']
                ?? $r['route_id']
                ?? null
            ),

            'driverIds' => $this->ids(
                $r['driverIds']
                ?? $r['driverId']
                ?? $r['driver_ids']
                ?? $r['driver_id']
                ?? null
            ),

            'vehicleIds' => $this->ids(
                $r['vehicleIds']
                ?? $r['vehicleId']
                ?? $r['vehicle_ids']
                ?? $r['vehicle_id']
                ?? null
            ),

            'deliveryStatus' => $this->list(
                $r['deliveryStatus']
                ?? $r['deliveryStatuses']
                ?? $r['delivery_status']
                ?? null
            ),

            'normalStatus'         => ['approved'],
            'paymentReceiveStatus' => [1],

            'invoiceType' => $this->list($r['invoiceType'] ?? $r['invoice_type'] ?? null),

            // Chicks dashboard e paymentFor always 2
            'paymentFor' => [self::CHICKS_PAYMENT_FOR_ID],

            'groupBy' => strtolower((string) ($r['groupBy'] ?? 'all')),

            'withBreakdowns' => filter_var(
                $r['withBreakdowns'] ?? true,
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            ) ?? true,
        ];
    }

    private function fillDateRange(array $bucket, array $f): array
    {
        $start = Carbon::parse($f['start']);
        $end   = Carbon::parse($f['end']);

        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            $key = $date->toDateString();

            if (!isset($bucket[$key])) {
                $bucket[$key] = $this->emptyDateRow($key);
            }
        }

        ksort($bucket);

        return array_values($bucket);
    }

    private function put(array &$bucket, string $date, string $section, array $value): void
    {
        if (!isset($bucket[$date])) {
            $bucket[$date] = $this->emptyDateRow($date);
        }

        $bucket[$date][$section] = array_replace($bucket[$date][$section], $value);
    }

    private function emptyDateRow(string $date): array
    {
        return [
            'date' => $date,

            'production' => [
                'count' => 0,
                'qty'   => 0,
            ],

            'ledger' => [
                'count'          => 0,
                'qty'            => 0,
                'closingBalance' => 0,
            ],

            'stock' => [
                'count'   => 0,
                'closing' => 0,
            ],

            'adjustment' => [
                'count'      => 0,
                'initialQty' => 0,
                'adjQty'     => 0,
                'finalQty'   => 0,
            ],

            'booking' => [
                'count'       => 0,
                'qty'         => 0,
                'amount'      => 0,
                'dealerCount' => 0,
            ],

            'order' => [
                'count'       => 0,
                'qty'         => 0,
                'amount'      => 0,
                'dealerCount' => 0,
            ],

            'return' => [
                'count'       => 0,
                'qty'         => 0,
                'amount'      => 0,
                'dealerCount' => 0,
            ],

            'distribution' => [
                'count'        => 0,
                'saleCount'    => 0,
                'dealerCount'  => 0,
                'routeCount'   => 0,
                'vehicleCount' => 0,
                'scheduledQty' => 0,
                'deliveredQty' => 0,
                'receivedQty'  => 0,
                'pendingQty'   => 0,
            ],

            'paymentReceive' => [
                'count'       => 0,
                'amount'      => 0,
                'dealerCount' => 0,
            ],

            'dealers' => [
                'activeDealerCount' => 0,
                'currentBalance'    => 0,
            ],
        ];
    }

    private function summary(array $data): array
    {
        $s = [
            'deliveryCount'        => 0,
            'deliverySaleCount'    => 0,
            'deliveryDealerCount'  => 0,
            'deliveryRouteCount'   => 0,
            'deliveryVehicleCount' => 0,
            'scheduledDeliveryQty' => 0,
            'deliveredQty'         => 0,
            'receivedDeliveryQty'  => 0,
            'pendingDeliveryQty'   => 0,

            'productionQty'        => 0,
            'bookingQty'           => 0,
            'bookingAmount'        => 0,

            'orderQty'             => 0,
            'returnQty'            => 0,
            'netSalesQty'          => 0,

            'orderAmount'          => 0,
            'returnAmount'         => 0,
            'netSalesAmount'       => 0,

            'paymentReceiveAmount' => 0,
            'stockClosing'         => 0,
        ];

        foreach ($data as $row) {
            $s['deliveryCount']        += $row['distribution']['count'];
            $s['deliverySaleCount']    += $row['distribution']['saleCount'];
            $s['deliveryDealerCount']  += $row['distribution']['dealerCount'];
            $s['deliveryRouteCount']   += $row['distribution']['routeCount'];
            $s['deliveryVehicleCount'] += $row['distribution']['vehicleCount'];
            $s['scheduledDeliveryQty'] += $row['distribution']['scheduledQty'];
            $s['deliveredQty']         += $row['distribution']['deliveredQty'];
            $s['receivedDeliveryQty']  += $row['distribution']['receivedQty'];
            $s['pendingDeliveryQty']   += $row['distribution']['pendingQty'];

            $s['productionQty']        += $row['production']['qty'];
            $s['bookingQty']           += $row['booking']['qty'];
            $s['bookingAmount']        += $row['booking']['amount'];

            $s['orderQty']             += $row['order']['qty'];
            $s['returnQty']            += $row['return']['qty'];

            $s['orderAmount']          += $row['order']['amount'];
            $s['returnAmount']         += $row['return']['amount'];

            $s['paymentReceiveAmount'] += $row['paymentReceive']['amount'];
            $s['stockClosing']         += $row['stock']['closing'];
        }

        $s['netSalesQty']    = $s['orderQty'] - $s['returnQty'];
        $s['netSalesAmount'] = $s['orderAmount'] - $s['returnAmount'];

        return array_map(fn ($v) => $this->num($v), $s);
    }

    private function list($value): array
    {
        if ($value === null || $value === '' || strtolower((string) $value) === 'all') {
            return [];
        }

        if (is_array($value)) {
            $value = implode(',', $value);
        }

        return array_values(array_filter(array_map('trim', explode(',', (string) $value))));
    }

    private function ids($value): array
    {
        return array_values(array_filter(
            array_map('intval', $this->list($value)),
            fn ($id) => $id > 0
        ));
    }

    private function num($value): float
    {
        return round((float) ($value ?? 0), 2);
    }

    private function sqlNum(string $column): string
    {
        return "CASE
            WHEN NULLIF(TRIM({$column}::text), '') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN ({$column})::numeric
            ELSE 0
        END";
    }

    private function topSalesPersons(array $salesPersonWise, int $limit = 10): array
{
    return collect($salesPersonWise)
        ->sortByDesc(fn ($row) => (float) ($row['orderAmount'] ?? 0))
        ->take($limit)
        ->values()
        ->map(fn ($row, $index) => [
            'rank'            => $index + 1,
            'salesPerson'     => $row['salesPerson'] ?? null,
            'salesPersonName' => $row['salesPersonName'] ?? 'N/A',
            'orderCount'      => (int) ($row['orderCount'] ?? 0),
            'dealerCount'     => (int) ($row['dealerCount'] ?? 0),
            'orderQty'        => $this->num($row['orderQty'] ?? 0),
            'orderAmount'     => $this->num($row['orderAmount'] ?? 0),
        ])
        ->toArray();
}

private function topDealers(array $dealerWise, int $limit = 10): array
{
    return collect($dealerWise)
        ->sortByDesc(fn ($row) => (float) ($row['netAmount'] ?? $row['orderAmount'] ?? 0))
        ->take($limit)
        ->values()
        ->map(fn ($row, $index) => [
            'rank'                   => $index + 1,
            'dealerId'               => (int) ($row['dealerId'] ?? 0),
            'dealerName'             => $row['dealerName'] ?? 'N/A',
            'orderCount'             => (int) ($row['orderCount'] ?? 0),

            'orderQty'               => $this->num($row['orderQty'] ?? 0),
            'orderAmount'            => $this->num($row['orderAmount'] ?? 0),

            'returnQty'              => $this->num($row['returnQty'] ?? 0),
            'returnAmount'           => $this->num($row['returnAmount'] ?? 0),

            'netQty'                 => $this->num($row['netQty'] ?? 0),
            'netAmount'              => $this->num($row['netAmount'] ?? 0),

            'paymentReceiveAmount'   => $this->num($row['paymentReceiveAmount'] ?? 0),
            'dueAgainstThisPeriod'   => $this->num($row['dueAgainstThisPeriod'] ?? 0),
        ])
        ->toArray();
}
private function highestDueDealers(array $dealerWise, int $limit = 10): array
{
    return collect($dealerWise)
        ->filter(fn ($row) => (float) ($row['dueAgainstThisPeriod'] ?? 0) > 0)
        ->sortByDesc(fn ($row) => (float) ($row['dueAgainstThisPeriod'] ?? 0))
        ->take($limit)
        ->values()
        ->map(fn ($row, $index) => [
            'rank'                   => $index + 1,
            'dealerId'               => (int) ($row['dealerId'] ?? 0),
            'dealerName'             => $row['dealerName'] ?? 'N/A',

            'orderAmount'            => $this->num($row['orderAmount'] ?? 0),
            'returnAmount'           => $this->num($row['returnAmount'] ?? 0),
            'netAmount'              => $this->num($row['netAmount'] ?? 0),

            'paymentReceiveAmount'   => $this->num($row['paymentReceiveAmount'] ?? 0),
            'dueAgainstThisPeriod'   => $this->num($row['dueAgainstThisPeriod'] ?? 0),
        ])
        ->toArray();
}

private function last10Sales(array $f): array
{
    $qty       = $this->sqlNum('o."saleQty"');
    $salePrice = $this->sqlNum('o."salePrice"');

    return DB::table('view_chicks_sales_summary as o')
        ->selectRaw('o.id as order_id')
        ->selectRaw('MAX(o."invoiceDate"::date) as invoice_date')
        ->selectRaw('MAX(o."dealerId") as dealer_id')
        ->selectRaw('MAX(o.dealername) as dealer_name')
        ->selectRaw('MAX(o."salesPointId") as sales_point_id')
        ->selectRaw('MAX(o.salespointname) as sales_point_name')
        ->selectRaw('MAX(o."salesPerson") as sales_person')
        ->selectRaw('MAX(o.spname) as sales_person_name')
        ->selectRaw('COUNT(DISTINCT o."pId") as product_count')
        ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
        ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as amount")
        ->selectRaw('MAX(o.status) as status')
        ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
        ->whereIn('o.status', $f['normalStatus'])
        ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
        ->when($f['productIds'], fn ($q) => $q->whereIn('o.pId', $f['productIds']))
        ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
        ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
        ->when($f['categoryIds'], fn ($q) => $q->whereIn('o.categoryId', $f['categoryIds']))
        ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('o.subCategoryId', $f['subCategoryIds']))
        ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('o.childCategoryId', $f['childCategoryIds']))
        ->groupBy('o.id')
        ->orderByDesc(DB::raw('MAX(o."invoiceDate"::date)'))
        ->orderByDesc('o.id')
        ->limit(10)
        ->get()
        ->map(fn ($row) => [
            'orderId'         => (int) $row->order_id,
            'orderNo'         => (string) $row->order_id,
            'invoiceDate'     => $row->invoice_date,

            'dealerId'        => (int) ($row->dealer_id ?? 0),
            'dealerName'      => $row->dealer_name ?? 'N/A',

            'salesPointId'    => (int) ($row->sales_point_id ?? 0),
            'salesPointName'  => $row->sales_point_name ?? 'N/A',

            'salesPerson'     => $row->sales_person,
            'salesPersonName' => $row->sales_person_name ?? $row->sales_person,

            'productCount'    => (int) $row->product_count,
            'qty'             => $this->num($row->qty),
            'amount'          => $this->num($row->amount),
            'status'          => $row->status,
        ])
        ->values()
        ->toArray();
}

private function last10Payments(array $f): array
{
    $amount = $this->sqlNum('p.amount');

    return DB::table('view_payment_receive_infos as p')
        ->selectRaw('p.id')
        ->selectRaw('p."voucherNo" as voucher_no')
        ->selectRaw('p."recDate"::date as rec_date')
        ->selectRaw('p."companyId" as company_id')
        ->selectRaw('p.companyname as company_name')
        ->selectRaw('p."chartOfHeadId" as dealer_id')
        ->selectRaw('p.chartofheadname as dealer_name')
        ->selectRaw("{$amount} as amount")
        ->selectRaw('p."paymentMode" as payment_mode')
        ->selectRaw('p."paymentType" as payment_type')
        ->selectRaw('p.bankname as bank_name')
        ->selectRaw('p."invoiceType" as invoice_type')
        ->selectRaw('p."paymentFor" as payment_for')
        ->selectRaw('p.paymentforname as payment_for_name')
        ->selectRaw('p.status')
        ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
        ->whereNull('p.deleted_at')
        ->whereIn('p.status', $f['paymentReceiveStatus'])
        ->whereIn('p.paymentFor', $f['paymentFor'])
        ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
        ->when($f['pointIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $this->dealerIdsByPointQuery($f)))
        ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
        ->orderByDesc(DB::raw('p."recDate"::date'))
        ->orderByDesc('p.id')
        ->limit(10)
        ->get()
        ->map(fn ($row) => [
            'id'             => (int) $row->id,
            'voucherNo'      => $row->voucher_no,
            'recDate'        => $row->rec_date,

            'companyId'      => (int) ($row->company_id ?? 0),
            'companyName'    => $row->company_name,

            'dealerId'       => (int) ($row->dealer_id ?? 0),
            'dealerName'     => $row->dealer_name ?? 'N/A',

            'amount'         => $this->num($row->amount),
            'paymentMode'    => $row->payment_mode,
            'paymentType'    => $row->payment_type,
            'bankName'       => $row->bank_name,
            'invoiceType'    => $row->invoice_type,
            'paymentFor'     => $row->payment_for,
            'paymentForName' => $row->payment_for_name,
            'status'         => $row->status,
        ])
        ->values()
        ->toArray();
    }
}