<?php

namespace App\Http\Controllers\Api\Feed;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ViewSalesSummery;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class FeedSalesSummeryController extends Controller
{

    //with date range feedSaleTotal
    public function getFeedSalesSummary(Request $request)
    {
        $mode = $request->input('mode', 'today');
        $date = $request->input('date');

        $parsedDate = $date ? Carbon::parse($date) : Carbon::today();

        $query = DB::table('view_feed_order_summary')
            ->whereNull('order_deleted_at')
            ->where('order_status', 'approved');

        $startDate = $parsedDate->toDateString();
        $endDate = $parsedDate->toDateString();

        if ($mode === 'today') {
            $query->whereRaw('DATE("invoiceDate") = ?', [$parsedDate->toDateString()]);
        } elseif ($mode === 'weekly') {
            $startDate = $parsedDate->copy()->startOfWeek()->toDateString();
            $endDate = $parsedDate->copy()->endOfWeek()->toDateString();
            $query->whereRaw('DATE("invoiceDate") BETWEEN ? AND ?', [$startDate, $endDate]);
        } elseif ($mode === 'monthly') {
            $startDate = $parsedDate->copy()->startOfMonth()->toDateString();
            $endDate = $parsedDate->copy()->endOfMonth()->toDateString();
            $query->whereRaw('DATE("invoiceDate") BETWEEN ? AND ?', [$startDate, $endDate]);
        }

        $total = $query
            ->select('order_feedid', DB::raw('MAX("totalAmount") as "totalAmount"'))
            ->groupBy('order_feedid')
            ->get()
            ->sum('totalAmount');

        return response()->json([
            'data' => [
                'total' => (string) $total,
                'startDate' => $startDate,
                'endDate' => $endDate,
            ]
        ]);
    }

    //with date range eggSaleTotal
    public function getEggSalesSummary(Request $request)
    {
        $mode = $request->input('mode', 'today');
        $date = $request->input('date');

        $parsedDate = $date ? Carbon::parse($date) : Carbon::today();

        $query = DB::table('view_egg_order_summary')
            ->whereNull('order_deleted_at')
            ->where('order_status', 'approved');

        $startDate = $parsedDate->toDateString();
        $endDate = $parsedDate->toDateString();

        if ($mode === 'today') {
            $query->whereRaw('DATE("invoiceDate") = ?', [$parsedDate->toDateString()]);
        } elseif ($mode === 'weekly') {
            $startDate = $parsedDate->copy()->startOfWeek()->toDateString();
            $endDate = $parsedDate->copy()->endOfWeek()->toDateString();
            $query->whereRaw('DATE("invoiceDate") BETWEEN ? AND ?', [$startDate, $endDate]);
        } elseif ($mode === 'monthly') {
            $startDate = $parsedDate->copy()->startOfMonth()->toDateString();
            $endDate = $parsedDate->copy()->endOfMonth()->toDateString();
            $query->whereRaw('DATE("invoiceDate") BETWEEN ? AND ?', [$startDate, $endDate]);
        }

        $total = $query
            ->select('order_saleid', DB::raw('MAX("totalAmount") as "totalAmount"'))
            ->groupBy('order_saleid')
            ->get()
            ->sum('totalAmount');

        return response()->json([
            'data' => [
                'total' => (string) $total,
                'startDate' => $startDate,
                'endDate' => $endDate,
            ]
        ]);
    }


    // sector wise
    // public function getSectorWiseSalesTotal(Request $request)
    // {
    //     $startDate = $request->input('startDate');
    //     $endDate = $request->input('endDate');

    //     $start = $startDate ? Carbon::parse($startDate)->startOfDay() : Carbon::today()->startOfDay();
    //     $end = $endDate ? Carbon::parse($endDate)->endOfDay() : Carbon::today()->endOfDay();

    //     $result = DB::table('view_feed_order_summary')
    //     ->select(
    //         DB::raw('"salesPointId" as sectorId'),
    //         DB::raw('"salespointname" as sectorName'),
    //         DB::raw('SUM("totalAmount") as total')
    //     )
    //     ->whereNull('order_deleted_at')
    //     ->where('order_status', 'approved')
    //     ->whereBetween('invoiceDate', [$start, $end])
    //     ->groupBy(DB::raw('"salesPointId"'), DB::raw('"salespointname"'))
    //     ->get();

    //     return response()->json([
    //         'data' => $result,
    //         'startDate' => $start->toDateString(),
    //         'endDate' => $end->toDateString(),
    //     ]);
    // }

    //with date filter
    public function getSectorWiseSalesTotal(Request $request)
    {
        $startDate = $request->input('startDate');
        $endDate = $request->input('endDate');

        $start = $startDate ? Carbon::parse($startDate)->startOfDay() : Carbon::today()->startOfDay();
        $end = $endDate ? Carbon::parse($endDate)->endOfDay() : Carbon::today()->endOfDay();

        $result = DB::table('view_feed_order_summary')
            ->select(
                DB::raw('"salesPointId" as sectorId'),
                DB::raw('"salespointname" as sectorName'),
                DB::raw('SUM("totalAmount") as total')
            )
            ->whereNull('order_deleted_at')
            ->where('order_status', 'approved')
            ->whereBetween('invoiceDate', [$startDate, $endDate])
            ->groupBy(DB::raw('"salesPointId"'), DB::raw('"salespointname"'))
            ->get();


        return response()->json([
            'data' => $result,
            'startDate' => $start->toDateString(),
            'endDate' => $end->toDateString(),
        ]);
    }

