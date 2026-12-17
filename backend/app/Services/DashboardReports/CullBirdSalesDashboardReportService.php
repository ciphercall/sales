<?php

namespace App\Services\DashboardReports;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class CullBirdSalesDashboardReportService
{
    private const CULL_BIRD_CATEGORY_ID = 3;       // Cull Bird = 3
    private const CULL_BIRD_PAYMENT_FOR_ID = 4;   // paymentFor=4 means Cull Bird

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

        foreach ($this->orderRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'order', [
                'count'       => (int) $r->count,
                'qty'         => $this->num($r->qty),      // pcsQty = Piece
                'kgQty'       => $this->num($r->kg_qty),   // qty = KG
                'amount'      => $this->num($r->amount),
                'dealerCount' => (int) $r->dealer_count,
            ]);
        }

        foreach ($this->returnRows($f) as $r) {
            $this->put($bucket, $r->report_date, 'return', [
                'count'       => (int) $r->count,
                'qty'         => $this->num($r->qty),      // return piece if pcsQty exists
                'kgQty'       => $this->num($r->kg_qty),   // rQty = return KG
                'amount'      => $this->num($r->amount),
                'dealerCount' => (int) $r->dealer_count,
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

        $productWise     = $f['withBreakdowns'] ? $this->productWiseRows($f) : [];
        $dealerWise      = $f['withBreakdowns'] ? $this->dealerWiseRows($f) : [];
        $salesPersonWise = $f['withBreakdowns'] ? $this->salesPersonWiseRows($f) : [];
        $salesPointWise  = $f['withBreakdowns'] ? $this->salesPointWiseRows($f) : [];

        $topSalesPersons   = $this->topSalesPersons($salesPersonWise, 10);
        $topDealers        = $this->topDealers($dealerWise, 10);
        $highestDueDealers = $this->highestDueDealers($dealerWise, 10);

        $last10Sales    = $this->last10Sales($f);
        $last10Payments = $this->last10Payments($f);

        return [
            'filters' => [
                'startDate'       => $f['start'],
                'endDate'         => $f['end'],
                'start_date'      => $f['start'],
                'end_date'        => $f['end'],

                'sectorIds'       => $f['sectorIds'],
                'salesPointIds'   => $f['salesPointIds'],
                'pointIds'        => $f['pointIds'],

                'salesPoints'     => $salesPoints,
                'salesPointNames' => collect($salesPoints)->pluck('name')->implode(', '),

                'dealerIds'       => $f['dealerIds'],
                'productIds'      => $f['productIds'],
                'companyIds'      => $f['companyIds'],

                'saleCategoryIds' => $f['saleCategoryIds'],
                'categoryIds'     => $f['categoryIds'],
                'subCategoryIds'  => $f['subCategoryIds'],
                'childCategoryIds'=> $f['childCategoryIds'],

                'normalStatus'         => $f['normalStatus'],
                'paymentReceiveStatus' => $f['paymentReceiveStatus'],

                'invoiceType'     => $f['invoiceType'],
                'paymentFor'      => $f['paymentFor'],

                'groupBy'         => $f['groupBy'],
                'withBreakdowns'  => $f['withBreakdowns'],
            ],

            'cullBirdSales' => [
                'cards'            => $this->cullBirdSalesCards($summary),
                'financialSummary' => $this->cullBirdSalesFinancialSummary($summary),
            ],

            'cullBirdStockMovement' => [
                'cards' => $this->cullBirdStockMovementCards($summary),
                'chart' => $this->cullBirdStockMovementChart($dateWiseData),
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

            'topPerformers' => [
                // 'topEmployees'      => $topSalesPersons,
                'topSalesPersons'   => $topSalesPersons,
                'topDealers'        => $topDealers,
                'highestDueDealers' => $highestDueDealers,
            ],

            'recentActivities' => [
                'last10Sales'    => $last10Sales,
                'last10Payments' => $last10Payments,
            ],

            'breakdowns' => [
                'productWise'       => $productWise,
                'dealerWise'        => $dealerWise,
                'salesPersonWise'   => $salesPersonWise,
                'salesPointWise'    => $salesPointWise,

                // 'topEmployees'      => $topSalesPersons,
                // 'topSalesPersons'   => $topSalesPersons,
                // 'topDealers'        => $topDealers,
                // 'highestDueDealers' => $highestDueDealers,

                // 'last10Sales'       => $last10Sales,
                // 'last10Payments'    => $last10Payments,
            ],

            'summary' => $summary,
            'data'    => $dateWiseData,
        ];
    }

    private function cullBirdSalesCards(array $summary): array
    {
        return [
            [
                'key'     => 'orderQty',
                'label'   => 'Sales Qty',
                'value'   => $this->num($summary['orderQty'] ?? 0),
                'unit'    => 'Piece',
                'kgValue' => $this->num($summary['orderKg'] ?? 0),
                'kgUnit'  => 'KG',
            ],
            [
                'key'   => 'orderAmount',
                'label' => 'Sales Amount',
                'value' => $this->num($summary['orderAmount'] ?? 0),
            ],
            [
                'key'     => 'returnQty',
                'label'   => 'Return Qty',
                'value'   => $this->num($summary['returnQty'] ?? 0),
                'unit'    => 'Piece',
                'kgValue' => $this->num($summary['returnKg'] ?? 0),
                'kgUnit'  => 'KG',
            ],
            [
                'key'   => 'returnAmount',
                'label' => 'Return Amount',
                'value' => $this->num($summary['returnAmount'] ?? 0),
            ],
            [
                'key'     => 'netSalesQty',
                'label'   => 'Net Sales Qty',
                'value'   => $this->num($summary['netSalesQty'] ?? 0),
                'unit'    => 'Piece',
                'kgValue' => $this->num($summary['netSalesKg'] ?? 0),
                'kgUnit'  => 'KG',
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
                'value' => $this->num($summary['dueAgainstPeriod'] ?? 0),
            ],
        ];
    }

    private function cullBirdSalesFinancialSummary(array $summary): array
    {
        $netSalesAmount = $this->num($summary['netSalesAmount'] ?? 0);
        $paymentReceive = $this->num($summary['paymentReceiveAmount'] ?? 0);
        $dueAmount      = $this->num($netSalesAmount - $paymentReceive);

        return [
            'orderQty'             => $this->num($summary['orderQty'] ?? 0),
            'orderKg'              => $this->num($summary['orderKg'] ?? 0),

            'returnQty'            => $this->num($summary['returnQty'] ?? 0),
            'returnKg'             => $this->num($summary['returnKg'] ?? 0),

            'netSalesQty'          => $this->num($summary['netSalesQty'] ?? 0),
            'netSalesKg'           => $this->num($summary['netSalesKg'] ?? 0),

            'orderAmount'          => $this->num($summary['orderAmount'] ?? 0),
            'returnAmount'         => $this->num($summary['returnAmount'] ?? 0),
            'netSalesAmount'       => $netSalesAmount,
            'paymentReceiveAmount' => $paymentReceive,
            'dueAgainstPeriod'     => $dueAmount,

            'chart' => [
                ['label' => 'Sales Amount', 'value' => $this->num($summary['orderAmount'] ?? 0)],
                ['label' => 'Return Amount', 'value' => $this->num($summary['returnAmount'] ?? 0)],
                ['label' => 'Net Sales Amount', 'value' => $netSalesAmount],
                ['label' => 'Payment Receive', 'value' => $paymentReceive],
                ['label' => 'Due Against Period', 'value' => $dueAmount],
            ],
        ];
    }

    private function cullBirdStockMovementCards(array $summary): array
    {
        return [
            [
                'key'   => 'productionQty',
                'label' => 'Production Qty',
                'value' => $this->num($summary['productionQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'ledgerQty',
                'label' => 'Ledger Qty',
                'value' => $this->num($summary['ledgerQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'stockClosing',
                'label' => 'Stock Closing',
                'value' => $this->num($summary['stockClosing'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'   => 'stockLockQty',
                'label' => 'Lock Qty',
                'value' => $this->num($summary['stockLockQty'] ?? 0),
                'unit'  => 'Piece',
            ],
            [
                'key'     => 'orderQty',
                'label'   => 'Sales Qty',
                'value'   => $this->num($summary['orderQty'] ?? 0),
                'unit'    => 'Piece',
                'kgValue' => $this->num($summary['orderKg'] ?? 0),
                'kgUnit'  => 'KG',
            ],
            [
                'key'     => 'netSalesQty',
                'label'   => 'Net Sales Qty',
                'value'   => $this->num($summary['netSalesQty'] ?? 0),
                'unit'    => 'Piece',
                'kgValue' => $this->num($summary['netSalesKg'] ?? 0),
                'kgUnit'  => 'KG',
            ],
        ];
    }

    private function cullBirdStockMovementChart(array $dateWiseData): array
    {
        return collect($dateWiseData)
            ->map(fn ($row) => [
                'label'         => $row['date'],
                'productionQty' => $this->num($row['production']['qty'] ?? 0),
                'ledgerQty'     => $this->num($row['ledger']['qty'] ?? 0),
                'salesQty'      => $this->num($row['order']['qty'] ?? 0),
                'salesKg'       => $this->num($row['order']['kgQty'] ?? 0),
                'returnQty'     => $this->num($row['return']['qty'] ?? 0),
                'returnKg'      => $this->num($row['return']['kgQty'] ?? 0),
                'netSalesQty'   => $this->num(($row['order']['qty'] ?? 0) - ($row['return']['qty'] ?? 0)),
                'netSalesKg'    => $this->num(($row['order']['kgQty'] ?? 0) - ($row['return']['kgQty'] ?? 0)),
                'stockClosing'  => $this->num($row['stock']['closing'] ?? 0),
                'lockQty'       => $this->num($row['stock']['lockQty'] ?? 0),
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
                'orderKg'              => $this->num($row['order']['kgQty'] ?? 0),
                'orderAmount'          => $this->num($row['order']['amount'] ?? 0),

                'returnQty'            => $this->num($row['return']['qty'] ?? 0),
                'returnKg'             => $this->num($row['return']['kgQty'] ?? 0),
                'returnAmount'         => $this->num($row['return']['amount'] ?? 0),

                'netSalesQty'          => $this->num(($row['order']['qty'] ?? 0) - ($row['return']['qty'] ?? 0)),
                'netSalesKg'           => $this->num(($row['order']['kgQty'] ?? 0) - ($row['return']['kgQty'] ?? 0)),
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
                'orderKg'   => $this->num($row['orderKg'] ?? 0),
                'returnQty' => $this->num($row['returnQty'] ?? 0),
                'returnKg'  => $this->num($row['returnKg'] ?? 0),
                'netQty'    => $this->num($row['netQty'] ?? 0),
                'netKg'     => $this->num($row['netKg'] ?? 0),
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
                'orderKg'     => $this->num($row['orderKg'] ?? 0),
                'orderAmount' => $this->num($row['orderAmount'] ?? 0),
                'orderCount'  => (int) ($row['orderCount'] ?? 0),
                'dealerCount' => (int) ($row['dealerCount'] ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function productWiseRows(array $f): array
    {
        $kgQty     = $this->sqlNum('o.qty');
        $pcsQty    = $this->sqlNum('o.pcsqty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $orders = DB::table('view_lb_order_summary as o')
            ->selectRaw('o."productId" as product_id')
            ->selectRaw('MAX(o.productname) as product_name')
            ->selectRaw("COALESCE(SUM({$pcsQty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$kgQty}), 0) as order_kg")
            ->selectRaw("COALESCE(SUM({$kgQty} * {$salePrice}), 0) as order_amount");

        $this->applyOrderFilters($orders, $f, 'o');

        $orders = $orders
            ->groupBy('o.productId')
            ->get()
            ->keyBy('product_id');

        $returnKgQty  = $this->sqlNum('r.rqty');
        $returnPcsQty = $this->sqlNum('r.pcsqty');

        $absReturnKg  = "ABS({$returnKgQty})";
        $absReturnPcs = "ABS({$returnPcsQty})";

        $rSalePrice = $this->sqlNum('r."salePrice"');

        $returns = DB::table('view_lb_order_summary as r')
            ->leftJoin('lb_orders as so', 'so.id', '=', 'r.bookingId')
            ->leftJoin('products as pfilter', 'pfilter.id', '=', 'r.productId')
            ->selectRaw('r."productId" as product_id')
            ->selectRaw('MAX(r.productname) as product_name')
            ->selectRaw("COALESCE(SUM({$absReturnPcs}), 0) as return_qty")
            ->selectRaw("COALESCE(SUM({$absReturnKg}), 0) as return_kg")
            ->selectRaw("COALESCE(SUM({$absReturnKg} * {$rSalePrice}), 0) as return_amount");

        $this->applyReturnFilters($returns, $f, 'r');

        $returns = $returns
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
            $orderKg      = $this->num($row->order_kg ?? 0);
            $orderAmount  = $this->num($row->order_amount ?? 0);

            $returnQty    = $this->num($ret->return_qty ?? 0);
            $returnKg     = $this->num($ret->return_kg ?? 0);
            $returnAmount = $this->num($ret->return_amount ?? 0);

            return [
                'productId'    => (int) $productId,
                'productName'  => $row->product_name ?? $ret->product_name ?? 'N/A',

                'orderQty'     => $orderQty,
                'orderKg'      => $orderKg,
                'orderAmount'  => $orderAmount,

                'returnQty'    => $returnQty,
                'returnKg'     => $returnKg,
                'returnAmount' => $returnAmount,

                'netQty'       => $this->num($orderQty - $returnQty),
                'netKg'        => $this->num($orderKg - $returnKg),
                'netAmount'    => $this->num($orderAmount - $returnAmount),
            ];
        })->values()->toArray();
    }

    private function dealerWiseRows(array $f): array
    {
        $kgQty     = $this->sqlNum('o.qty');
        $pcsQty    = $this->sqlNum('o.pcsqty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $orders = DB::table('view_lb_order_summary as o')
            ->selectRaw('o."dealerId" as dealer_id')
            ->selectRaw('MAX(o.dealername) as dealer_name')
            ->selectRaw("COALESCE(SUM({$pcsQty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$kgQty}), 0) as order_kg")
            ->selectRaw("COALESCE(SUM({$kgQty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.order_id) as order_count');

        $this->applyOrderFilters($orders, $f, 'o');

        $orders = $orders
            ->groupBy('o.dealerId')
            ->get()
            ->keyBy('dealer_id');

        $returnKgQty  = $this->sqlNum('r.rqty');
        $returnPcsQty = $this->sqlNum('r.pcsqty');

        $absReturnKg  = "ABS({$returnKgQty})";
        $absReturnPcs = "ABS({$returnPcsQty})";

        $rSalePrice = $this->sqlNum('r."salePrice"');

        $returns = DB::table('view_lb_order_summary as r')
            ->leftJoin('lb_orders as so', 'so.id', '=', 'r.bookingId')
            ->leftJoin('products as pfilter', 'pfilter.id', '=', 'r.productId')
            ->selectRaw('r."dealerId" as dealer_id')
            ->selectRaw('MAX(r.dealername) as dealer_name')
            ->selectRaw("COALESCE(SUM({$absReturnPcs}), 0) as return_qty")
            ->selectRaw("COALESCE(SUM({$absReturnKg}), 0) as return_kg")
            ->selectRaw("COALESCE(SUM({$absReturnKg} * {$rSalePrice}), 0) as return_amount");

        $this->applyReturnFilters($returns, $f, 'r');

        $returns = $returns
            ->groupBy('r.dealerId')
            ->get()
            ->keyBy('dealer_id');

        $amount = $this->sqlNum('p.amount');

        $payments = DB::table('view_payment_receive_infos as p')
            ->selectRaw('p."chartOfHeadId" as dealer_id')
            ->selectRaw('MAX(p.chartofheadname) as dealer_name')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as payment_amount");

        $this->applyPaymentFilters($payments, $f, 'p');

        $payments = $payments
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
            $orderKg       = $this->num($row->order_kg ?? 0);
            $orderAmount   = $this->num($row->order_amount ?? 0);
            $orderCount    = (int) ($row->order_count ?? 0);

            $returnQty     = $this->num($ret->return_qty ?? 0);
            $returnKg      = $this->num($ret->return_kg ?? 0);
            $returnAmount  = $this->num($ret->return_amount ?? 0);

            $netQty        = $this->num($orderQty - $returnQty);
            $netKg         = $this->num($orderKg - $returnKg);
            $netAmount     = $this->num($orderAmount - $returnAmount);

            $paymentAmount = $this->num($pay->payment_amount ?? 0);

            return [
                'dealerId'             => (int) $dealerId,
                'dealerName'           => $row->dealer_name ?? $ret->dealer_name ?? $pay->dealer_name ?? 'N/A',
                'orderCount'           => $orderCount,

                'orderQty'             => $orderQty,
                'orderKg'              => $orderKg,
                'orderAmount'          => $orderAmount,

                'returnQty'            => $returnQty,
                'returnKg'             => $returnKg,
                'returnAmount'         => $returnAmount,

                'netQty'               => $netQty,
                'netKg'                => $netKg,
                'netAmount'            => $netAmount,

                'paymentReceiveAmount' => $paymentAmount,
                'dueAgainstThisPeriod' => $this->num($netAmount - $paymentAmount),
            ];
        })->values()->toArray();
    }

    private function salesPersonWiseRows(array $f): array
    {
        $kgQty     = $this->sqlNum('o.qty');
        $pcsQty    = $this->sqlNum('o.pcsqty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $query = DB::table('view_lb_order_summary as o')
            ->leftJoin('sales_employees_flat as emp', function ($join) {
                $join->on(DB::raw('emp."employeeId"::text'), '=', DB::raw('o."salesPerson"::text'));
            })
            ->selectRaw('o."salesPerson" as sales_person')
            ->selectRaw('MAX(emp."employeeName") as sales_person_name')
            ->selectRaw("COALESCE(SUM({$pcsQty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$kgQty}), 0) as order_kg")
            ->selectRaw("COALESCE(SUM({$kgQty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.order_id) as order_count')
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
            ->whereRaw('NULLIF(TRIM(o."salesPerson"::text), \'\') IS NOT NULL');

        $this->applyOrderFilters($query, $f, 'o');

        return $query
            ->groupBy(DB::raw('o."salesPerson"'))
            ->orderByDesc(DB::raw("COALESCE(SUM({$kgQty} * {$salePrice}), 0)"))
            ->get()
            ->map(fn ($row) => [
                'salesPerson'     => $row->sales_person,
                'salesPersonName' => $row->sales_person_name ?: $row->sales_person,
                'orderCount'      => (int) $row->order_count,
                'dealerCount'     => (int) $row->dealer_count,
                'orderQty'        => $this->num($row->order_qty),
                'orderKg'         => $this->num($row->order_kg),
                'orderAmount'     => $this->num($row->order_amount),
            ])
            ->values()
            ->toArray();
    }

    private function salesPointWiseRows(array $f): array
    {
        $kgQty     = $this->sqlNum('o.qty');
        $pcsQty    = $this->sqlNum('o.pcsqty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $query = DB::table('view_lb_order_summary as o')
            ->selectRaw('o."salesPointId" as sales_point_id')
            ->selectRaw('MAX(o.salespointname) as sales_point_name')
            ->selectRaw("COALESCE(SUM({$pcsQty}), 0) as order_qty")
            ->selectRaw("COALESCE(SUM({$kgQty}), 0) as order_kg")
            ->selectRaw("COALESCE(SUM({$kgQty} * {$salePrice}), 0) as order_amount")
            ->selectRaw('COUNT(DISTINCT o.order_id) as order_count')
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count')
            ->whereNotNull('o.salesPointId');

        $this->applyOrderFilters($query, $f, 'o');

        return $query
            ->groupBy('o.salesPointId')
            ->orderByDesc(DB::raw("COALESCE(SUM({$kgQty} * {$salePrice}), 0)"))
            ->get()
            ->map(fn ($row) => [
                'salesPointId'   => (int) $row->sales_point_id,
                'salesPointName' => $row->sales_point_name ?? 'N/A',
                'orderCount'     => (int) $row->order_count,
                'dealerCount'    => (int) $row->dealer_count,
                'orderQty'       => $this->num($row->order_qty),
                'orderKg'        => $this->num($row->order_kg),
                'orderAmount'    => $this->num($row->order_amount),
            ])
            ->values()
            ->toArray();
    }

    private function productionRows(array $f)
    {
        $qty = $this->sqlNum('p.qty');

        return DB::table('farm_lb_productions_view as p')
            ->selectRaw('p."productionDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT p.id) as count')
            ->selectRaw("COALESCE(SUM({$qty}), 0) as qty")
            ->whereBetween(DB::raw('p."productionDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('p.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('p.productId', $f['productIds']))
            ->whereIn('p.categoryId', $f['categoryIds'])
            ->groupBy(DB::raw('p."productionDate"::date'))
            ->get();
    }

    private function ledgerRows(array $f)
    {
        $qty     = $this->sqlNum('l.qty');
        $lockQty = $this->sqlNum('l."lockQty"');
        $closing = $this->sqlNum('l."closingBalance"');

        return DB::table('view_lb_ledgers as l')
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
            ->whereIn('l.categoryId', $f['categoryIds'])
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('l.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('l.childCategoryId', $f['childCategoryIds']))
            ->groupBy(DB::raw('l."date"::date'))
            ->get();
    }

    private function stockRows(array $f)
    {
        $closing = $this->sqlNum('s.closing');
        $lockQty = $this->sqlNum('s."lockQty"');

        return DB::table('view_lb_stocks as s')
            ->selectRaw('s."trDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT s.lb_stock_id) as count')
            ->selectRaw("COALESCE(SUM({$closing}), 0) as closing")
            ->selectRaw("COALESCE(SUM({$lockQty}), 0) as lock_qty")
            ->whereBetween(DB::raw('s."trDate"::date'), [$f['start'], $f['end']])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('s.sectorId', $f['pointIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn('s.productId', $f['productIds']))
            ->whereIn('s.categoryid', $f['categoryIds'])
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn('s.subcategoryid', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn('s.childcategoryid', $f['childCategoryIds']))
            ->groupBy(DB::raw('s."trDate"::date'))
            ->get();
    }

    private function orderRows(array $f)
    {
        $kgQty     = $this->sqlNum('o.qty');
        $pcsQty    = $this->sqlNum('o.pcsqty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $query = DB::table('view_lb_order_summary as o')
            ->selectRaw('o."invoiceDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT o.order_id) as count')
            ->selectRaw("COALESCE(SUM({$pcsQty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$kgQty}), 0) as kg_qty")
            ->selectRaw("COALESCE(SUM({$kgQty} * {$salePrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT o."dealerId") as dealer_count');

        $this->applyOrderFilters($query, $f, 'o');

        return $query
            ->groupBy(DB::raw('o."invoiceDate"::date'))
            ->get();
    }

    private function returnRows(array $f)
    {
        $returnKgQty  = $this->sqlNum('r.rqty');
        $returnPcsQty = $this->sqlNum('r.pcsqty');

        $absReturnKg  = "ABS({$returnKgQty})";
        $absReturnPcs = "ABS({$returnPcsQty})";

        $salePrice = $this->sqlNum('r."salePrice"');

        $dateExpr = DB::raw('COALESCE(r."dueDate"::date, r."invoiceDate"::date)');

        $query = DB::table('view_lb_order_summary as r')
            ->leftJoin('lb_orders as so', 'so.id', '=', 'r.bookingId')
            ->leftJoin('products as pfilter', 'pfilter.id', '=', 'r.productId')
            ->selectRaw('COALESCE(r."dueDate"::date, r."invoiceDate"::date) as report_date')
            ->selectRaw('COUNT(DISTINCT r.order_id) as count')
            ->selectRaw("COALESCE(SUM({$absReturnPcs}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$absReturnKg}), 0) as kg_qty")
            ->selectRaw("COALESCE(SUM({$absReturnKg} * {$salePrice}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT r."dealerId") as dealer_count');

        $this->applyReturnFilters($query, $f, 'r', $dateExpr);

        return $query
            ->groupBy($dateExpr)
            ->get();
    }

    private function paymentReceiveRows(array $f)
    {
        $amount = $this->sqlNum('p.amount');

        $query = DB::table('view_payment_receive_infos as p')
            ->selectRaw('p."recDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT p.id) as count')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT p."chartOfHeadId") as dealer_count');

        $this->applyPaymentFilters($query, $f, 'p');

        return $query
            ->groupBy(DB::raw('p."recDate"::date'))
            ->get();
    }

    private function dealerRows(array $f)
    {
        $orderDealers = DB::table('view_lb_order_summary as o')
            ->selectRaw('DISTINCT o."invoiceDate"::date as report_date, o."dealerId" as dealer_id');

        $this->applyOrderFilters($orderDealers, $f, 'o');
        $orderDealers->whereNotNull('o.dealerId');

        $returnDealers = DB::table('view_lb_order_summary as r')
            ->leftJoin('lb_orders as so', 'so.id', '=', 'r.bookingId')
            ->leftJoin('products as pfilter', 'pfilter.id', '=', 'r.productId')
            ->selectRaw('DISTINCT COALESCE(r."dueDate"::date, r."invoiceDate"::date) as report_date, r."dealerId" as dealer_id');

        $this->applyReturnFilters($returnDealers, $f, 'r');
        $returnDealers->whereNotNull('r.dealerId');

        $paymentDealers = DB::table('view_payment_receive_infos as p')
            ->selectRaw('DISTINCT p."recDate"::date as report_date, p."chartOfHeadId" as dealer_id');

        $this->applyPaymentFilters($paymentDealers, $f, 'p');
        $paymentDealers->whereNotNull('p.chartOfHeadId');

        $union = $orderDealers
            ->union($returnDealers)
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

    private function last10Sales(array $f): array
    {
        $kgQty     = $this->sqlNum('o.qty');
        $pcsQty    = $this->sqlNum('o.pcsqty');
        $salePrice = $this->sqlNum('o."salePrice"');

        $query = DB::table('view_lb_order_summary as o')
            ->selectRaw('o.order_id')
            ->selectRaw('MAX(o.order_lbid) as order_no')
            ->selectRaw('MAX(o."invoiceDate"::date) as invoice_date')
            ->selectRaw('MAX(o."dealerId") as dealer_id')
            ->selectRaw('MAX(o.dealername) as dealer_name')
            ->selectRaw('MAX(o."salesPointId") as sales_point_id')
            ->selectRaw('MAX(o.salespointname) as sales_point_name')
            ->selectRaw('MAX(o."salesPerson") as sales_person')
            ->selectRaw('COUNT(DISTINCT o."productId") as product_count')
            ->selectRaw("COALESCE(SUM({$pcsQty}), 0) as qty")
            ->selectRaw("COALESCE(SUM({$kgQty}), 0) as kg_qty")
            ->selectRaw("COALESCE(SUM({$kgQty} * {$salePrice}), 0) as amount")
            ->selectRaw('MAX(o."totalAmount") as total_amount')
            ->selectRaw('MAX(o."dueAmount") as due_amount')
            ->selectRaw('MAX(o."paymentStatus") as payment_status')
            ->selectRaw('MAX(o.order_status) as status');

        $this->applyOrderFilters($query, $f, 'o');

        return $query
            ->groupBy('o.order_id')
            ->orderByDesc(DB::raw('MAX(o."invoiceDate"::date)'))
            ->orderByDesc(DB::raw('MAX(o.order_created_at)'))
            ->limit(10)
            ->get()
            ->map(fn ($row) => [
                'orderId'        => (int) $row->order_id,
                'orderNo'        => $row->order_no,
                'invoiceDate'    => $row->invoice_date,
                'dealerId'       => (int) ($row->dealer_id ?? 0),
                'dealerName'     => $row->dealer_name ?? 'N/A',
                'salesPointId'   => (int) ($row->sales_point_id ?? 0),
                'salesPointName' => $row->sales_point_name ?? 'N/A',
                'salesPerson'    => $row->sales_person,
                'productCount'   => (int) $row->product_count,
                'qty'            => $this->num($row->qty),
                'kgQty'          => $this->num($row->kg_qty),
                'amount'         => $this->num($row->amount),
                'totalAmount'    => $this->num($row->total_amount),
                'dueAmount'      => $this->num($row->due_amount),
                'paymentStatus'  => $row->payment_status,
                'status'         => $row->status,
            ])
            ->values()
            ->toArray();
    }

    private function last10Payments(array $f): array
    {
        $amount = $this->sqlNum('p.amount');

        $query = DB::table('view_payment_receive_infos as p')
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
            ->selectRaw('p.status');

        $this->applyPaymentFilters($query, $f, 'p');

        return $query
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
                'orderKg'         => $this->num($row['orderKg'] ?? 0),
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
                'orderKg'              => $this->num($row['orderKg'] ?? 0),
                'orderAmount'          => $this->num($row['orderAmount'] ?? 0),

                'returnQty'            => $this->num($row['returnQty'] ?? 0),
                'returnKg'             => $this->num($row['returnKg'] ?? 0),
                'returnAmount'         => $this->num($row['returnAmount'] ?? 0),

                'netQty'               => $this->num($row['netQty'] ?? 0),
                'netKg'                => $this->num($row['netKg'] ?? 0),
                'netAmount'            => $this->num($row['netAmount'] ?? 0),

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
                'netAmount'            => $this->num($row['netAmount'] ?? 0),
                'paymentReceiveAmount' => $this->num($row['paymentReceiveAmount'] ?? 0),
                'dueAgainstThisPeriod' => $this->num($row['dueAgainstThisPeriod'] ?? 0),
            ])
            ->toArray();
    }

    private function applyOrderFilters($query, array $f, string $alias)
    {
        return $query
            ->where($alias . '.type', 'order')
            ->whereBetween(DB::raw($alias . '."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNull($alias . '.order_deleted_at')
            ->whereIn($alias . '.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn($alias . '.salesPointId', $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn($alias . '.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn($alias . '.productId', $f['productIds']))
            ->when($f['companyIds'], fn ($q) => $q->whereIn($alias . '.companyId', $f['companyIds']))
            ->whereIn($alias . '.saleCategoryId', $f['categoryIds'])
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn($alias . '.saleCategoryId', $f['saleCategoryIds']))
            ->when($f['subCategoryIds'], fn ($q) => $q->whereIn($alias . '.subCategoryId', $f['subCategoryIds']))
            ->when($f['childCategoryIds'], fn ($q) => $q->whereIn($alias . '.childCategoryId', $f['childCategoryIds']));
    }

    private function applyReturnFilters($query, array $f, string $alias, $dateExpr = null)
    {
        $dateExpr = $dateExpr ?: DB::raw('COALESCE(' . $alias . '."dueDate"::date, ' . $alias . '."invoiceDate"::date)');

        return $query
            ->where($alias . '.type', 'return')
            ->whereBetween($dateExpr, [$f['start'], $f['end']])
            ->whereNull($alias . '.order_deleted_at')
            ->whereIn($alias . '.order_status', $f['normalStatus'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn(DB::raw('so."salesPointId"'), $f['pointIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn($alias . '.dealerId', $f['dealerIds']))
            ->when($f['productIds'], fn ($q) => $q->whereIn($alias . '.productId', $f['productIds']))
            ->where(function ($q) use ($f) {
                $q->whereIn(DB::raw('so."saleCategoryId"'), $f['categoryIds'])
                  ->orWhereIn(DB::raw('pfilter."categoryId"'), $f['categoryIds']);
            })
            ->when($f['saleCategoryIds'], function ($q) use ($f) {
                $q->whereIn(DB::raw('so."saleCategoryId"'), $f['saleCategoryIds']);
            })
            ->when($f['subCategoryIds'], function ($q) use ($f) {
                $q->where(function ($qq) use ($f) {
                    $qq->whereIn(DB::raw('so."subCategoryId"'), $f['subCategoryIds'])
                       ->orWhereIn(DB::raw('pfilter."subCategoryId"'), $f['subCategoryIds']);
                });
            })
            ->when($f['childCategoryIds'], function ($q) use ($f) {
                $q->where(function ($qq) use ($f) {
                    $qq->whereIn(DB::raw('so."childCategoryId"'), $f['childCategoryIds'])
                       ->orWhereIn(DB::raw('pfilter."childCategoryId"'), $f['childCategoryIds']);
                });
            });
    }

    private function applyPaymentFilters($query, array $f, string $alias)
    {
        return $query
            ->whereBetween(DB::raw($alias . '."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull($alias . '.deleted_at')
            ->whereIn($alias . '.status', $f['paymentReceiveStatus'])
            ->whereIn($alias . '.paymentFor', $f['paymentFor'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn($alias . '.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn($alias . '.chartOfHeadId', $f['dealerIds']))
            ->when($f['pointIds'], fn ($q) => $q->whereIn($alias . '.chartOfHeadId', $this->dealerIdsByPointQuery($f)))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn($alias . '.invoiceType', $f['invoiceType']));
    }

    private function dealerIdsByPointQuery(array $f)
    {
        $dealers = DB::table('view_lb_order_summary as o')
            ->selectRaw('DISTINCT o."dealerId" as dealer_id')
            ->where('o.type', 'order')
            ->whereBetween(DB::raw('o."invoiceDate"::date'), [$f['start'], $f['end']])
            ->whereNotNull('o.dealerId')
            ->whereNull('o.order_deleted_at')
            ->whereIn('o.order_status', $f['normalStatus'])
            ->whereIn('o.saleCategoryId', $f['categoryIds'])
            ->when($f['pointIds'], fn ($q) => $q->whereIn('o.salesPointId', $f['pointIds']))
            ->when($f['saleCategoryIds'], fn ($q) => $q->whereIn('o.saleCategoryId', $f['saleCategoryIds']));

        return DB::query()
            ->fromSub($dealers, 'dp')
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

            // Live Bird fixed category
           'categoryIds' => [self::CULL_BIRD_CATEGORY_ID],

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

            // Live Bird order approved + delivered দুটাই sale হিসেবে ধরবে
            'normalStatus' => ['approved', 'delivered'],

            'paymentReceiveStatus' => [1],

            'invoiceType' => $this->list($r['invoiceType'] ?? $r['invoice_type'] ?? null),

            'paymentFor' => [self::CULL_BIRD_PAYMENT_FOR_ID],

            'groupBy' => strtolower((string) ($r['groupBy'] ?? 'all')),

            'withBreakdowns' => filter_var(
                $r['withBreakdowns'] ?? true,
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            ) ?? true,
        ];
    }

    // private function fillDateRange(array $bucket, array $f): array
    // {
    //     $start = Carbon::parse($f['start']);
    //     $end   = Carbon::parse($f['end']);

    //     for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
    //         $key = $date->toDateString();

    //         if (!isset($bucket[$key])) {
    //             $bucket[$key] = $this->emptyDateRow($key);
    //         }
    //     }

    //     ksort($bucket);

    //     return array_values($bucket);
    // }

    private function fillDateRange(array $bucket, array $f): array
    {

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

            'order' => [
                'count'       => 0,
                'qty'         => 0, // Piece
                'kgQty'       => 0, // KG
                'amount'      => 0,
                'dealerCount' => 0,
            ],

            'return' => [
                'count'       => 0,
                'qty'         => 0, // Piece
                'kgQty'       => 0, // KG
                'amount'      => 0,
                'dealerCount' => 0,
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
            'ledgerQty'            => 0,
            'ledgerLockQty'        => 0,
            'ledgerClosingBalance' => 0,

            'stockClosing'         => 0,
            'stockLockQty'         => 0,

            'orderQty'             => 0,
            'orderKg'              => 0,

            'returnQty'            => 0,
            'returnKg'             => 0,

            'netSalesQty'          => 0,
            'netSalesKg'           => 0,

            'orderAmount'          => 0,
            'returnAmount'         => 0,
            'netSalesAmount'       => 0,

            'paymentReceiveAmount' => 0,
            'dueAgainstPeriod'     => 0,

            'activeDealerCount'    => 0,
            'currentBalance'       => 0,
        ];

        foreach ($data as $row) {
            $s['productionQty']        += $row['production']['qty'];

            $s['ledgerQty']            += $row['ledger']['qty'];
            $s['ledgerLockQty']        += $row['ledger']['lockQty'];
            $s['ledgerClosingBalance'] += $row['ledger']['closingBalance'];

            $s['stockClosing']         += $row['stock']['closing'];
            $s['stockLockQty']         += $row['stock']['lockQty'];

            $s['orderQty']             += $row['order']['qty'];
            $s['orderKg']              += $row['order']['kgQty'];

            $s['returnQty']            += $row['return']['qty'];
            $s['returnKg']             += $row['return']['kgQty'];

            $s['orderAmount']          += $row['order']['amount'];
            $s['returnAmount']         += $row['return']['amount'];

            $s['paymentReceiveAmount'] += $row['paymentReceive']['amount'];

            $s['activeDealerCount']    += $row['dealers']['activeDealerCount'];
            $s['currentBalance']       += $row['dealers']['currentBalance'];
        }

        $s['netSalesQty']      = $s['orderQty'] - $s['returnQty'];
        $s['netSalesKg']       = $s['orderKg'] - $s['returnKg'];
        $s['netSalesAmount']   = $s['orderAmount'] - $s['returnAmount'];
        $s['dueAgainstPeriod'] = $s['netSalesAmount'] - $s['paymentReceiveAmount'];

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

    // private function sqlNum(string $column): string
    // {
    //     return "CASE
    //         WHEN NULLIF(TRIM({$column}::text), '') ~ '^-?[0-9]+(\\.[0-9]+)?$'
    //         THEN ({$column})::numeric
    //         ELSE 0
    //     END";
    // }

        private function sqlNum(string $column): string
    {
        return "CASE
            WHEN NULLIF(TRIM({$column}::text), '')
                ~ '^[-]{0,1}[0-9]+([.][0-9]+){0,1}$'
            THEN ({$column})::numeric
            ELSE 0
        END";
    }
}