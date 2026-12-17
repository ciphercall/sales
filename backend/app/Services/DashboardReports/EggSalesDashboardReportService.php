<?php

namespace App\Services\DashboardReports;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class EggSalesDashboardReportService
{
    private const EGG_PAYMENT_FOR_ID = 5; // paymentFor=5 means Egg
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
                'lockQty'        => $this->num($r->lock_qty),
                'closingBalance' => $this->num($r->closing_balance),
            ]);
        }

        foreach ($this->stockRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'stock', [
                'count'   => (int) $r->count,
                'closing' => $this->num($r->closing),
                'lockQty' => $this->num($r->lock_qty),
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

        foreach ($this->transferRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'transfer', [
                'count' => (int) $r->count,
                'qty'   => $this->num($r->qty),
            ]);
        }

        foreach ($this->receiveRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'receive', [
                'count'        => (int) $r->count,
                'trQty'        => $this->num($r->tr_qty),
                'rQty'         => $this->num($r->r_qty),
                'deviationQty' => $this->num($r->deviation_qty),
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

        $productWise     = $this->productWiseRows($f);
        $dealerWise      = $this->dealerWiseRows($f);
        $salesPersonWise = $this->salesPersonWiseRows($f);
        $salesPointWise  = $this->salesPointWiseRows($f);

        $topSalesPersons   = $this->topSalesPersons($salesPersonWise, 10);
        $topDealers        = $this->topDealers($dealerWise, 10);
        $highestDueDealers = $this->highestDueDealers($dealerWise, 10);

        $last10Sales    = $this->last10Sales($f);
        $last10Payments = $this->last10Payments($f);

        $paymentStatusCounts = $this->paymentStatusCounts($f);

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

                'normalStatus'         => $f['normalStatus'],
                'transferStatus'       => $f['transferStatus'],
                'paymentReceiveStatus' => $f['paymentReceiveStatus'],
            ],

            'eggSales' => [
                'cards'            => $this->eggSalesCards($summary),
                'financialSummary' => $this->eggSalesFinancialSummary($summary),
                'paymentStatusCounts' => $paymentStatusCounts,
            ],

            'eggStockMovement' => [
                'cards' => $this->eggStockMovementCards($summary),
                'chart' => $this->eggStockMovementChart($dateWiseData),
                'table' => $dateWiseData,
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

            'paymentStatusCounts' => $paymentStatusCounts,

            'topPerformers' => [
                'topSalesPersons'   => $topSalesPersons,
                'topDealers'        => $topDealers,
                'highestDueDealers' => $highestDueDealers,
            ],

            'recentActivities' => [
                'last10Sales'    => $last10Sales,
                'last10Payments' => $last10Payments,
            ],

            'breakdowns' => [
                'productWise'     => $productWise,
                'dealerWise'      => $dealerWise,
                'salesPersonWise' => $salesPersonWise,
                'salesPointWise'  => $salesPointWise,
                'topSalesPersons'   => $topSalesPersons,
                'topDealers'        => $topDealers,
                'highestDueDealers' => $highestDueDealers,
            ],

            // old structure compatible rakhlam
            'summary' => $summary,
            'data'    => $dateWiseData,
        ];
    }

    //helper
    private function eggSalesCards(array $summary): array
    {
        return [
            [
                'key'   => 'orderQty',
                'label' => 'Order Qty',
                'value' => $this->num($summary['orderQty'] ?? 0),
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

    private function eggSalesFinancialSummary(array $summary): array
    {
        $netSalesAmount = $this->num($summary['netSalesAmount'] ?? 0);
        $paymentReceive = $this->num($summary['paymentReceiveAmount'] ?? 0);
        $dueAmount      = $this->num($netSalesAmount - $paymentReceive);

        return [
            'orderAmount'          => $this->num($summary['orderAmount'] ?? 0),
            'returnAmount'         => $this->num($summary['returnAmount'] ?? 0),
            'netSalesAmount'       => $netSalesAmount,
            'paymentReceiveAmount' => $paymentReceive,
            'dueAgainstPeriod'     => $dueAmount,

            'chart' => [
                [
                    'label' => 'Order Amount',
                    'value' => $this->num($summary['orderAmount'] ?? 0),
                ],
                [
                    'label' => 'Return Amount',
                    'value' => $this->num($summary['returnAmount'] ?? 0),
                ],
                [
                    'label' => 'Net Sales Amount',
                    'value' => $netSalesAmount,
                ],
                [
                    'label' => 'Payment Receive',
                    'value' => $paymentReceive,
                ],
                [
                    'label' => 'Due Against Period',
                    'value' => $dueAmount,
                ],
            ],
        ];
    }

    private function eggStockMovementCards(array $summary): array
    {
        return [
            [
                'key'   => 'productionQty',
                'label' => 'Production Qty',
                'value' => $this->num($summary['productionQty'] ?? 0),
            ],
            [
                'key'   => 'transferQty',
                'label' => 'Transfer Qty',
                'value' => $this->num($summary['transferQty'] ?? 0),
            ],
            [
                'key'   => 'receiveQty',
                'label' => 'Receive Qty',
                'value' => $this->num($summary['receiveQty'] ?? 0),
            ],
            [
                'key'   => 'stockClosing',
                'label' => 'Stock Closing',
                'value' => $this->num($summary['stockClosing'] ?? 0),
            ],
            [
                'key'   => 'bookingQty',
                'label' => 'Booking Qty',
                'value' => $this->num($summary['bookingQty'] ?? 0),
            ],
            [
                'key'   => 'orderQty',
                'label' => 'Sales Qty',
                'value' => $this->num($summary['orderQty'] ?? 0),
            ],
        ];
    }

    private function eggStockMovementChart(array $dateWiseData): array
    {
        return collect($dateWiseData)
            ->map(fn ($row) => [
                'label'         => $row['date'],
                'productionQty' => $this->num($row['production']['qty'] ?? 0),
                'transferQty'   => $this->num($row['transfer']['qty'] ?? 0),
                'receiveQty'    => $this->num($row['receive']['rQty'] ?? 0),
                'salesQty'      => $this->num($row['order']['qty'] ?? 0),
                'stockClosing'  => $this->num($row['stock']['closing'] ?? 0),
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
                'label'     => $row['productName'] ?? 'N/A',
                'orderQty'  => $this->num($row['orderQty'] ?? 0),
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
        $qty       = $this->sqlNum('o.qty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $orders = DB::table('view_egg_order_summary as o')
            ->selectRaw('o."productId" as product_id')
            ->selectRaw('MAX(o."productname") as product_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->where('o.type', 'order')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNull('o.order_deleted_at')
            ->whereIn('o.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.productId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->groupBy('o.productId')
            ->get()
            ->keyBy('product_id');

        $rQty       = $this->sqlNum('r.qty');
        $rSalePrice = $this->sqlNum('r."salePrice"');

        $returns = DB::table('view_egg_sale_return as r')
            ->selectRaw('r."productId" as product_id')
            ->selectRaw("COALESCE(SUM({$rQty}), 0) as return_qty")
            ->selectRaw("COALESCE(SUM({$rQty} * {$rSalePrice}), 0) as return_amount")
            ->whereBetween(DB::raw('r."returnDate"::date'), [$f['start'], $f['end']])
            ->whereNull('r.deleted_at')
            ->whereIn('r.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('r.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('r.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('r.productId', $f['productIds']))
            ->groupBy('r.productId')
            ->get()
            ->keyBy('product_id');

        return $orders->map(function ($row, $productId) use ($returns) {
            $ret = $returns[$productId] ?? null;

            $orderQty     = $this->num($row->order_qty);
            $orderAmount  = $this->num($row->order_amount);
            $returnQty    = $this->num($ret->return_qty ?? 0);
            $returnAmount = $this->num($ret->return_amount ?? 0);

            return [
                'productId'    => (int) $productId,
                'productName'  => $row->product_name,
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
        $qty       = $this->sqlNum('o.qty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $orders = DB::table('view_egg_order_summary as o')
            ->selectRaw('o."dealerId" as dealer_id')
            ->selectRaw('MAX(o."dealername") as dealer_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.sales_order_id) as order_count')
            ->where('o.type', 'order')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNull('o.order_deleted_at')
            ->whereIn('o.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.productId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->groupBy('o.dealerId')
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
        ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
        ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']))
        ->groupBy('p.chartOfHeadId')
        ->get()
        ->keyBy('dealer_id');

        return $orders->map(function ($row, $dealerId) use ($payments) {
            $pay = $payments[$dealerId] ?? null;

            return [
                'dealerId'             => (int) $dealerId,
                'dealerName'           => $row->dealer_name,
                'orderCount'           => (int) $row->order_count,
                'orderQty'             => $this->num($row->order_qty),
                'orderAmount'          => $this->num($row->order_amount),
                'paymentReceiveAmount' => $this->num($pay->payment_amount ?? 0),
                'dueAgainstThisPeriod' => $this->num($row->order_amount - ($pay->payment_amount ?? 0)),
            ];
        })->values()->toArray();
    }

    private function salesPersonWiseRows(array $f): array
    {
        $qty       = $this->sqlNum('o.qty');
        $salePrice = $this->sqlNum('o."salePrice"');

        return DB::table('view_egg_order_summary as o')
            ->leftJoin('sales_employees_flat as emp', function ($join) {
                $join->whereRaw('
                    emp."employeeId"::text = o."salesPerson"::text
                    OR emp."employeeName"::text = o."salesPerson"::text
                ');
            })
            ->selectRaw('o."salesPerson" as sales_person')
            ->selectRaw('MAX(COALESCE(emp."employeeName", o."salesPerson"::text)) as sales_person_name')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.sales_order_id) as order_count')
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
            ->where('o.type', 'order')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNull('o.order_deleted_at')
            ->whereIn('o.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('o.productId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
            ->whereRaw('NULLIF(TRIM(o."salesPerson"::text), \'\') IS NOT NULL')
            ->groupBy(DB::raw('o."salesPerson"'))
            ->orderByDesc(DB::raw("COALESCE(SUM({$qty} * {$salePrice}), 0)"))
            ->get()
            ->map(fn ($row) => [
                'salesPerson'     => $row->sales_person,
                'salesPersonName' => $row->sales_person_name ?: $row->sales_person,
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
    $qty       = $this->sqlNum('o.qty');
    $salePrice = $this->sqlNum('o."salePrice"');

    return DB::table('view_egg_order_summary as o')
        ->selectRaw('o."salesPointId" as sales_point_id')
        ->selectRaw('MAX(o."salespointname") as sales_point_name')
        ->selectRaw("COALESCE(SUM({$qty}), 0) as order_qty")
        ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as order_amount")
        ->selectRaw('COUNT(DISTINCT o.sales_order_id) as order_count')
        ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
        ->where('o.type', 'order')
        ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
        ->whereNull('o.order_deleted_at')
        ->whereIn('o.order_status', $f['normalStatus'])
        ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
        ->when($f['productIds'], fn ($q) => $q->whereIn('o.productId', $f['productIds']))
        ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
        ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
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

    private function productionRows(array $f)
    {
        $qty = $this->sqlNum('p.qty');

        return DB::table('farm_egg_productions_view as p')
            ->selectRaw('p."date"::date as report_date')
            ->selectRaw('COUNT(DISTINCT p.id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->whereBetween(DB::raw('p."date"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('p.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('p.productId', $f['productIds']))
            ->groupBy(DB::raw('p."date"::date'))
            ->get();
    }

    private function ledgerRows(array $f)
    {
        $qty     = $this->sqlNum('l.qty');
        $lockQty = $this->sqlNum('l."lockQty"');
        $closing = $this->sqlNum('l."closingBalance"');

        return DB::table('view_ep_ledgers as l')
            ->selectRaw('l."date"::date as report_date')
            ->selectRaw('COUNT(DISTINCT l.id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$lockQty}), 0) as lock_qty")
            ->selectRaw("COALESCE(MAX({$closing}), 0) as closing_balance")
            ->whereBetween(DB::raw('l."date"::date'), [$f['start'], $f['end']])
            ->whereNull('l.deleted_at')
            ->whereIn('l.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('l.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('l.productId', $f['productIds']))
            ->groupBy(DB::raw('l."date"::date'))
            ->get();
    }

    private function stockRows(array $f)
    {
        $closing = $this->sqlNum('s.closing');
        $lockQty = $this->sqlNum('s."lockQty"');

        return DB::table('view_egg_stocks as s')
            ->selectRaw('s."trDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT s.id) as count')
            ->selectRaw("COALESCE(SUM({$closing}), 0) as closing")
            ->selectRaw("COALESCE(SUM({$lockQty}), 0) as lock_qty")
            ->whereBetween(DB::raw('s."trDate"::date'), [$f['start'], $f['end']])
            ->whereNull('s.deleted_at')
            ->when($f['pointIds'], fn ($q) => $q->whereIn('s.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('s.productId', $f['productIds']))
            ->groupBy(DB::raw('s."trDate"::date'))
            ->get();
    }

    private function adjustmentRows(array $f)
    {
        $initialQty = $this->sqlNum('a."initialQty"');
        $adjQty     = $this->sqlNum('a."adjQty"');
        $finalQty   = $this->sqlNum('a."finalQty"');

        return DB::table('view_egg_stock_adjustments as a')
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
        $bookingQty   = $this->sqlNum('b."bookingQty"');
        $bookingPrice = $this->sqlNum('b."bookingPrice"');

        return DB::table('view_sales_bookings as b')
            ->selectRaw('b."bookingDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT b.id) as count')
            ->selectRaw("COALESCE(SUM({$bookingQty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$bookingQty} * {$bookingPrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT b."dealerId") as dealer_count')
            ->whereBetween(DB::raw('b."bookingDate"::date'), [$f['start'], $f['end']])
            ->whereNull('b.deleted_at')
            ->whereIn('b.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('b.bookingPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('b.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('b.productId', $f['productIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('b.saleCategoryId', $f['saleCategoryIds']))
            ->groupBy(DB::raw('b."bookingDate"::date'))
            ->get();
    }

    // private function orderRows(array $f)
    // {
    //     $qty       = $this->sqlNum('o.qty');
    //     $salePrice = $this->sqlNum('o."salePrice"');

    //     return DB::table('view_egg_order_summary as o')
    //         ->selectRaw('o."invoiceDate"::date as report_date')
    //         ->selectRaw('COUNT(DISTINCT o.sales_order_id) as count')
    //         ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
    //         ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as amount")
    //         ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
    //         ->where('o.type', 'order')
    //         ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
    //         ->whereNull('o.order_deleted_at')
    //         ->whereIn('o.order_status', $f['normalStatus'])
    //         ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
    //         ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
    //         ->when($f['productIds'], fn ($q) => $q->whereIn('o.productId', $f['productIds']))
    //         ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
    //         ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
    //         ->groupBy(DB::raw('o."invoiceDate"::date'))
    //         ->get();
    // }


private function orderRows(array $f)
{
    $qty       = $this->sqlNum('d.qty');
    $salePrice = $this->sqlNum('d."salePrice"');

    return DB::table('sales_orders as o')
        ->join('sales_order_details as d', 'd.saleId', '=', 'o.id')
        ->selectRaw('o."invoiceDate"::date as report_date')
        ->selectRaw('COUNT(DISTINCT o.id) as count')
        ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
        ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as amount")
        ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
        ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
        ->whereNull('o.deleted_at')
        ->whereIn('o.status', $f['normalStatus'])
        ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
        ->when($f['productIds'], fn ($q) => $q->whereIn('d.productId', $f['productIds']))
        ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
        ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
        ->groupBy(DB::raw('o."invoiceDate"::date'))
        ->get();
}

    private function returnRows(array $f)
    {
        $qty       = $this->sqlNum('r.qty');
        $salePrice = $this->sqlNum('r."salePrice"');

        return DB::table('view_egg_sale_return as r')
            ->selectRaw('r."returnDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT r.return_id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT r."dealerId") as dealer_count')
            ->whereBetween(DB::raw('r."returnDate"::date'), [$f['start'], $f['end']])
            ->whereNull('r.deleted_at')
            ->whereIn('r.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('r.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('r.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('r.productId', $f['productIds']))
            ->groupBy(DB::raw('r."returnDate"::date'))
            ->get();
    }

    private function transferRows(array $f)
    {
        $qty = $this->sqlNum('t.qty');

        return DB::table('view_egg_transfers as t')
            ->selectRaw('t."date"::date as report_date')
            ->selectRaw('COUNT(DISTINCT t.id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->whereBetween(DB::raw('t."date"::date'), [$f['start'], $f['end']])
            ->whereNull('t.deleted_at')
            ->whereIn('t.status', $f['transferStatus'])
            ->when($f['pointIds'], function ($q) use ($f) {
                $q->where(function ($qq) use ($f) {
                    $qq->whereIn('t.fromStore', $f['pointIds'])
                       ->orWhereIn('t.toStore', $f['pointIds']);
                });
            })
            ->when($f['productIds'], fn ($q) => $q->whereIn('t.productId', $f['productIds']))
            ->groupBy(DB::raw('t."date"::date'))
            ->get();
    }

    private function receiveRows(array $f)
    {
        $trQty        = $this->sqlNum('r."trQty"');
        $rQty         = $this->sqlNum('r."rQty"');
        $deviationQty = $this->sqlNum('r."deviationQty"');

        return DB::table('view_egg_receives as r')
            ->selectRaw('r."date"::date as report_date')
            ->selectRaw('COUNT(DISTINCT r.id) as count')
            ->selectRaw("COALESCE(SUM({$trQty}), 0) as tr_qty")
            ->selectRaw("COALESCE(SUM({$rQty}), 0) as r_qty")
            ->selectRaw("COALESCE(SUM({$deviationQty}), 0) as deviation_qty")
            ->whereBetween(DB::raw('r."date"::date'), [$f['start'], $f['end']])
            ->whereNull('r.deleted_at')
            ->whereIn('r.status', $f['normalStatus'])
            ->when($f['pointIds'], function ($q) use ($f) {
                $q->where(function ($qq) use ($f) {
                    $qq->whereIn('r.recStore', $f['pointIds'])
                       ->orWhereIn('r.transferFrom', $f['pointIds']);
                });
            })
            ->when($f['productIds'], fn ($q) => $q->whereIn('r.productId', $f['productIds']))
            ->groupBy(DB::raw('r."date"::date'))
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
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']))
            ->groupBy(DB::raw('p."recDate"::date'))
            ->get();
    }

    private function dealerRows(array $f)
    {
        $bookingDealers = DB::table('view_sales_bookings as b')
            ->selectRaw('DISTINCT b."bookingDate"::date as report_date, b."dealerId" as dealer_id')
            ->whereBetween(DB::raw('b."bookingDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('b.dealerId')
            ->whereNull('b.deleted_at')
            ->whereIn('b.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('b.bookingPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('b.dealerId', $f['dealerIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('b.saleCategoryId', $f['saleCategoryIds']));

        $orderDealers = DB::table('view_egg_order_summary as o')
            ->selectRaw('DISTINCT o."invoiceDate"::date as report_date, o."dealerId" as dealer_id')
            ->where('o.type', 'order')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('o.dealerId')
            ->whereNull('o.order_deleted_at')
            ->whereIn('o.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']));

            $paymentDealers = DB::table('view_payment_receive_infos as p')
            ->selectRaw('DISTINCT p."recDate"::date as report_date, p."chartOfHeadId" as dealer_id')
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('p.chartOfHeadId')
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']));

            $union = $bookingDealers
            ->union($orderDealers)
            ->union($paymentDealers);

        $currentBalance = $this->sqlNum('d.current_balance');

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
        $bookingDealers = DB::table('view_sales_bookings as b')
            ->selectRaw('DISTINCT b."dealerId" as dealer_id')
            ->whereBetween(DB::raw('b."bookingDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('b.dealerId')
            ->whereNull('b.deleted_at')
            ->whereIn('b.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('b.bookingPointId', $f['pointIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('b.saleCategoryId', $f['saleCategoryIds']));

        $orderDealers = DB::table('view_egg_order_summary as o')
            ->selectRaw('DISTINCT o."dealerId" as dealer_id')
            ->where('o.type', 'order')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('o.dealerId')
            ->whereNull('o.order_deleted_at')
            ->whereIn('o.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']));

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

    // Egg dashboard e paymentFor always 5 hobe
    $paymentForIds = [self::EGG_PAYMENT_FOR_ID];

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

        'normalStatus'         => ['approved'],
        'transferStatus'       => ['received'],
        'paymentReceiveStatus' => [1],

        'invoiceType' => $this->list($r['invoiceType'] ?? $r['invoice_type'] ?? null),
        'paymentFor'  => $paymentForIds,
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
                'lockQty'        => 0,
                'closingBalance' => 0,
            ],

            'stock' => [
                'count'   => 0,
                'closing' => 0,
                'lockQty' => 0,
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

            'transfer' => [
                'count' => 0,
                'qty'   => 0,
            ],

            'receive' => [
                'count'        => 0,
                'trQty'        => 0,
                'rQty'         => 0,
                'deviationQty' => 0,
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
            'productionQty'        => 0,
            'bookingQty'           => 0,
            'bookingAmount'        => 0,
            'orderQty'             => 0,
            'orderAmount'          => 0,
            'returnQty'            => 0,
            'returnAmount'         => 0,
            'netSalesQty'          => 0,
            'netSalesAmount'       => 0,
            'transferQty'          => 0,
            'receiveQty'           => 0,
            'paymentReceiveAmount' => 0,
            'stockClosing'         => 0,
        ];

        foreach ($data as $row) {
            $s['productionQty']        += $row['production']['qty'];
            $s['bookingQty']           += $row['booking']['qty'];
            $s['bookingAmount']        += $row['booking']['amount'];
            $s['orderQty']             += $row['order']['qty'];
            $s['orderAmount']          += $row['order']['amount'];
            $s['returnQty']            += $row['return']['qty'];
            $s['returnAmount']         += $row['return']['amount'];
            $s['transferQty']          += $row['transfer']['qty'];
            $s['receiveQty']           += $row['receive']['rQty'];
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

    private function paymentStatusCounts(array $f): array
{
    $paymentStatus = "LOWER(TRIM(COALESCE(o.\"paymentStatus\"::text, 'due')))";

    $row = DB::table('sales_orders as o')
        ->join('sales_order_details as d', 'd.saleId', '=', 'o.id')
        ->selectRaw("COUNT(DISTINCT o.id) as total_count")
        ->selectRaw("COUNT(DISTINCT CASE WHEN {$paymentStatus} = 'paid' THEN o.id END) as paid_count")
        ->selectRaw("COUNT(DISTINCT CASE WHEN {$paymentStatus} IN ('partial', 'partially_paid', 'partial paid') THEN o.id END) as partial_count")
        ->selectRaw("COUNT(DISTINCT CASE WHEN {$paymentStatus} IN ('due', 'unpaid', '') THEN o.id END) as due_count")
        ->selectRaw("COUNT(DISTINCT CASE WHEN {$paymentStatus} NOT IN ('paid', 'partial', 'partially_paid', 'partial paid', 'due', 'unpaid', '') THEN o.id END) as other_count")
        ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
        ->whereNull('o.deleted_at')
        ->whereIn('o.status', $f['normalStatus'])
        ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
        ->when($f['productIds'], fn ($q) => $q->whereIn('d.productId', $f['productIds']))
        ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
        ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
        ->first();

    $paid    = (int) ($row->paid_count ?? 0);
    $partial = (int) ($row->partial_count ?? 0);
    $due     = (int) ($row->due_count ?? 0);
    // $other   = (int) ($row->other_count ?? 0);
    $total   = (int) ($row->total_count ?? 0);

    return [
        'paid'    => $paid,
        'partial' => $partial,
        'due'     => $due,
        // 'other'   => $other,
        'total'   => $total,

        'chart' => [
            ['label' => 'Paid', 'value' => $paid],
            ['label' => 'Partial', 'value' => $partial],
            ['label' => 'Due', 'value' => $due],
            // ['label' => 'Other', 'value' => $other],
        ],
    ];
}

private function topSalesPersons(array $salesPersonWise, int $limit = 10): array
{
    return collect($salesPersonWise)
        ->filter(fn ($row) => (float) ($row['orderAmount'] ?? 0) > 0)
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
        ->filter(fn ($row) => (float) ($row['netAmount'] ?? $row['orderAmount'] ?? 0) > 0)
        ->sortByDesc(fn ($row) => (float) ($row['netAmount'] ?? $row['orderAmount'] ?? 0))
        ->take($limit)
        ->values()
        ->map(fn ($row, $index) => [
            'rank'                 => $index + 1,
            'dealerId'             => (int) ($row['dealerId'] ?? 0),
            'dealerName'           => $row['dealerName'] ?? 'N/A',
            'orderCount'           => (int) ($row['orderCount'] ?? 0),

            'orderQty'             => $this->num($row['orderQty'] ?? 0),
            'orderAmount'          => $this->num($row['orderAmount'] ?? 0),

            'returnQty'            => $this->num($row['returnQty'] ?? 0),
            'returnAmount'         => $this->num($row['returnAmount'] ?? 0),

            'netQty'               => $this->num($row['netQty'] ?? $row['orderQty'] ?? 0),
            'netAmount'            => $this->num($row['netAmount'] ?? $row['orderAmount'] ?? 0),

            'paymentReceiveAmount' => $this->num($row['paymentReceiveAmount'] ?? 0),
            'dueAgainstThisPeriod' => $this->num($row['dueAgainstThisPeriod'] ?? 0),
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
            'rank'                 => $index + 1,
            'dealerId'             => (int) ($row['dealerId'] ?? 0),
            'dealerName'           => $row['dealerName'] ?? 'N/A',

            'orderAmount'          => $this->num($row['orderAmount'] ?? 0),
            'returnAmount'         => $this->num($row['returnAmount'] ?? 0),
            'netAmount'            => $this->num($row['netAmount'] ?? $row['orderAmount'] ?? 0),

            'paymentReceiveAmount' => $this->num($row['paymentReceiveAmount'] ?? 0),
            'dueAgainstThisPeriod' => $this->num($row['dueAgainstThisPeriod'] ?? 0),
        ])
        ->toArray();
}

private function last10Sales(array $f): array
{
    $qty       = $this->sqlNum('o.qty');
    $salePrice = $this->sqlNum('o."salePrice"');

    return DB::table('view_egg_order_summary as o')
        ->leftJoin('sales_orders as so', 'so.id', '=', 'o.sales_order_id')
        ->leftJoin('sales_employees_flat as emp', function ($join) {
            $join->whereRaw('
                emp."employeeId"::text = o."salesPerson"::text
                OR emp."employeeName"::text = o."salesPerson"::text
            ');
        })
        ->selectRaw('o.sales_order_id as order_id')
        ->selectRaw('MAX(o.sales_order_id) as order_no')
        ->selectRaw('MAX(o."invoiceDate"::date) as invoice_date')
        ->selectRaw('MAX(o."dealerId") as dealer_id')
        ->selectRaw('MAX(o."dealername") as dealer_name')
        ->selectRaw('MAX(o."salesPointId") as sales_point_id')
        ->selectRaw('MAX(o."salespointname") as sales_point_name')
        ->selectRaw('MAX(o."salesPerson") as sales_person')
        ->selectRaw('MAX(COALESCE(emp."employeeName", o."salesPerson"::text)) as sales_person_name')
        ->selectRaw('COUNT(DISTINCT o."productId") as product_count')
        ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
        ->selectRaw("COALESCE(SUM({$qty} * {$salePrice}), 0) as amount")
        ->selectRaw('MAX(o.order_status) as status')
        ->selectRaw('MAX(so."paymentStatus") as payment_status')
        ->where('o.type', 'order')
        ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
        ->whereNull('o.order_deleted_at')
        ->whereIn('o.order_status', $f['normalStatus'])
        ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn('o.dealerId', $f['dealerIds']))
        ->when($f['productIds'], fn ($q) => $q->whereIn('o.productId', $f['productIds']))
        ->when($f['companyIds'], fn ($q) => $q->whereIn('o.companyId', $f['companyIds']))
        ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']))
        ->groupBy('o.sales_order_id')
        ->orderByDesc(DB::raw('MAX(o."invoiceDate"::date)'))
        ->orderByDesc('o.sales_order_id')
        ->limit(10)
        ->get()
        ->map(fn ($row) => [
            'orderId'         => (int) $row->order_id,
            'orderNo'         => (string) $row->order_no,
            'invoiceDate'     => $row->invoice_date,

            'dealerId'        => (int) ($row->dealer_id ?? 0),
            'dealerName'      => $row->dealer_name ?? 'N/A',

            'salesPointId'    => (int) ($row->sales_point_id ?? 0),
            'salesPointName'  => $row->sales_point_name ?? 'N/A',

            'salesPerson'     => $row->sales_person,
            'salesPersonName' => $row->sales_person_name ?: $row->sales_person,

            'productCount'    => (int) $row->product_count,
            'qty'             => $this->num($row->qty),
            'amount'          => $this->num($row->amount),
            'status'          => $row->status,
            'paymentStatus'   => $row->payment_status,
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