    //total,paid,due
    public function getFeedSaleSummary(Request $request)
    {
        $startDate = $request->input('startDate', now()->toDateString());
        $endDate = $request->input('endDate', now()->toDateString());

        $summary = DB::table('view_feed_order_summary')
            ->selectRaw('
            SUM(COALESCE("totalAmount", 0)) AS total_sale,
            SUM(COALESCE("totalAmount", 0)) - SUM(COALESCE("dueAmount", 0)) AS paid_amount,
            SUM(COALESCE("dueAmount", 0)) AS due_amount
        ')
            ->whereNull('order_deleted_at')
            ->where('order_status', 'approved')
            ->whereBetween('invoiceDate', [$startDate . ' 00:00:00', $endDate . ' 23:59:59'])
            ->first();

        return response()->json([
            'data' => [
                'startDate' => $startDate,
                'endDate' => $endDate,
                'totalSale' => $summary?->total_sale ?? 0,
                'paidAmount' => $summary?->paid_amount ?? 0,
                'dueAmount' => $summary?->due_amount ?? 0,
            ]
        ]);
    }


    // FeedSalesReport sector wise
    public function getFeedOrderSummary0000(Request $request)
    {
        $query = DB::table('view_feed_order_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM(qty * "salePrice") as total_sale_amount, SUM(qty) as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'));

        // Filters
        // ✅ Only products under Feed category
        $query->whereIn('productId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Feed'); // Or ->where('categoryId', 1);
        });
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }

        if ($request->filled('productId')) {
            $query->where(DB::raw('"productId"'), $request->productId);
        }

        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }

        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $data = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        return response()->json([
            'success' => true,
            'data' => $data
        ]);
    }
    public function getFeedOrderSummaryold(Request $request)
    {
        $query = DB::table('view_feed_order_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM(qty * "salePrice") as total_sale_amount, SUM(qty) as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'));

        // ✅ Only products under Feed category
        $query->whereIn('productId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Feed'); // or ->where('categoryId', 1);
        });

        // Filters
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $query->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $saleData = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        /**
         * 🟨 Fetch matching feed return data from `view_feed_sale_return`
         */
        $returnQuery = DB::table('view_feed_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
            ])
            ->orderBy('returnDate', 'asc');

        // Same filters for return query
        if ($request->filled('sectorId')) {
            $returnQuery->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $returnQuery->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $returnQuery->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $returnQuery->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"returnDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // Add bagQty and rBagQty
        $returnRowsWithBags = $returnRows->map(function ($item) {
            $sw  = floatval($item->sizeOrWeight) ?: 0;
            $qty = floatval($item->qty) ?: 0;
            $rq  = floatval($item->rQty) ?: 0;

            $item->bagQty  = $sw > 0 ? round($qty / $sw, 2) : null;
            $item->rBagQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        $groupedReturns = $returnRowsWithBags->groupBy('return_id');

        return response()->json([
            'success' => true,
            'data' => $saleData,
            'returns' => $groupedReturns
        ]);
    }
    public function getFeedOrderSummary(Request $request)
    {
        $query = DB::table('view_feed_order_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM(qty * "salePrice") as total_sale_amount, SUM(qty) as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->where(DB::raw('"order_status"'), 'approved'); // ✅ Added

        // ✅ Only products under Feed category
        $query->whereIn('productId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Feed'); // or ->where('categoryId', 1);
        });

        // Filters
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $query->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $saleData = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        /**
         * 🟨 Fetch matching feed return data from `view_feed_sale_return`
         */
        $returnQuery = DB::table('view_feed_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
            ])
            ->where(DB::raw('"status"'), 'approved') // ✅ Added
            ->where('categoryId', 5)
            ->orderBy('returnDate', 'asc');

        // Same filters for return query
        if ($request->filled('sectorId')) {
            $returnQuery->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $returnQuery->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $returnQuery->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $returnQuery->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"returnDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // Add bagQty and rBagQty
        $returnRowsWithBags = $returnRows->map(function ($item) {
            $sw  = floatval($item->sizeOrWeight) ?: 0;
            $qty = floatval($item->qty) ?: 0;
            $rq  = floatval($item->rQty) ?: 0;

            $item->bagQty  = $sw > 0 ? round($qty / $sw, 2) : null;
            $item->rBagQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        $groupedReturns = $returnRowsWithBags->groupBy('return_id');

        return response()->json([
            'success' => true,
            'data' => $saleData,
            'returns' => $groupedReturns
        ]);
    }
    // fz
    public function getFertilizerOrderSummary(Request $request)
    {
        $query = DB::table('view_feed_order_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM(qty * "salePrice") as total_sale_amount, SUM(qty) as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->where(DB::raw('"order_status"'), 'approved'); // ✅ Added

        // ✅ Only products under Feed category
        $query->whereIn('productId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Fertilizer'); // or ->where('categoryId', 6);
        });

        // Filters
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $query->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $saleData = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        /**
         * 🟨 Fetch matching feed return data from `view_feed_sale_return`
         */
        $returnQuery = DB::table('view_feed_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
            ])
            ->where(DB::raw('"status"'), 'approved') // ✅ Added
            ->where('categoryId', 6)
            ->orderBy('returnDate', 'asc');

        // Same filters for return query
        if ($request->filled('sectorId')) {
            $returnQuery->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $returnQuery->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $returnQuery->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $returnQuery->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"returnDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // Add bagQty and rBagQty
        $returnRowsWithBags = $returnRows->map(function ($item) {
            $sw  = floatval($item->sizeOrWeight) ?: 0;
            $qty = floatval($item->qty) ?: 0;
            $rq  = floatval($item->rQty) ?: 0;

            $item->bagQty  = $sw > 0 ? round($qty / $sw, 2) : null;
            $item->rBagQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        $groupedReturns = $returnRowsWithBags->groupBy('return_id');

        return response()->json([
            'success' => true,
            'data' => $saleData,
            'returns' => $groupedReturns
        ]);
    }
    // fz

    // lb

    public function getLiveBirdOrderSummary(Request $request)
    {
        $query = DB::table('view_lb_order_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM(qty * "salePrice") as total_sale_amount, SUM(qty) as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->where(DB::raw('"order_status"'), 'approved');

        //  Only products under lb category
        $query->whereIn('productId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Live Bird');
        });

        // Filters
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $query->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $saleData = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        /**
         *  Fetch matching lb return data from `view_lb_sale_return`
         */
        $returnQuery = DB::table('view_lb_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->where('categoryId', 6)
            ->orderBy('returnDate', 'asc');

        // Same filters for return query
        if ($request->filled('sectorId')) {
            $returnQuery->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $returnQuery->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $returnQuery->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $returnQuery->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"returnDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        //
        $groupedReturns = $returnRows->groupBy('return_id');

        return response()->json([
            'success' => true,
            'data' => $saleData,
            'returns' => $groupedReturns
        ]);
    }
    // lb
    // ws

    public function getWastageOrderSummary(Request $request)
    {
        $query = DB::table('view_lb_order_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM(qty * "salePrice") as total_sale_amount, SUM(qty) as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->where(DB::raw('"order_status"'), 'approved');

        //  Only products under ws category
        $query->whereIn('productId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Wastage'); // or ->where('categoryId', 7);
        });

        // Filters
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $query->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $saleData = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"productId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        /**
         * Fetch matching return data from `view_lb_sale_return
         */
        $returnQuery = DB::table('view_lb_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->where('categoryId', 7)
            ->orderBy('returnDate', 'asc');

        // Same filters for return query
        if ($request->filled('sectorId')) {
            $returnQuery->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $returnQuery->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $returnQuery->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $returnQuery->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"returnDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        //  grouped
        $groupedReturns = $returnRows->groupBy('return_id');

        return response()->json([
            'success' => true,
            'data' => $saleData,
            'returns' => $groupedReturns
        ]);
    }

    // ws
    public function getFeedDepotSummary000(Request $request)
    {
        $request->validate([
            'sectorId'        => 'nullable',
            'productId'       => 'nullable',
            'salesPerson'     => 'nullable',
            'dealerId'        => 'nullable',
            'startDate'       => 'nullable|date',
            'endDate'         => 'nullable|date|after_or_equal:startDate',
            'returnDateBasis' => 'nullable|in:returnDate,invoiceDate',
            'debug'           => 'nullable|boolean',
        ]);

        $startDate = $request->input('startDate');
        $endDate   = $request->input('endDate');

        // return date basis: default returnDate (recommended)
        $returnDateBasis = $request->input('returnDateBasis', 'returnDate');
        $returnDateCol   = $returnDateBasis === 'invoiceDate' ? 'invoiceDate' : 'returnDate';

        // common filter applier
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $colExpr) {
                if (!$request->has($reqKey)) continue;

                $val = $request->input($reqKey);

                if (is_array($val)) {
                    $vals = array_values(array_filter($val, fn($v) => $v !== '' && $v !== null));
                    if (count($vals)) {
                        $builder->whereIn(DB::raw($colExpr), $vals);
                    }
                } else {
                    if ($val === '' || $val === null) continue;
                    $builder->where(DB::raw($colExpr), $val);
                }
            }
        };

        // filters map
        $filters = [
            'sectorId'    => '"salesPointId"',
            'productId'   => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];

        // ---------------------------------------------------------
        // SALES BASE QUERY (invoice date wise)
        // ---------------------------------------------------------
        $salesBase = DB::table('view_feed_order_summary')
            ->where(DB::raw('"order_status"'), 'approved')
            ->where(DB::raw('"saleCategoryId"'), 5);

        $applyFilters($salesBase, $filters);

        if ($startDate && $endDate) {
            $salesBase->whereBetween(
                DB::raw('DATE("invoiceDate")'),
                [$startDate, $endDate]
            );
        }

        // Summary
        $summary = (clone $salesBase)
            ->selectRaw(
                '"productId","productname",
             SUM("qty")::numeric AS total_qty,
             ROUND(SUM("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)), 2) AS total_bag_qty,
             ROUND(SUM(("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0)), 2) AS total_amount,
             COALESCE(ROUND(
                ( SUM( ("qty"::numeric/NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0) )
                    FILTER (WHERE "qty"::numeric > 0) )
                /
                NULLIF( SUM( ("qty"::numeric/NULLIF("sizeOrWeight"::numeric,0)) )
                    FILTER (WHERE "qty"::numeric > 0), 0 )
             , 2), 0) AS avg_price'
            )
            ->groupBy(DB::raw('"productId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        // Detail
        $detail = (clone $salesBase)
            ->whereRaw('"qty"::numeric > 0')
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->selectRaw(
                '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date,
             "productId","productname","dealerId","dealername",
             "salesPerson","sizeOrWeight","salePrice",
             SUM("qty")::numeric AS total_qty,
             ROUND(SUM("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)), 2) AS total_bag_qty,
             ROUND(SUM(("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0)), 2) AS total_amount'
            )
            ->groupBy(DB::raw(
                '"salesPointId","salespointname", DATE("invoiceDate"),
             "productId","productname","dealerId","dealername",
             "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->get();

        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'bags'   => round((float) ($summary->sum('total_bag_qty') ?? 0), 2),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        // ---------------------------------------------------------
        // RETURNS BASE QUERY (default: returnDate wise)
        // ---------------------------------------------------------
        $returnBase = DB::table('view_feed_sale_return')
            ->where(DB::raw('"status"'), 'approved')
            ->where(DB::raw('"categoryId"'), 5);

        $applyFilters($returnBase, $filters);

        if ($startDate && $endDate) {
            $returnBase->whereBetween(
                DB::raw('DATE("' . $returnDateCol . '")'),
                [$startDate, $endDate]
            );
        }

        $returnRows = (clone $returnBase)
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
            ])
            ->orderBy(DB::raw('DATE("returnDate")'), 'asc')
            ->get();

        // map with bag calculations
        $returnRowsWithBag = $returnRows->map(function ($item) {
            $sw    = (float) ($item->sizeOrWeight ?: 0);
            $qtyKg = (float) ($item->qty ?: 0);   // original sale qty (kg)
            $rKg   = (float) ($item->rQty ?: 0);  // return qty (kg)
            $price = (float) ($item->salePrice ?: 0); // price per bag

            $saleBagQty   = $sw > 0 ? round($qtyKg / $sw, 2) : 0;
            $returnBagQty = $sw > 0 ? round($rKg / $sw, 2) : 0;

            // backward compatibility with existing frontend keys
            $item->saleBagQty   = $saleBagQty;
            $item->returnBagQty = $returnBagQty;
            $item->bagQty       = $saleBagQty;
            $item->rBagQty      = $returnBagQty;

            $item->bagAmount  = round($saleBagQty * $price, 2);
            $item->rBagAmount = round($returnBagQty * $price, 2);

            return $item;
        });

        $groupedReturns = $returnRowsWithBag->groupBy(function ($r) {
            return (string)($r->return_id ?? 'unknown');
        });

        $returnGrand = [
            'bagQty'     => round((float) $returnRowsWithBag->sum('bagQty'), 2),     // sale bags from return rows
            'rBagQty'    => round((float) $returnRowsWithBag->sum('rBagQty'), 2),    // actual return bags
            'bagAmount'  => round((float) $returnRowsWithBag->sum('bagAmount'), 2),
            'rBagAmount' => round((float) $returnRowsWithBag->sum('rBagAmount'), 2),
        ];

        // ---------------------------------------------------------
        // Debug payload (optional)
        // call with ?debug=1
        // ---------------------------------------------------------
        $debug = null;
        if ($request->boolean('debug') && $startDate && $endDate) {
            $retDebugBase = DB::table('view_feed_sale_return')
                ->where(DB::raw('"status"'), 'approved')
                ->where(DB::raw('"categoryId"'), 5);

            $applyFilters($retDebugBase, $filters);

            $byInvoiceCount = (clone $retDebugBase)
                ->whereBetween(DB::raw('DATE("invoiceDate")'), [$startDate, $endDate])
                ->count();

            $byReturnCount = (clone $retDebugBase)
                ->whereBetween(DB::raw('DATE("returnDate")'), [$startDate, $endDate])
                ->count();

            $missingIfInvoiceFilter = (clone $retDebugBase)
                ->whereBetween(DB::raw('DATE("returnDate")'), [$startDate, $endDate])
                ->whereRaw('( "invoiceDate" IS NULL OR DATE("invoiceDate") < ? OR DATE("invoiceDate") > ? )', [$startDate, $endDate])
                ->selectRaw('"saleReturnId","saleId","invoiceDate","returnDate","productId","productname","rQty","sizeOrWeight"')
                ->limit(30)
                ->get();

            $debug = [
                'returnDateBasis_used' => $returnDateCol,
                'returns_count_by_invoiceDate_range' => $byInvoiceCount,
                'returns_count_by_returnDate_range'  => $byReturnCount,
                'rows_in_returnDate_range_but_outside_invoiceDate_range' => $missingIfInvoiceFilter,
            ];
        }

        return response()->json([
            'success'     => true,
            'summary'     => $summary,
            'detail'      => $detail,
            'grand'       => $grand,
            'filters'     => [
                'sectorId'        => $request->input('sectorId'),
                'productId'       => $request->input('productId'),
                'salesPerson'     => $request->input('salesPerson'),
                'dealerId'        => $request->input('dealerId'),
                'startDate'       => $startDate,
                'endDate'         => $endDate,
                'returnDateBasis' => $returnDateCol,
            ],
            'returns'     => $groupedReturns,
            'returnGrand' => $returnGrand,
            'debug'       => $debug,
        ]);
    }

    public function getFeedDepotSummary(Request $request)
    {
        $request->validate([
            'sectorId'        => 'nullable',
            'productId'       => 'nullable',
            'salesPerson'     => 'nullable',
            'dealerId'        => 'nullable',
            'startDate'       => 'nullable|date',
            'endDate'         => 'nullable|date|after_or_equal:startDate',
            'returnDateBasis' => 'nullable|in:returnDate,invoiceDate',
            'debug'           => 'nullable|boolean',
        ]);

        $startDate = $request->input('startDate');
        $endDate   = $request->input('endDate');

        // return date basis: default returnDate (recommended)
        $returnDateBasis = $request->input('returnDateBasis', 'returnDate');
        $returnDateCol   = $returnDateBasis === 'invoiceDate' ? 'invoiceDate' : 'returnDate';

        // common filter applier
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $colExpr) {
                if (!$request->has($reqKey)) continue;

                $val = $request->input($reqKey);

                if (is_array($val)) {
                    $vals = array_values(array_filter($val, fn($v) => $v !== '' && $v !== null));
                    if (count($vals)) {
                        $builder->whereIn(DB::raw($colExpr), $vals);
                    }
                } else {
                    if ($val === '' || $val === null) continue;
                    $builder->where(DB::raw($colExpr), $val);
                }
            }
        };

        // filters map
        $filters = [
            'sectorId'    => '"salesPointId"',
            'productId'   => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];

        // ---------------------------------------------------------
        // SALES BASE QUERY (invoice date wise)
        // ---------------------------------------------------------
        $salesBase = DB::table('view_feed_order_summary')
            ->where(DB::raw('"order_status"'), 'approved')
            ->where(DB::raw('"saleCategoryId"'), 5);

        $applyFilters($salesBase, $filters);

        if ($startDate && $endDate) {
            $salesBase->whereBetween(
                DB::raw('DATE("invoiceDate")'),
                [$startDate, $endDate]
            );
        }

        // Summary
        $summary = (clone $salesBase)
            ->selectRaw('
    "productId",
    "productname",

    SUM("qty")::numeric AS total_qty,

    ROUND(
        SUM(
            "qty"::numeric /
            NULLIF("sizeOrWeight"::numeric, 0)
        ), 2
    ) AS total_bag_qty,

    ROUND(
        SUM(
            ("qty"::numeric /
            NULLIF("sizeOrWeight"::numeric, 0))
            * COALESCE("salePrice"::numeric, 0)
        ), 2
    ) AS total_amount,

    COALESCE(
        ROUND(
            SUM(
                ("qty"::numeric /
                NULLIF("sizeOrWeight"::numeric, 0))
                * COALESCE("salePrice"::numeric, 0)
            ) FILTER (WHERE "qty"::numeric > 0)
            /
            NULLIF(
                SUM(
                    "qty"::numeric /
                    NULLIF("sizeOrWeight"::numeric, 0)
                ) FILTER (WHERE "qty"::numeric > 0),
                0
            ),
            2
        ),
        0
    ) AS avg_price
')
            ->selectRaw('
    ROUND(
        MIN("salePrice"::numeric)
        FILTER (WHERE "qty"::numeric > 0),
        2
    ) AS min_price
')
            ->selectRaw('
    ROUND(
        MAX("salePrice"::numeric)
        FILTER (WHERE "qty"::numeric > 0),
        2
    ) AS max_price
')
            ->groupBy(
                DB::raw('"productId"'),
                DB::raw('"productname"')
            )
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        // Detail
        $detail = (clone $salesBase)
            ->whereRaw('"qty"::numeric > 0')
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->selectRaw(
                '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date,
             "productId","productname","dealerId","dealername",
             "salesPerson","sizeOrWeight","salePrice",
             SUM("qty")::numeric AS total_qty,
             ROUND(SUM("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)), 2) AS total_bag_qty,
             ROUND(SUM(("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0)), 2) AS total_amount'
            )
            ->groupBy(DB::raw(
                '"salesPointId","salespointname", DATE("invoiceDate"),
             "productId","productname","dealerId","dealername",
             "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->get();

        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'bags'   => round((float) ($summary->sum('total_bag_qty') ?? 0), 2),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        // ---------------------------------------------------------
        // RETURNS BASE QUERY (default: returnDate wise)
        // ---------------------------------------------------------
        $returnBase = DB::table('view_feed_sale_return')
            ->where(DB::raw('"status"'), 'approved')
            ->where(DB::raw('"categoryId"'), 5);

        $applyFilters($returnBase, $filters);

        if ($startDate && $endDate) {
            $returnBase->whereBetween(
                DB::raw('DATE("' . $returnDateCol . '")'),
                [$startDate, $endDate]
            );
        }

        $returnRows = (clone $returnBase)
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
            ])
            ->orderBy(DB::raw('DATE("returnDate")'), 'asc')
            ->get();

        // map with bag calculations
        $returnRowsWithBag = $returnRows->map(function ($item) {
            $sw    = (float) ($item->sizeOrWeight ?: 0);
            $qtyKg = (float) ($item->qty ?: 0);   // original sale qty (kg)
            $rKg   = (float) ($item->rQty ?: 0);  // return qty (kg)
            $price = (float) ($item->salePrice ?: 0); // price per bag

            $saleBagQty   = $sw > 0 ? round($qtyKg / $sw, 2) : 0;
            $returnBagQty = $sw > 0 ? round($rKg / $sw, 2) : 0;

            // backward compatibility with existing frontend keys
            $item->saleBagQty   = $saleBagQty;
            $item->returnBagQty = $returnBagQty;
            $item->bagQty       = $saleBagQty;
            $item->rBagQty      = $returnBagQty;

            $item->bagAmount  = round($saleBagQty * $price, 2);
            $item->rBagAmount = round($returnBagQty * $price, 2);

            return $item;
        });

        $groupedReturns = $returnRowsWithBag->groupBy(function ($r) {
            return (string)($r->return_id ?? 'unknown');
        });

        $returnGrand = [
            'bagQty'     => round((float) $returnRowsWithBag->sum('bagQty'), 2),     // sale bags from return rows
            'rBagQty'    => round((float) $returnRowsWithBag->sum('rBagQty'), 2),    // actual return bags
            'bagAmount'  => round((float) $returnRowsWithBag->sum('bagAmount'), 2),
            'rBagAmount' => round((float) $returnRowsWithBag->sum('rBagAmount'), 2),
        ];

        // ---------------------------------------------------------
        // Debug payload (optional)
        // call with ?debug=1
        // ---------------------------------------------------------
        $debug = null;
        if ($request->boolean('debug') && $startDate && $endDate) {
            $retDebugBase = DB::table('view_feed_sale_return')
                ->where(DB::raw('"status"'), 'approved')
                ->where(DB::raw('"categoryId"'), 5);

            $applyFilters($retDebugBase, $filters);

            $byInvoiceCount = (clone $retDebugBase)
                ->whereBetween(DB::raw('DATE("invoiceDate")'), [$startDate, $endDate])
                ->count();

            $byReturnCount = (clone $retDebugBase)
                ->whereBetween(DB::raw('DATE("returnDate")'), [$startDate, $endDate])
                ->count();

            $missingIfInvoiceFilter = (clone $retDebugBase)
                ->whereBetween(DB::raw('DATE("returnDate")'), [$startDate, $endDate])
                ->whereRaw('( "invoiceDate" IS NULL OR DATE("invoiceDate") < ? OR DATE("invoiceDate") > ? )', [$startDate, $endDate])
                ->selectRaw('"saleReturnId","saleId","invoiceDate","returnDate","productId","productname","rQty","sizeOrWeight"')
                ->limit(30)
                ->get();

            $debug = [
                'returnDateBasis_used' => $returnDateCol,
                'returns_count_by_invoiceDate_range' => $byInvoiceCount,
                'returns_count_by_returnDate_range'  => $byReturnCount,
                'rows_in_returnDate_range_but_outside_invoiceDate_range' => $missingIfInvoiceFilter,
            ];
        }

        return response()->json([
            'success'     => true,
            'summary'     => $summary,
            'detail'      => $detail,
            'grand'       => $grand,
            'filters'     => [
                'sectorId'        => $request->input('sectorId'),
                'productId'       => $request->input('productId'),
                'salesPerson'     => $request->input('salesPerson'),
                'dealerId'        => $request->input('dealerId'),
                'startDate'       => $startDate,
                'endDate'         => $endDate,
                'returnDateBasis' => $returnDateCol,
            ],
            'returns'     => $groupedReturns,
            'returnGrand' => $returnGrand,
            'debug'       => $debug,
        ]);
    }

    public function getFzDepotSummary(Request $request)
    {
        $q = DB::table('view_feed_order_summary')
            ->where(DB::raw('"order_status"'), 'approved')
            ->where(DB::raw('"saleCategoryId"'), 6);
        // 🔹 Filters apply function
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $col) {
                if (!$request->has($reqKey)) continue;

                $val = $request->input($reqKey);

                if (is_array($val)) {
                    $vals = array_values(array_filter($val, fn($v) => $v !== '' && $v !== null));
                    if (count($vals)) $builder->whereIn(DB::raw($col), $vals);
                } else {
                    if ($val === '' || $val === null) continue;
                    $builder->where(DB::raw($col), $val);
                }
            }
        };

        // 🔹 Filters map
        $filters = [
            'sectorId'    => '"salesPointId"',
            'productId'   => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($q, $filters);

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $q->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        // 🔹 Summary part
        $summary = (clone $q)->selectRaw(
            '"productId","productname",
         SUM("qty")::numeric AS total_qty,
         ROUND(SUM("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)), 2) AS total_bag_qty,
         ROUND(SUM(("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0)), 2) AS total_amount,

         /* ✅ Avg price:  */
         COALESCE(ROUND(
            ( SUM( ("qty"::numeric/NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0) )
                FILTER (WHERE "qty"::numeric > 0) )
            /
            NULLIF( SUM( ("qty"::numeric/NULLIF("sizeOrWeight"::numeric,0)) )
                FILTER (WHERE "qty"::numeric > 0), 0 )
         , 2), 0) AS avg_price'
        )
            ->groupBy(DB::raw('"productId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        // 🔹 Detail part
        $detail = (clone $q)
            ->whereRaw('"qty"::numeric > 0')
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->selectRaw(
                '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date,
         "productId","productname","dealerId","dealername",
         "salesPerson","sizeOrWeight","salePrice",
         SUM("qty")::numeric AS total_qty,
         ROUND(SUM("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)), 2) AS total_bag_qty,
         ROUND(SUM(("qty"::numeric / NULLIF("sizeOrWeight"::numeric,0)) * COALESCE("salePrice"::numeric,0)), 2) AS total_amount'
            )
            ->groupBy(DB::raw(
                '"salesPointId","salespointname", DATE("invoiceDate"),
         "productId","productname","dealerId","dealername",
         "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->get();

        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'bags'   => round((float) ($summary->sum('total_bag_qty') ?? 0), 2),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        // 🔹 Return part
        $returnQuery = DB::table('view_feed_sale_return')
            ->where(DB::raw('"categoryId"'), 6)
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'sizeOrWeight',
                'qty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->orderBy('returnDate', 'asc');

        $applyFilters($returnQuery, $filters);

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        $returnRowsWithBag = $returnRows->map(function ($item) {
            $sw = (float) ($item->sizeOrWeight ?: 0);
            $qty = (float) ($item->qty ?: 0);
            $rq  = (float) ($item->rQty ?: 0);
            $price = (float) ($item->salePrice ?: 0);

            $item->bagQty     = $sw > 0 ? round($qty / $sw, 2) : 0;
            $item->rBagQty    = $sw > 0 ? round($rq / $sw, 2) : 0;
            $item->bagAmount  = $item->bagQty  * $price;
            $item->rBagAmount = $item->rBagQty * $price;
            return $item;
        });

        $groupedReturns = $returnRowsWithBag->groupBy('return_id');
        $returnGrand = [
            'bagQty'     => round($returnRowsWithBag->sum('bagQty'), 2),
            'rBagQty'    => round($returnRowsWithBag->sum('rBagQty'), 2),
            'bagAmount'  => round($returnRowsWithBag->sum('bagAmount'), 2),
            'rBagAmount' => round($returnRowsWithBag->sum('rBagAmount'), 2),
        ];

        return response()->json([
            'success'     => true,
            'summary'     => $summary,
            'detail'      => $detail,
            'grand'       => $grand,
            'filters'     => [
                'sectorId'    => $request->input('sectorId'),
                'productId'   => $request->input('productId'),
                'salesPerson' => $request->input('salesPerson'),
                'dealerId'    => $request->input('dealerId'),
                'startDate'   => $request->input('startDate'),
                'endDate'     => $request->input('endDate'),
            ],
            'returns'     => $groupedReturns,
            'returnGrand' => $returnGrand,
        ]);
    }

    //
    public function getLbDepotSummary(Request $request)
    {
        $catId = (int) ($request->input('categoryId', 2));

        // Base query (only approved sales)
        $q = DB::table('view_lb_order_summary')
            ->whereRaw('LOWER("order_status") = ?', ['approved'])
            ->where(DB::raw('"saleCategoryId"'), $catId);

        // Filters apply helper
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $col) {
                $val = $request->input($reqKey);

                // ignore empty / null / "__ALL__"
                if ($val === null || $val === '' || $val === '__ALL__') continue;

                if (is_array($val)) {
                    $vals = array_values(array_filter($val, fn($v) => $v !== '' && $v !== null && $v !== '__ALL__'));
                    if (count($vals)) $builder->whereIn(DB::raw($col), $vals);
                } else {
                    $builder->where(DB::raw($col), $val);
                }
            }
        };

        // Filters map
        $filters = [
            'sectorId'    => '"salesPointId"',
            'productId'   => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($q, $filters);

        //  Date filter (timestamp-safe) — date wise
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $start = Carbon::parse($request->startDate)->toDateString();
            $end   = Carbon::parse($request->endDate)->toDateString();
            $q->whereBetween(DB::raw('DATE("invoiceDate")'), [$start, $end]);
        }

        $summary = (clone $q)
            ->selectRaw('
            "productId","productname",
            SUM("qty")::numeric AS total_kg_qty,
            ROUND(SUM( ("qty"::numeric) * COALESCE("salePrice"::numeric,0) ), 2) AS total_amount,
            COALESCE(ROUND(
                ( SUM( ("qty"::numeric) * COALESCE("salePrice"::numeric,0) )
                    FILTER (WHERE "qty"::numeric > 0) )
                /
                NULLIF( SUM("qty"::numeric) FILTER (WHERE "qty"::numeric > 0), 0 )
            , 2), 0) AS avg_price
        ')
            ->groupBy(DB::raw('"productId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        /**
         *  DETAIL
         */
        $detail = (clone $q)
            ->whereRaw('"qty"::numeric > 0')
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->selectRaw('
            "salesPointId","salespointname", DATE("invoiceDate") AS invoice_date,
            "productId","productname","dealerId","dealername",
            "salesPerson","salePrice",
            SUM("qty")::numeric AS total_kg_qty,
            ROUND(SUM( ("qty"::numeric) * COALESCE("salePrice"::numeric,0) ), 2) AS total_amount
        ')
            ->groupBy(DB::raw('
            "salesPointId","salespointname", DATE("invoiceDate"),
            "productId","productname","dealerId","dealername",
            "salesPerson","salePrice"
        '))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->get();

        $grand = [
            'kg'     => round((float) ($summary->sum('total_kg_qty') ?? 0), 2),
            'amount' => round((float) ($summary->sum('total_amount') ?? 0), 2),
        ];

        /**
         *  RETURN PART
         */
        $returnQuery = DB::table('view_lb_sale_return')
            ->where(DB::raw('"categoryId"'), $catId)
            ->whereRaw('LOWER("status") = ?', ['approved'])
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'qty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
                'sizeOrWeight',
            ])
            ->orderBy('returnDate', 'asc');

        $applyFilters($returnQuery, $filters);

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $start = Carbon::parse($request->startDate)->toDateString();
            $end   = Carbon::parse($request->endDate)->toDateString();
            $returnQuery->whereBetween(DB::raw('DATE("invoiceDate")'), [$start, $end]);
        }

        $returnRows = $returnQuery->get();

        // KG mapping
        $returnRowsWithKg = $returnRows->map(function ($item) {
            $rq    = (float) ($item->rQty ?: 0);      //  return kg
            $price = (float) ($item->salePrice ?: 0);

            $item->rKgQty    = round($rq, 2);
            $item->rKgAmount = round($rq * $price, 2);

            return $item;
        });

        $groupedReturns = $returnRowsWithKg->groupBy('return_id');

        $returnGrand = [
            'rKgQty'    => round((float) $returnRowsWithKg->sum('rKgQty'), 2),
            'rKgAmount' => round((float) $returnRowsWithKg->sum('rKgAmount'), 2),
        ];

        return response()->json([
            'success'     => true,
            'categoryId'  => $catId,

            'summary'     => $summary,
            'detail'      => $detail,
            'grand'       => $grand,

            'filters'     => [
                'sectorId'    => $request->input('sectorId'),
                'productId'   => $request->input('productId'),
                'salesPerson' => $request->input('salesPerson'),
                'dealerId'    => $request->input('dealerId'),
                'startDate'   => $request->input('startDate'),
                'endDate'     => $request->input('endDate'),
            ],

            'returns'     => $groupedReturns,
            'returnGrand' => $returnGrand,
        ]);
    }


    //
    public function getWsDepotSummary(Request $request)
    {
        $catId = (int) ($request->input('categoryId', 7));

        // Base query (only approved sales)
        $q = DB::table('view_lb_order_summary')
            ->whereRaw('LOWER("order_status") = ?', ['approved'])
            ->where(DB::raw('"saleCategoryId"'), $catId);

        // Filters apply helper
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $col) {
                $val = $request->input($reqKey);

                // ignore empty / null / "__ALL__"
                if ($val === null || $val === '' || $val === '__ALL__') continue;

                if (is_array($val)) {
                    $vals = array_values(array_filter($val, fn($v) => $v !== '' && $v !== null && $v !== '__ALL__'));
                    if (count($vals)) $builder->whereIn(DB::raw($col), $vals);
                } else {
                    $builder->where(DB::raw($col), $val);
                }
            }
        };

        // Filters map
        $filters = [
            'sectorId'    => '"salesPointId"',
            'productId'   => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($q, $filters);

        //  Date filter (timestamp-safe) — date wise
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $start = Carbon::parse($request->startDate)->toDateString();
            $end   = Carbon::parse($request->endDate)->toDateString();
            $q->whereBetween(DB::raw('DATE("invoiceDate")'), [$start, $end]);
        }

        $summary = (clone $q)
            ->selectRaw('
            "productId","productname",
            SUM("qty")::numeric AS total_kg_qty,
            ROUND(SUM( ("qty"::numeric) * COALESCE("salePrice"::numeric,0) ), 2) AS total_amount,
            COALESCE(ROUND(
                ( SUM( ("qty"::numeric) * COALESCE("salePrice"::numeric,0) )
                    FILTER (WHERE "qty"::numeric > 0) )
                /
                NULLIF( SUM("qty"::numeric) FILTER (WHERE "qty"::numeric > 0), 0 )
            , 2), 0) AS avg_price
        ')
            ->groupBy(DB::raw('"productId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        /**
         *  DETAIL
         */
        $detail = (clone $q)
            ->whereRaw('"qty"::numeric > 0')
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->selectRaw('
            "salesPointId","salespointname", DATE("invoiceDate") AS invoice_date,
            "productId","productname","dealerId","dealername",
            "salesPerson","salePrice",
            SUM("qty")::numeric AS total_kg_qty,
            ROUND(SUM( ("qty"::numeric) * COALESCE("salePrice"::numeric,0) ), 2) AS total_amount
        ')
            ->groupBy(DB::raw('
            "salesPointId","salespointname", DATE("invoiceDate"),
            "productId","productname","dealerId","dealername",
            "salesPerson","salePrice"
        '))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->get();

        $grand = [
            'kg'     => round((float) ($summary->sum('total_kg_qty') ?? 0), 2),
            'amount' => round((float) ($summary->sum('total_amount') ?? 0), 2),
        ];

        /**
         *  RETURN PART
         */
        $returnQuery = DB::table('view_lb_sale_return')
            ->where(DB::raw('"categoryId"'), $catId)
            ->whereRaw('LOWER("status") = ?', ['approved'])
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'feed_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productname',
                'qty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
                'sizeOrWeight',
            ])
            ->orderBy('returnDate', 'asc');

        $applyFilters($returnQuery, $filters);

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $start = Carbon::parse($request->startDate)->toDateString();
            $end   = Carbon::parse($request->endDate)->toDateString();
            $returnQuery->whereBetween(DB::raw('DATE("invoiceDate")'), [$start, $end]);
        }

        $returnRows = $returnQuery->get();

        // KG mapping
        $returnRowsWithKg = $returnRows->map(function ($item) {
            $rq    = (float) ($item->rQty ?: 0);      //  return kg
            $price = (float) ($item->salePrice ?: 0);

            $item->rKgQty    = round($rq, 2);
            $item->rKgAmount = round($rq * $price, 2);

            return $item;
        });

        $groupedReturns = $returnRowsWithKg->groupBy('return_id');

        $returnGrand = [
            'rKgQty'    => round((float) $returnRowsWithKg->sum('rKgQty'), 2),
            'rKgAmount' => round((float) $returnRowsWithKg->sum('rKgAmount'), 2),
        ];

        return response()->json([
            'success'     => true,
            'categoryId'  => $catId,

            'summary'     => $summary,
            'detail'      => $detail,
            'grand'       => $grand,

            'filters'     => [
                'sectorId'    => $request->input('sectorId'),
                'productId'   => $request->input('productId'),
                'salesPerson' => $request->input('salesPerson'),
                'dealerId'    => $request->input('dealerId'),
                'startDate'   => $request->input('startDate'),
                'endDate'     => $request->input('endDate'),
            ],

            'returns'     => $groupedReturns,
            'returnGrand' => $returnGrand,
        ]);
    }



    public function getChicksOrderSummary(Request $request)
    {
        $query = DB::table('view_chicks_sales_summary')
            ->selectRaw(
                '"salesPointId", "salespointname", DATE("invoiceDate") as invoice_date, ' .
                    '"pId", "productname", "dealerId", "dealername", "salesPerson", "sizeOrWeight","salePrice", ' .
                    'SUM("saleQty" * "salePrice") as total_sale_amount, SUM("saleQty") as total_qty'
            )
            ->whereNotNull(DB::raw('"salesPointId"'))
            ->where(DB::raw('"status"'), 'approved'); // ✅ Added

        // ✅ Only products under Chicks category
        $query->whereIn('pId', function ($subquery) {
            $subquery->select('id')
                ->from('products')
                ->where('salecategoryname', 'Chicks'); // or ->where('categoryId', 1);
        });

        // Filters
        if ($request->filled('sectorId')) {
            $query->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('pId')) {
            $query->where(DB::raw('"pId"'), $request->pId);
        }
        if ($request->filled('salesPerson')) {
            $query->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $query->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $saleData = $query
            ->groupBy(DB::raw(
                '"salesPointId", "salespointname", DATE("invoiceDate"), ' .
                    '"pId", "productname", "dealerId", "dealername", "salesPerson","sizeOrWeight","salePrice"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate(500);

        /**
         * 🟨 Fetch matching feed return data from `view_chicks_sale_return`
         */
        $returnQuery = DB::table('view_chicks_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'chicks_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productName',
                'sizeOrWeight',
                'sQty',
                'rQty',
                'salePrice',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->orderBy('returnDate', 'asc');

        // Same filters for return query
        if ($request->filled('sectorId')) {
            $returnQuery->where(DB::raw('"salesPointId"'), $request->sectorId);
        }
        if ($request->filled('productId')) {
            $returnQuery->where(DB::raw('"productId"'), $request->productId);
        }
        if ($request->filled('salesPerson')) {
            $returnQuery->where(DB::raw('"salesPerson"'), $request->salesPerson);
        }
        if ($request->filled('dealerId')) {
            $returnQuery->where(DB::raw('"dealerId"'), $request->dealerId);
        }
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"returnDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // Add bagQty and rBagQty
        $returnRowsWithBox = $returnRows->map(function ($item) {
            $sw  = floatval($item->sizeOrWeight) ?: 0;
            $sQty = floatval($item->sQty) ?: 0;
            $rq  = floatval($item->rQty) ?: 0;

            $item->boxQty  = $sw > 0 ? round($sQty / $sw, 2) : null;
            $item->rBoxQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        $groupedReturns = $returnRowsWithBox->groupBy('return_id');

        return response()->json([
            'success' => true,
            'data' => $saleData,
            'returns' => $groupedReturns
        ]);
    }


    //
    public function getChicksHatchSummary000(Request $request)
    {
        // ---------- Base sales (approved only) ----------
        $q = DB::table('view_chicks_sales_summary')
            ->where(DB::raw('"status"'), 'approved');

        // helper: apply single/array filters
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $col) {
                if ($request->has($reqKey)) {
                    $val = $request->input($reqKey);
                    if (is_array($val) && count($val)) {
                        $builder->whereIn(DB::raw($col), $val);
                    } elseif ($val !== null && $val !== '') {
                        $builder->where(DB::raw($col), $val);
                    }
                }
            }
        };

        // same filter set for sales
        $salesFilters = [
            'sectorId'    => '"salesPointId"',
            'pId'         => '"pId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($q, $salesFilters);

        // date filter on sales (invoiceDate)
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $q->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        // ---------- Product-wise summary (single table) ----------
        $summary = (clone $q)
            ->selectRaw(
                '"pId","productname", ' .
                    'SUM("saleQty")::numeric AS total_qty, ' .
                    'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount, ' .
                    'CASE WHEN SUM(("saleQty")::numeric) > 0 ' .
                    '     THEN ROUND( SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) / NULLIF(SUM(("saleQty")::numeric),0), 2 ) ' .
                    '     ELSE 0 END AS avg_price'
            )
            ->groupBy(DB::raw('"pId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        // ---------- Detail table (for grouped ALL views + expand rows) ----------
        $detail = (clone $q)
            ->selectRaw(
                '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date, ' .
                    '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice", ' . '"batchNo",' .
                    'SUM("saleQty")::numeric AS total_qty, ' .
                    'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount'
            )
            ->groupBy(DB::raw(
                '"salesPointId","salespointname", DATE("invoiceDate"), ' .
                    '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice",' .
                    '"batchNo"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate($request->input('limit', 500));

        // ---------- Grand (header) ----------
        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        // ======================================================================
        //                              RETURNS
        // ======================================================================
        $returnQuery = DB::table('view_chicks_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'chicks_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productName',
                'sizeOrWeight',
                'sQty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
                'batchNo',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->orderBy('returnDate', 'asc');

        // same filter set for returns (note: pId -> productId)
        $returnFilters = [
            'sectorId'    => '"salesPointId"',
            'pId'         => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($returnQuery, $returnFilters);

        // also accept productId explicitly (alias)
        if ($request->has('productId') && !$request->has('pId')) {
            $v = $request->input('productId');
            if (is_array($v) && count($v)) {
                $returnQuery->whereIn(DB::raw('"productId"'), $v);
            } elseif ($v !== null && $v !== '') {
                $returnQuery->where(DB::raw('"productId"'), $v);
            }
        }

        // date filter on returns (returnDate)
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // compute box quantities (optional; unchanged)
        $returnRowsWithBox = $returnRows->map(function ($item) {
            $sw   = (float) ($item->sizeOrWeight ?: 0);
            $sQty = (float) ($item->sQty ?: 0);
            $rq   = (float) ($item->rQty ?: 0);

            $item->boxQty  = $sw > 0 ? round($sQty / $sw, 2) : null;
            $item->rBoxQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        // keep same grouped shape for FE
        $groupedReturns = $returnRowsWithBox->groupBy('return_id');

        // ---------- Response ----------
        return response()->json([
            'success' => true,
            'summary' => $summary,
            'detail'  => $detail,
            'grand'   => $grand,
            'filters' => [
                'sectorId'    => $request->input('sectorId'),
                'pId'         => $request->input('pId'),
                'salesPerson' => $request->input('salesPerson'),
                'dealerId'    => $request->input('dealerId'),
                'startDate'   => $request->input('startDate'),
                'endDate'     => $request->input('endDate'),
            ],
            'returns' => $groupedReturns,
        ]);
    }

    public function getChicksHatchSummaryMain(Request $request)
    {
        // ---------- Base sales (approved only) ----------
        $q = DB::table('view_chicks_sales_summary')
            ->where(DB::raw('"status"'), 'approved');
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $col) {
                if ($request->has($reqKey)) {
                    $val = $request->input($reqKey);

                    // NEW: normalize arrays and strip ALL sentinels
                    if (is_array($val)) {
                        $vals = array_values(array_filter($val, function ($x) {
                            return !in_array($x, ['__ALL__', 'ALL', 'All', 'all'], true);
                        }));
                        if (count($vals)) {
                            $builder->whereIn(DB::raw($col), $vals);
                        }
                        // if empty after stripping, we skip filtering (treat as ALL)
                    } elseif ($val !== null && $val !== '' && !in_array($val, ['__ALL__', 'ALL', 'All', 'all'], true)) {
                        $builder->where(DB::raw($col), $val);
                    }
                }
            }
        };

        // same filter set for sales
        $salesFilters = [
            'sectorId'    => '"salesPointId"',
            'pId'         => '"pId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($q, $salesFilters);

        // date filter on sales (invoiceDate)
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $q->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        // ---------- Product-wise summary (single table) ----------
        $summary = (clone $q)
            ->selectRaw(
                '"pId","productname", ' .
                    'SUM("saleQty")::numeric AS total_qty, ' .
                    'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount, ' .
                    'CASE WHEN SUM(("saleQty")::numeric) > 0 ' .
                    '     THEN ROUND( SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) / NULLIF(SUM(("saleQty")::numeric),0), 2 ) ' .
                    '     ELSE 0 END AS avg_price'
            )
            ->groupBy(DB::raw('"pId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        // ---------- Detail table (for grouped ALL views + expand rows) ----------
        $detail = (clone $q)
            ->selectRaw(
                '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date, ' .
                    '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice", ' . '"batchNo",' .
                    'SUM("saleQty")::numeric AS total_qty, ' .
                    'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount'
            )
            ->groupBy(DB::raw(
                '"salesPointId","salespointname", DATE("invoiceDate"), ' .
                    '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice",' .
                    '"batchNo"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->paginate($request->input('limit', 5600));

        // ---------- Grand (header) ----------
        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        // ======================================================================
        //                              RETURNS
        // ======================================================================
        $returnQuery = DB::table('view_chicks_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'chicks_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productName',
                'sizeOrWeight',
                'sQty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
                'batchNo',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->orderBy('returnDate', 'asc');

        // same filter set for returns (note: pId -> productId)
        $returnFilters = [
            'sectorId'    => '"salesPointId"',
            'pId'         => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($returnQuery, $returnFilters);

        // also accept productId explicitly (alias)
        if ($request->has('productId') && !$request->has('pId')) {
            $v = $request->input('productId');
            if (is_array($v) && count($v)) {
                $returnQuery->whereIn(DB::raw('"productId"'), $v);
            } elseif ($v !== null && $v !== '') {
                $returnQuery->where(DB::raw('"productId"'), $v);
            }
        }

        // date filter on returns (returnDate)
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // compute box quantities (optional; unchanged)
        $returnRowsWithBox = $returnRows->map(function ($item) {
            $sw   = (float) ($item->sizeOrWeight ?: 0);
            $sQty = (float) ($item->sQty ?: 0);
            $rq   = (float) ($item->rQty ?: 0);

            $item->boxQty  = $sw > 0 ? round($sQty / $sw, 2) : null;
            $item->rBoxQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        // keep same grouped shape for FE
        $groupedReturns = $returnRowsWithBox->groupBy('return_id');

        // ---------- Response ----------
        return response()->json([
            'success' => true,
            'summary' => $summary,
            'detail'  => $detail,
            'grand'   => $grand,
            'filters' => [
                'sectorId'    => $request->input('sectorId'),
                'pId'         => $request->input('pId'),
                'salesPerson' => $request->input('salesPerson'),
                'dealerId'    => $request->input('dealerId'),
                'startDate'   => $request->input('startDate'),
                'endDate'     => $request->input('endDate'),
            ],
            'returns' => $groupedReturns,
        ]);
    }


    public function getChicksHatchSummary(Request $request)
    {
        // ---------- Base sales (approved only) ----------
        $q = DB::table('view_chicks_sales_summary')
            ->where(DB::raw('"status"'), 'approved');
        $applyFilters = function ($builder, array $map) use ($request) {
            foreach ($map as $reqKey => $col) {
                if ($request->has($reqKey)) {
                    $val = $request->input($reqKey);

                    // NEW: normalize arrays and strip ALL sentinels
                    if (is_array($val)) {
                        $vals = array_values(array_filter($val, function ($x) {
                            return !in_array($x, ['__ALL__', 'ALL', 'All', 'all'], true);
                        }));
                        if (count($vals)) {
                            $builder->whereIn(DB::raw($col), $vals);
                        }
                        // if empty after stripping, we skip filtering (treat as ALL)
                    } elseif ($val !== null && $val !== '' && !in_array($val, ['__ALL__', 'ALL', 'All', 'all'], true)) {
                        $builder->where(DB::raw($col), $val);
                    }
                }
            }
        };

        // same filter set for sales
        $salesFilters = [
            'sectorId'    => '"salesPointId"',
            'pId'         => '"pId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($q, $salesFilters);

        // date filter on sales (invoiceDate)
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $q->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        // ---------- Product-wise summary (single table) ----------
        $summary = (clone $q)
            ->selectRaw(
                '"pId","productname", ' .
                    'SUM("saleQty")::numeric AS total_qty, ' .
                    'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount, ' .
                    'CASE WHEN SUM(("saleQty")::numeric) > 0 ' .
                    '     THEN ROUND( SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) / NULLIF(SUM(("saleQty")::numeric),0), 2 ) ' .
                    '     ELSE 0 END AS avg_price'
            )
            ->groupBy(DB::raw('"pId","productname"'))
            ->orderBy(DB::raw('"productname"'), 'asc')
            ->get();

        // ---------- Detail table (for grouped ALL views + expand rows) ----------
        // $detail = (clone $q)
        //     ->selectRaw(
        //         '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date, ' .
        //         '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice", ' . '"batchNo",' .
        //         'SUM("saleQty")::numeric AS total_qty, ' .
        //         'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount'
        //     )
        //     ->groupBy(DB::raw(
        //         '"salesPointId","salespointname", DATE("invoiceDate"), ' .
        //         '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice",' .
        //         '"batchNo"'
        //     ))
        //     ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
        //     ->paginate($request->input('limit', 5600));

        $detailRows = (clone $q)
            ->selectRaw(
                '"salesPointId","salespointname", DATE("invoiceDate") AS invoice_date, ' .
                    '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice", ' . '"batchNo",' .
                    'SUM("saleQty")::numeric AS total_qty, ' .
                    'SUM(("saleQty")::numeric * COALESCE(("salePrice")::numeric,0)) AS total_amount'
            )
            ->groupBy(DB::raw(
                '"salesPointId","salespointname", DATE("invoiceDate"), ' .
                    '"pId","productname","dealerId","dealername","salesPerson","spname","sizeOrWeight","salePrice",' .
                    '"batchNo"'
            ))
            ->orderBy(DB::raw('DATE("invoiceDate")'), 'asc')
            ->get();

        $detail = [
            'data'         => $detailRows,
            'current_page' => 1,
            'per_page'     => $detailRows->count(),
            'total'        => $detailRows->count(),
            'last_page'    => 1,
        ];

        // ---------- Grand (header) ----------
        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        // ======================================================================
        //                              RETURNS
        // ======================================================================
        $returnQuery = DB::table('view_chicks_sale_return')
            ->select([
                'return_id',
                'saleReturnId',
                'saleId',
                'chicks_order_code',
                'invoiceDate',
                'returnDate',
                'dealername',
                'productId',
                'productName',
                'sizeOrWeight',
                'sQty',
                'rQty',
                'salePrice',
                'salesPointId',
                'salesPerson',
                'dealerId',
                'batchNo',
            ])
            ->where(DB::raw('"status"'), 'approved')
            ->orderBy('returnDate', 'asc');

        // same filter set for returns (note: pId -> productId)
        $returnFilters = [
            'sectorId'    => '"salesPointId"',
            'pId'         => '"productId"',
            'salesPerson' => '"salesPerson"',
            'dealerId'    => '"dealerId"',
        ];
        $applyFilters($returnQuery, $returnFilters);

        // also accept productId explicitly (alias)
        if ($request->has('productId') && !$request->has('pId')) {
            $v = $request->input('productId');
            if (is_array($v) && count($v)) {
                $returnQuery->whereIn(DB::raw('"productId"'), $v);
            } elseif ($v !== null && $v !== '') {
                $returnQuery->where(DB::raw('"productId"'), $v);
            }
        }

        // date filter on returns (returnDate)
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery->whereBetween(DB::raw('"invoiceDate"'), [$request->startDate, $request->endDate]);
        }

        $returnRows = $returnQuery->get();

        // compute box quantities (optional; unchanged)
        $returnRowsWithBox = $returnRows->map(function ($item) {
            $sw   = (float) ($item->sizeOrWeight ?: 0);
            $sQty = (float) ($item->sQty ?: 0);
            $rq   = (float) ($item->rQty ?: 0);

            $item->boxQty  = $sw > 0 ? round($sQty / $sw, 2) : null;
            $item->rBoxQty = $sw > 0 ? round($rq  / $sw, 2) : null;

            return $item;
        });

        // keep same grouped shape for FE
        $groupedReturns = $returnRowsWithBox->groupBy('return_id');

        // ---------- Response ----------
        return response()->json([
            'success' => true,
            'summary' => $summary,
            'detail'  => $detail,
            'grand'   => $grand,
            'filters' => [
                'sectorId'    => $request->input('sectorId'),
                'pId'         => $request->input('pId'),
                'salesPerson' => $request->input('salesPerson'),
                'dealerId'    => $request->input('dealerId'),
                'startDate'   => $request->input('startDate'),
                'endDate'     => $request->input('endDate'),
            ],
            'returns' => $groupedReturns,
        ]);
    }

    //
    public function getEggTotalSalesSummary(Request $request)
    {
        /*
    |--------------------------------------------------------------------------
    | Normalize filter values
    |--------------------------------------------------------------------------
    */
        $normalizeFilterValues = function ($value): array {
            $allValues = ['__ALL__', 'ALL', 'All', 'all'];

            if (is_array($value)) {
                return array_values(array_filter($value, function ($item) use ($allValues) {
                    return $item !== null
                        && $item !== ''
                        && !in_array($item, $allValues, true);
                }));
            }

            if (
                $value === null ||
                $value === '' ||
                in_array($value, $allValues, true)
            ) {
                return [];
            }

            return [$value];
        };

        /*
    |--------------------------------------------------------------------------
    | Apply normal filters
    |--------------------------------------------------------------------------
    */
        $applyFilters = function ($builder, array $filterMap) use (
            $request,
            $normalizeFilterValues
        ) {
            foreach ($filterMap as $requestKey => $column) {
                if (!$request->has($requestKey)) {
                    continue;
                }

                $values = $normalizeFilterValues($request->input($requestKey));

                if (count($values) === 1) {
                    $builder->where($column, $values[0]);
                } elseif (count($values) > 1) {
                    $builder->whereIn($column, $values);
                }
            }
        };

        /*
    |--------------------------------------------------------------------------
    | Employee filter values
    |--------------------------------------------------------------------------
    | Frontend sends employeeId / employeeId[].
    | Egg views store that employee ID in salesPerson.
    */
        $employeeRequestKey = null;

        if ($request->has('employeeId')) {
            $employeeRequestKey = 'employeeId';
        } elseif ($request->has('salesPerson')) {
            // Backward compatibility.
            $employeeRequestKey = 'salesPerson';
        }

        $employeeValues = [];

        if ($employeeRequestKey !== null) {
            $employeeValues = array_map(
                'strval',
                $normalizeFilterValues($request->input($employeeRequestKey))
            );
        }

        /*
    |--------------------------------------------------------------------------
    | Unique employee lookup
    |--------------------------------------------------------------------------
    | sales_employees_flat.id is the flat-row ID.
    | sales_employees_flat.employeeId is the actual employee ID stored in
    | view_egg_order_summary.salesPerson and view_egg_sale_return.salesPerson.
    */
        $employeeLookup = DB::table('sales_employees_flat')
            ->selectRaw(
                '"employeeId", MAX("employeeName") AS "employeeName"'
            )
            ->whereNotNull('employeeId')
            ->groupBy('employeeId');

        /*
    |--------------------------------------------------------------------------
    | Base approved egg sales query
    |--------------------------------------------------------------------------
    */
        $query = DB::table('view_egg_order_summary as eos')
            ->leftJoinSub(
                clone $employeeLookup,
                'sef',
                function ($join) {
                    $join->on(
                        DB::raw('"sef"."employeeId"::text'),
                        '=',
                        DB::raw('TRIM("eos"."salesPerson"::text)')
                    );
                }
            )
            ->where('eos.type', 'order')
            ->where('eos.order_status', 'approved')
            ->whereNull('eos.order_deleted_at');

        $applyFilters($query, [
            'sectorId' => 'eos.salesPointId',
            'pId'      => 'eos.productId',
            'dealerId' => 'eos.dealerId',
        ]);

        // Employee filter: compare the actual employeeId to view.salesPerson.
        if (count($employeeValues) === 1) {
            $query->where(
                DB::raw('TRIM("eos"."salesPerson"::text)'),
                '=',
                $employeeValues[0]
            );
        } elseif (count($employeeValues) > 1) {
            $query->whereIn(
                DB::raw('TRIM("eos"."salesPerson"::text)'),
                $employeeValues
            );
        }

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query
                ->whereDate('eos.invoiceDate', '>=', $request->startDate)
                ->whereDate('eos.invoiceDate', '<=', $request->endDate);
        }

        /*
    |--------------------------------------------------------------------------
    | Product-wise summary
    |--------------------------------------------------------------------------
    */
        $summary = (clone $query)
            ->selectRaw(
                '
            eos."productId" AS "pId",
            eos."productname" AS productname,
            SUM(COALESCE(eos."qty", 0)::numeric) AS total_qty,
            SUM(
                COALESCE(eos."qty", 0)::numeric
                * COALESCE(eos."salePrice", 0)::numeric
            ) AS total_amount,
            CASE
                WHEN SUM(COALESCE(eos."qty", 0)::numeric) > 0
                THEN ROUND(
                    SUM(
                        COALESCE(eos."qty", 0)::numeric
                        * COALESCE(eos."salePrice", 0)::numeric
                    )
                    / NULLIF(SUM(COALESCE(eos."qty", 0)::numeric), 0),
                    2
                )
                ELSE 0
            END AS avg_price
            '
            )
            ->groupBy('eos.productId', 'eos.productname')
            ->orderBy('eos.productname', 'asc')
            ->get();

        /*
    |--------------------------------------------------------------------------
    | Detail rows for grouping and collapse
    |--------------------------------------------------------------------------
    */
        $detailRows = (clone $query)
            ->selectRaw(
                '
            eos."salesPointId",
            eos."salespointname" AS salespointname,
            DATE(eos."invoiceDate") AS invoice_date,

            eos."productId" AS "pId",
            eos."productname" AS productname,

            eos."dealerId",
            eos."dealername" AS dealername,

            eos."salesPerson",
            eos."salesPerson" AS "employeeId",

            COALESCE(
                sef."employeeName",
                eos."salesPerson"::text
            ) AS spname,

            COALESCE(
                sef."employeeName",
                eos."salesPerson"::text
            ) AS "employeeName",

            eos."sizeorweight" AS "sizeOrWeight",
            eos."unitId",
            eos."unitname" AS "unitName",
            eos."salePrice",
            eos."unitBatchNo" AS "batchNo",

            SUM(COALESCE(eos."qty", 0)::numeric) AS total_qty,
            SUM(
                COALESCE(eos."qty", 0)::numeric
                * COALESCE(eos."salePrice", 0)::numeric
            ) AS total_amount
            '
            )
            ->groupByRaw(
                '
            eos."salesPointId",
            eos."salespointname",
            DATE(eos."invoiceDate"),

            eos."productId",
            eos."productname",

            eos."dealerId",
            eos."dealername",

            eos."salesPerson",
            sef."employeeName",

            eos."sizeorweight",
            eos."unitId",
            eos."unitname",
            eos."salePrice",
            eos."unitBatchNo"
            '
            )
            ->orderByRaw('DATE(eos."invoiceDate") ASC')
            ->get();

        $detail = [
            'data'         => $detailRows,
            'current_page' => 1,
            'per_page'     => $detailRows->count(),
            'total'        => $detailRows->count(),
            'last_page'    => 1,
        ];

        $grand = [
            'qty'    => (float) ($summary->sum('total_qty') ?? 0),
            'amount' => (float) ($summary->sum('total_amount') ?? 0),
        ];

        /*
    |--------------------------------------------------------------------------
    | Approved egg returns
    |--------------------------------------------------------------------------
    */
        $returnQuery = DB::table('view_egg_sale_return as er')
            ->leftJoinSub(
                clone $employeeLookup,
                'sef',
                function ($join) {
                    $join->on(
                        DB::raw('"sef"."employeeId"::text'),
                        '=',
                        DB::raw('TRIM("er"."salesPerson"::text)')
                    );
                }
            )
            ->selectRaw(
                '
            er."return_id",
            er."saleReturnId",
            er."saleId",
            er."egg_order_code",

            er."invoiceDate",
            er."returnDate",

            er."dealerId",
            er."dealername" AS dealername,

            er."productId",
            er."productname" AS "productName",

            er."sizeOrWeight",
            er."qty" AS "sQty",
            er."rQty",
            er."salePrice",

            er."salesPointId",
            er."salespointname" AS salespointname,

            er."salesPerson",
            er."salesPerson" AS "employeeId",

            COALESCE(
                sef."employeeName",
                er."salesPerson"::text
            ) AS spname,

            COALESCE(
                sef."employeeName",
                er."salesPerson"::text
            ) AS "employeeName",

            er."unitId",
            er."unitname" AS "unitName",
            NULL::text AS "batchNo"
            '
            )
            ->where('er.status', 'approved')
            ->whereNull('er.deleted_at')
            ->orderBy('er.returnDate', 'asc');

        $applyFilters($returnQuery, [
            'sectorId' => 'er.salesPointId',
            'pId'      => 'er.productId',
            'dealerId' => 'er.dealerId',
        ]);

        if (count($employeeValues) === 1) {
            $returnQuery->where(
                DB::raw('TRIM("er"."salesPerson"::text)'),
                '=',
                $employeeValues[0]
            );
        } elseif (count($employeeValues) > 1) {
            $returnQuery->whereIn(
                DB::raw('TRIM("er"."salesPerson"::text)'),
                $employeeValues
            );
        }

        // Optional productId alias.
        if ($request->has('productId') && !$request->has('pId')) {
            $productValues = $normalizeFilterValues($request->input('productId'));

            if (count($productValues) === 1) {
                $returnQuery->where('er.productId', $productValues[0]);
            } elseif (count($productValues) > 1) {
                $returnQuery->whereIn('er.productId', $productValues);
            }
        }

        // Same date behavior as the Chicks report: original invoice date.
        if ($request->filled('startDate') && $request->filled('endDate')) {
            $returnQuery
                ->whereDate('er.invoiceDate', '>=', $request->startDate)
                ->whereDate('er.invoiceDate', '<=', $request->endDate);
        }

        $returnRows = $returnQuery->get();

        $returnRowsWithBox = $returnRows->map(function ($item) {
            $sizeOrWeight = (float) ($item->sizeOrWeight ?? 0);
            $saleQty      = (float) ($item->sQty ?? 0);
            $returnQty    = (float) ($item->rQty ?? 0);

            $item->boxQty = $sizeOrWeight > 0
                ? round($saleQty / $sizeOrWeight, 2)
                : null;

            $item->rBoxQty = $sizeOrWeight > 0
                ? round($returnQty / $sizeOrWeight, 2)
                : null;

            return $item;
        });

        $groupedReturns = $returnRowsWithBox->groupBy('return_id');

        return response()->json([
            'success' => true,
            'summary' => $summary,
            'detail'  => $detail,
            'grand'   => $grand,
            'filters' => [
                'sectorId' => $request->input('sectorId'),
                'pId' => $request->input('pId'),
                'employeeId' => $request->input(
                    'employeeId',
                    $request->input('salesPerson')
                ),
                'salesPerson' => $request->input(
                    'employeeId',
                    $request->input('salesPerson')
                ),
                'dealerId'  => $request->input('dealerId'),
                'startDate' => $request->input('startDate'),
                'endDate'   => $request->input('endDate'),
            ],
            'returns' => $groupedReturns,
        ]);
    }

    public function getEggPeriodSalesSummary(Request $request)
    {
        /*
    |--------------------------------------------------------------------------
    | Validate period type
    |--------------------------------------------------------------------------
    */

        $periodType = strtolower(
            (string) $request->input('periodType', 'daily')
        );

        $allowedPeriods = [
            'daily',
            'weekly',
            'monthly',
            'yearly',
        ];

        if (!in_array($periodType, $allowedPeriods, true)) {
            $periodType = 'daily';
        }


        /*
    |--------------------------------------------------------------------------
    | Normalize filter values
    |--------------------------------------------------------------------------
    */

        $normalizeFilterValues = function ($value): array {
            $allValues = [
                '__ALL__',
                'ALL',
                'All',
                'all',
            ];

            if (is_array($value)) {
                return array_values(
                    array_filter(
                        $value,
                        function ($item) use ($allValues) {
                            return $item !== null
                                && $item !== ''
                                && !in_array($item, $allValues, true);
                        }
                    )
                );
            }

            if (
                $value === null ||
                $value === '' ||
                in_array($value, $allValues, true)
            ) {
                return [];
            }

            return [$value];
        };


        /*
    |--------------------------------------------------------------------------
    | Normal filter helper
    |--------------------------------------------------------------------------
    */

        $applyFilters = function ($builder, array $filterMap) use (
            $request,
            $normalizeFilterValues
        ) {
            foreach ($filterMap as $requestKey => $column) {
                if (!$request->has($requestKey)) {
                    continue;
                }

                $values = $normalizeFilterValues(
                    $request->input($requestKey)
                );

                if (count($values) === 1) {
                    $builder->where(
                        $column,
                        $values[0]
                    );
                } elseif (count($values) > 1) {
                    $builder->whereIn(
                        $column,
                        $values
                    );
                }
            }
        };


        /*
    |--------------------------------------------------------------------------
    | Employee filter
    |--------------------------------------------------------------------------
    */

        $employeeRequestKey = null;

        if ($request->has('employeeId')) {
            $employeeRequestKey = 'employeeId';
        } elseif ($request->has('salesPerson')) {
            $employeeRequestKey = 'salesPerson';
        }

        $employeeValues = [];

        if ($employeeRequestKey !== null) {
            $employeeValues = array_map(
                'strval',
                $normalizeFilterValues(
                    $request->input($employeeRequestKey)
                )
            );
        }


        /*
    |--------------------------------------------------------------------------
    | Employee lookup
    |--------------------------------------------------------------------------
    */

        $employeeLookup = DB::table('sales_employees_flat')
            ->selectRaw(
                '"employeeId",
             MAX("employeeName") AS "employeeName"'
            )
            ->whereNotNull('employeeId')
            ->groupBy('employeeId');


        /*
    |--------------------------------------------------------------------------
    | Sales base query
    |--------------------------------------------------------------------------
    */

        $salesQuery = DB::table(
            'view_egg_order_summary as eos'
        )
            ->leftJoinSub(
                clone $employeeLookup,
                'sef',
                function ($join) {
                    $join->on(
                        DB::raw('"sef"."employeeId"::text'),
                        '=',
                        DB::raw(
                            'TRIM("eos"."salesPerson"::text)'
                        )
                    );
                }
            )
            ->where('eos.type', 'order')
            ->where('eos.order_status', 'approved')
            ->whereNull('eos.order_deleted_at');


        /*
    |--------------------------------------------------------------------------
    | Sales filters
    |--------------------------------------------------------------------------
    */

        $applyFilters(
            $salesQuery,
            [
                'sectorId' => 'eos.salesPointId',
                'pId'      => 'eos.productId',
                'dealerId' => 'eos.dealerId',
            ]
        );


        /*
    |--------------------------------------------------------------------------
    | Sales employee filter
    |--------------------------------------------------------------------------
    */

        if (count($employeeValues) === 1) {
            $salesQuery->where(
                DB::raw(
                    'TRIM("eos"."salesPerson"::text)'
                ),
                '=',
                $employeeValues[0]
            );
        } elseif (count($employeeValues) > 1) {
            $salesQuery->whereIn(
                DB::raw(
                    'TRIM("eos"."salesPerson"::text)'
                ),
                $employeeValues
            );
        }


        /*
    |--------------------------------------------------------------------------
    | Sales date filter
    |--------------------------------------------------------------------------
    */

        if (
            $request->filled('startDate') &&
            $request->filled('endDate')
        ) {
            $salesQuery
                ->whereDate(
                    'eos.invoiceDate',
                    '>=',
                    $request->startDate
                )
                ->whereDate(
                    'eos.invoiceDate',
                    '<=',
                    $request->endDate
                );
        }


        /*
    |--------------------------------------------------------------------------
    | Sales detail rows
    |--------------------------------------------------------------------------
    |
    | Same detail structure as existing Total Egg Sales Report.
    |
    */

        $salesDetails = (clone $salesQuery)
            ->selectRaw(
                '
            eos."salesPointId",
            eos."salespointname" AS salespointname,

            DATE(eos."invoiceDate") AS invoice_date,

            eos."productId" AS "pId",
            eos."productname" AS productname,

            eos."dealerId",
            eos."dealername" AS dealername,

            eos."salesPerson",
            eos."salesPerson" AS "employeeId",

            COALESCE(
                sef."employeeName",
                eos."salesPerson"::text
            ) AS spname,

            COALESCE(
                sef."employeeName",
                eos."salesPerson"::text
            ) AS "employeeName",

            eos."sizeorweight" AS "sizeOrWeight",

            eos."unitId",
            eos."unitname" AS "unitName",

            eos."salePrice",

            eos."unitBatchNo" AS "batchNo",

            SUM(
                COALESCE(
                    eos."qty",
                    0
                )::numeric
            ) AS total_qty,

            SUM(
                COALESCE(
                    eos."qty",
                    0
                )::numeric
                *
                COALESCE(
                    eos."salePrice",
                    0
                )::numeric
            ) AS total_amount
            '
            )
            ->groupByRaw(
                '
            eos."salesPointId",
            eos."salespointname",

            DATE(eos."invoiceDate"),

            eos."productId",
            eos."productname",

            eos."dealerId",
            eos."dealername",

            eos."salesPerson",
            sef."employeeName",

            eos."sizeorweight",

            eos."unitId",
            eos."unitname",

            eos."salePrice",

            eos."unitBatchNo"
            '
            )
            ->orderByRaw(
                'DATE(eos."invoiceDate") ASC'
            )
            ->get();


        /*
    |--------------------------------------------------------------------------
    | Return query
    |--------------------------------------------------------------------------
    */

        $returnQuery = DB::table(
            'view_egg_sale_return as er'
        )
            ->leftJoinSub(
                clone $employeeLookup,
                'sef',
                function ($join) {
                    $join->on(
                        DB::raw(
                            '"sef"."employeeId"::text'
                        ),
                        '=',
                        DB::raw(
                            'TRIM("er"."salesPerson"::text)'
                        )
                    );
                }
            )
            ->selectRaw(
                '
            er."return_id",
            er."saleReturnId",
            er."saleId",

            er."invoiceDate",
            er."returnDate",

            er."dealerId",
            er."dealername" AS dealername,

            er."productId",
            er."productname" AS "productName",

            er."sizeOrWeight",

            er."qty" AS "sQty",
            er."rQty",
            er."salePrice",

            er."salesPointId",
            er."salespointname" AS salespointname,

            er."salesPerson",
            er."salesPerson" AS "employeeId",

            COALESCE(
                sef."employeeName",
                er."salesPerson"::text
            ) AS spname,

            er."unitId",
            er."unitname" AS "unitName"
            '
            )
            ->where(
                'er.status',
                'approved'
            )
            ->whereNull(
                'er.deleted_at'
            );


        /*
    |--------------------------------------------------------------------------
    | Return filters
    |--------------------------------------------------------------------------
    */

        $applyFilters(
            $returnQuery,
            [
                'sectorId' => 'er.salesPointId',
                'pId'      => 'er.productId',
                'dealerId' => 'er.dealerId',
            ]
        );


        /*
    |--------------------------------------------------------------------------
    | Return employee filter
    |--------------------------------------------------------------------------
    */

        if (count($employeeValues) === 1) {
            $returnQuery->where(
                DB::raw(
                    'TRIM("er"."salesPerson"::text)'
                ),
                '=',
                $employeeValues[0]
            );
        } elseif (count($employeeValues) > 1) {
            $returnQuery->whereIn(
                DB::raw(
                    'TRIM("er"."salesPerson"::text)'
                ),
                $employeeValues
            );
        }


        /*
    |--------------------------------------------------------------------------
    | Return date filter
    |--------------------------------------------------------------------------
    |
    | Same logic as existing report:
    | return belongs to original invoice date.
    |
    */

        if (
            $request->filled('startDate') &&
            $request->filled('endDate')
        ) {
            $returnQuery
                ->whereDate(
                    'er.invoiceDate',
                    '>=',
                    $request->startDate
                )
                ->whereDate(
                    'er.invoiceDate',
                    '<=',
                    $request->endDate
                );
        }

        $returnRows = $returnQuery
            ->orderBy(
                'er.invoiceDate',
                'asc'
            )
            ->get();


        /*
    |--------------------------------------------------------------------------
    | Weekly anchor
    |--------------------------------------------------------------------------
    |
    | Weekly means:
    |
    | startDate -> +6 days
    | +7 days   -> +13 days
    |
    | NOT calendar Monday-Sunday.
    |
    */

        $weeklyAnchor = null;

        if ($request->filled('startDate')) {
            $weeklyAnchor = Carbon::parse(
                $request->startDate
            )->startOfDay();
        } elseif ($salesDetails->count() > 0) {
            $weeklyAnchor = Carbon::parse(
                $salesDetails
                    ->first()
                    ->invoice_date
            )->startOfDay();
        }


        /*
    |--------------------------------------------------------------------------
    | Selected ending date
    |--------------------------------------------------------------------------
    */

        $selectedEndDate = null;

        if ($request->filled('endDate')) {
            $selectedEndDate = Carbon::parse(
                $request->endDate
            )->endOfDay();
        }


        /*
    |--------------------------------------------------------------------------
    | Period helper
    |--------------------------------------------------------------------------
    */

        $getPeriod = function ($date) use (
            $periodType,
            $weeklyAnchor,
            $selectedEndDate
        ) {
            $invoiceDate = Carbon::parse(
                $date
            )->startOfDay();

            /*
        | Daily
        */
            if ($periodType === 'daily') {
                $start = $invoiceDate->copy();
                $end   = $invoiceDate->copy();

                return [
                    'key' => $start->format(
                        'Y-m-d'
                    ),

                    'label' => $start->format(
                        'd/m/Y'
                    ),

                    'start' => $start->format(
                        'Y-m-d'
                    ),

                    'end' => $end->format(
                        'Y-m-d'
                    ),
                ];
            }


            /*
        | Weekly
        */
            if ($periodType === 'weekly') {
                $anchor = $weeklyAnchor
                    ? $weeklyAnchor->copy()
                    : $invoiceDate->copy();

                $daysDiff = $anchor->diffInDays(
                    $invoiceDate,
                    false
                );

                $weekIndex = (int) floor(
                    $daysDiff / 7
                );

                $start = $anchor
                    ->copy()
                    ->addDays(
                        $weekIndex * 7
                    );

                $end = $start
                    ->copy()
                    ->addDays(6);

                if (
                    $selectedEndDate &&
                    $end->greaterThan(
                        $selectedEndDate
                    )
                ) {
                    $end = $selectedEndDate
                        ->copy()
                        ->startOfDay();
                }

                return [
                    'key' => 'week-'
                        . $start->format(
                            'Y-m-d'
                        ),

                    'label' =>
                    $start->format(
                        'd/m/Y'
                    )
                        . ' - '
                        . $end->format(
                            'd/m/Y'
                        ),

                    'start' => $start->format(
                        'Y-m-d'
                    ),

                    'end' => $end->format(
                        'Y-m-d'
                    ),
                ];
            }


            /*
        | Monthly
        */
            if ($periodType === 'monthly') {
                $start = $invoiceDate
                    ->copy()
                    ->startOfMonth();

                $end = $invoiceDate
                    ->copy()
                    ->endOfMonth();

                return [
                    'key' => $start->format(
                        'Y-m'
                    ),

                    'label' => $start->format(
                        'F Y'
                    ),

                    'start' => $start->format(
                        'Y-m-d'
                    ),

                    'end' => $end->format(
                        'Y-m-d'
                    ),
                ];
            }


            /*
        | Yearly
        */
            $start = $invoiceDate
                ->copy()
                ->startOfYear();

            $end = $invoiceDate
                ->copy()
                ->endOfYear();

            return [
                'key' => $start->format(
                    'Y'
                ),

                'label' => $start->format(
                    'Y'
                ),

                'start' => $start->format(
                    'Y-m-d'
                ),

                'end' => $end->format(
                    'Y-m-d'
                ),
            ];
        };


        /*
    |--------------------------------------------------------------------------
    | Return totals by Period + Product
    |--------------------------------------------------------------------------
    */

        $returnsByPeriodProduct = [];

        foreach ($returnRows as $returnRow) {
            $period = $getPeriod(
                $returnRow->invoiceDate
            );

            $productId = (string)
            $returnRow->productId;

            $returnKey =
                $period['key']
                . '::'
                . $productId;

            $returnQty = (float) (
                $returnRow->rQty ?? 0
            );

            $returnPrice = (float) (
                $returnRow->salePrice ?? 0
            );

            if (
                !isset(
                    $returnsByPeriodProduct[$returnKey]
                )
            ) {
                $returnsByPeriodProduct[$returnKey] = [
                    'qty' => 0,
                    'amount' => 0,
                ];
            }

            $returnsByPeriodProduct[$returnKey]['qty'] += $returnQty;

            $returnsByPeriodProduct[$returnKey]['amount'] +=
                $returnQty
                *
                $returnPrice;
        }


        /*
    |--------------------------------------------------------------------------
    | Exact returns for collapse detail
    |--------------------------------------------------------------------------
    |
    | Include sale price in key to reduce wrong matching.
    |
    */

        $exactReturns = [];

        foreach ($returnRows as $returnRow) {
            $date = Carbon::parse(
                $returnRow->invoiceDate
            )->format('Y-m-d');

            $key = implode(
                '::',
                [
                    (string) (
                        $returnRow->productId ?? ''
                    ),

                    (string) (
                        $returnRow->dealerId ?? ''
                    ),

                    (string) (
                        $returnRow->salesPointId ?? ''
                    ),

                    trim(
                        (string) (
                            $returnRow->salesPerson ?? ''
                        )
                    ),

                    $date,

                    number_format(
                        (float) (
                            $returnRow->salePrice ?? 0
                        ),
                        4,
                        '.',
                        ''
                    ),
                ]
            );

            if (!isset($exactReturns[$key])) {
                $exactReturns[$key] = [
                    'qty' => 0,
                    'amount' => 0,
                ];
            }

            $returnQty = (float) (
                $returnRow->rQty ?? 0
            );

            $salePrice = (float) (
                $returnRow->salePrice ?? 0
            );

            $exactReturns[$key]['qty'] +=
                $returnQty;

            $exactReturns[$key]['amount'] +=
                $returnQty
                *
                $salePrice;
        }


        /*
    |--------------------------------------------------------------------------
    | Period + Product groups
    |--------------------------------------------------------------------------
    */

        $grouped = [];

        $usedExactReturn = [];

        foreach ($salesDetails as $detail) {
            $period = $getPeriod(
                $detail->invoice_date
            );

            $productId = (string) (
                $detail->pId ?? ''
            );

            $groupKey =
                $period['key']
                . '::'
                . $productId;

            if (!isset($grouped[$groupKey])) {
                $grouped[$groupKey] = [
                    'periodKey' =>
                    $period['key'],

                    'periodLabel' =>
                    $period['label'],

                    'periodStart' =>
                    $period['start'],

                    'periodEnd' =>
                    $period['end'],

                    'pId' =>
                    $productId,

                    'productname' =>
                    $detail->productname
                        ?? '',

                    'qty' => 0,

                    'amount' => 0,

                    'details' => [],
                ];
            }

            $qty = (float) (
                $detail->total_qty ?? 0
            );

            $amount = (float) (
                $detail->total_amount ?? 0
            );

            $grouped[$groupKey]['qty'] += $qty;

            $grouped[$groupKey]['amount'] += $amount;


            /*
        |--------------------------------------------------------------------------
        | Collapse detail return
        |--------------------------------------------------------------------------
        */

            $detailDate = Carbon::parse(
                $detail->invoice_date
            )->format('Y-m-d');

            $detailExactKey = implode(
                '::',
                [
                    $productId,

                    (string) (
                        $detail->dealerId ?? ''
                    ),

                    (string) (
                        $detail->salesPointId ?? ''
                    ),

                    trim(
                        (string) (
                            $detail->salesPerson ?? ''
                        )
                    ),

                    $detailDate,

                    number_format(
                        (float) (
                            $detail->salePrice ?? 0
                        ),
                        4,
                        '.',
                        ''
                    ),
                ]
            );

            /*
        | Same exact return should not be repeated
        | on multiple collapse rows.
        */

            $detailReturn = [
                'qty' => 0,
                'amount' => 0,
            ];

            if (
                isset(
                    $exactReturns[$detailExactKey]
                ) &&
                !isset(
                    $usedExactReturn[$detailExactKey]
                )
            ) {
                $detailReturn =
                    $exactReturns[$detailExactKey];

                $usedExactReturn[$detailExactKey] = true;
            }


            $grouped[$groupKey]['details'][] = [
                'salesPointId' =>
                $detail->salesPointId,

                'salespointname' =>
                $detail->salespointname,

                'dealerId' =>
                $detail->dealerId,

                'dealername' =>
                $detail->dealername,

                'pId' =>
                $productId,

                'productname' =>
                $detail->productname,

                'batchNo' =>
                $detail->batchNo,

                'invoice_date' =>
                $detailDate,

                'salesPerson' =>
                $detail->salesPerson,

                'employeeId' =>
                $detail->employeeId,

                'spname' =>
                $detail->spname,

                'employeeName' =>
                $detail->employeeName,

                'unitId' =>
                $detail->unitId,

                'unitName' =>
                $detail->unitName,

                'salePrice' =>
                (float) $detail->salePrice,

                'total_qty' =>
                $qty,

                'total_amount' =>
                $amount,

                'return_qty' =>
                round(
                    $detailReturn['qty'],
                    2
                ),

                'return_amount' =>
                round(
                    $detailReturn['amount'],
                    2
                ),
            ];
        }


        /*
    |--------------------------------------------------------------------------
    | Final rows
    |--------------------------------------------------------------------------
    */

        $rows = [];

        foreach ($grouped as $groupKey => $item) {
            $returnKey =
                $item['periodKey']
                . '::'
                . $item['pId'];

            $returnData =
                $returnsByPeriodProduct[$returnKey]
                ??
                [
                    'qty' => 0,
                    'amount' => 0,
                ];

            $qty =
                (float) $item['qty'];

            $amount =
                (float) $item['amount'];

            $returnQty =
                (float) $returnData['qty'];

            $returnAmount =
                (float) $returnData['amount'];

            $rows[] = [
                'periodKey' =>
                $item['periodKey'],

                'periodLabel' =>
                $item['periodLabel'],

                'periodStart' =>
                $item['periodStart'],

                'periodEnd' =>
                $item['periodEnd'],

                'pId' =>
                $item['pId'],

                'productname' =>
                $item['productname'],

                'qty' =>
                round(
                    $qty,
                    2
                ),

                'avgPrice' =>
                $qty > 0
                    ? round(
                        $amount / $qty,
                        2
                    )
                    : 0,

                'amount' =>
                round(
                    $amount,
                    2
                ),

                'returnQty' =>
                round(
                    $returnQty,
                    2
                ),

                'returnAmount' =>
                round(
                    $returnAmount,
                    2
                ),

                'netQty' =>
                round(
                    $qty - $returnQty,
                    2
                ),

                'netAmount' =>
                round(
                    $amount
                        -
                        $returnAmount,
                    2
                ),

                'details' =>
                $item['details'],
            ];
        }


        /*
    |--------------------------------------------------------------------------
    | Sort rows
    |--------------------------------------------------------------------------
    */

        usort(
            $rows,
            function ($a, $b) {
                $dateCompare = strcmp(
                    $a['periodStart'],
                    $b['periodStart']
                );

                if ($dateCompare !== 0) {
                    return $dateCompare;
                }

                return strcmp(
                    $a['productname'],
                    $b['productname']
                );
            }
        );


        /*
    |--------------------------------------------------------------------------
    | Grand totals
    |--------------------------------------------------------------------------
    */

        $grandQty = 0;
        $grandAmount = 0;
        $grandReturnQty = 0;
        $grandReturnAmount = 0;

        foreach ($rows as $row) {
            $grandQty +=
                (float) $row['qty'];

            $grandAmount +=
                (float) $row['amount'];

            $grandReturnQty +=
                (float) $row['returnQty'];

            $grandReturnAmount +=
                (float) $row['returnAmount'];
        }

        $grand = [
            'qty' =>
            round(
                $grandQty,
                2
            ),

            'avgPrice' =>
            $grandQty > 0
                ? round(
                    $grandAmount
                        /
                        $grandQty,
                    2
                )
                : 0,

            'amount' =>
            round(
                $grandAmount,
                2
            ),

            'returnQty' =>
            round(
                $grandReturnQty,
                2
            ),

            'returnAmount' =>
            round(
                $grandReturnAmount,
                2
            ),

            'netQty' =>
            round(
                $grandQty
                    -
                    $grandReturnQty,
                2
            ),

            'netAmount' =>
            round(
                $grandAmount
                    -
                    $grandReturnAmount,
                2
            ),
        ];


        /*
    |--------------------------------------------------------------------------
    | Response
    |--------------------------------------------------------------------------
    */

        return response()->json([
            'success' => true,

            'periodType' =>
            $periodType,

            'rows' =>
            $rows,

            'grand' =>
            $grand,

            'filters' => [
                'sectorId' =>
                $request->input(
                    'sectorId'
                ),

                'pId' =>
                $request->input(
                    'pId'
                ),

                'employeeId' =>
                $request->input(
                    'employeeId',
                    $request->input(
                        'salesPerson'
                    )
                ),

                'dealerId' =>
                $request->input(
                    'dealerId'
                ),

                'startDate' =>
                $request->input(
                    'startDate'
                ),

                'endDate' =>
                $request->input(
                    'endDate'
                ),

                'periodType' =>
                $periodType,
            ],
        ]);
    }
}
