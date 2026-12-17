<?php

namespace App\Services\Reports;

use Illuminate\Support\Facades\DB;

class EggPerformanceService
{
    private function num(string $col): string
    {
        // text/numeric যাই হোক numeric এ safe cast
        return "COALESCE(NULLIF(TRIM(($col)::text), '')::numeric, 0)";
    }

    public function summarize(string $start, string $end, array $categoryIds = []): array
    {
        $saleQtyExpr = $this->num('sod.qty');
        $salePriceExpr = $this->num('sod."salePrice"');

        // Sales
        $salesQ = DB::table('sales_orders as so')
            ->join('sales_order_details as sod', 'sod.saleId', '=', 'so.id')
            ->whereRaw("LOWER(COALESCE(so.\"status\"::text, '')) = 'approved'")
            ->whereNull('so.deleted_at')
            ->whereBetween(DB::raw('DATE(so."invoiceDate")'), [$start, $end]);

        if (!empty($categoryIds)) {
            $salesQ->whereIn('so.saleCategoryId', $categoryIds);
        }

        $sales = $salesQ->selectRaw("
            COALESCE(SUM($saleQtyExpr), 0) as sale_qty,
            COALESCE(SUM($saleQtyExpr * $salePriceExpr), 0) as sale_amount
        ")->first();

        // Returns
        $returnQtyExpr = "COALESCE(
            NULLIF(TRIM((srd.\"rQty\")::text), '')::numeric,
            NULLIF(TRIM((srd.qty)::text), '')::numeric,
            0
        )";
        $returnPriceExpr = "COALESCE(
            NULLIF(TRIM((srd.\"salePrice\")::text), '')::numeric,
            NULLIF(TRIM((srd.\"tradePrice\")::text), '')::numeric,
            0
        )";

        $returnQ = DB::table('sales_returns as sr')
            ->join('sales_return_details as srd', 'srd.saleReturnId', '=', 'sr.id')
            ->leftJoin('sales_orders as so', 'so.id', '=', 'sr.saleId')
            ->whereRaw("LOWER(COALESCE(sr.\"status\"::text, '')) = 'approved'")
            ->whereNull('sr.deleted_at')
            ->whereBetween(DB::raw('DATE(sr."returnDate")'), [$start, $end]);

        if (!empty($categoryIds)) {
            $returnQ->whereIn('so.saleCategoryId', $categoryIds);
        }

        $returns = $returnQ->selectRaw("
            COALESCE(SUM($returnQtyExpr), 0) as return_qty,
            COALESCE(SUM($returnQtyExpr * $returnPriceExpr), 0) as return_amount
        ")->first();

        // Production
        $prodQ = DB::table('farm_egg_productions as ep')
            ->leftJoin('products as p', 'p.id', '=', 'ep.productId')
            ->whereRaw("LOWER(COALESCE(ep.\"status\"::text, '')) = 'approved'")
            ->whereNull('ep.deleted_at')
            ->whereBetween(DB::raw('DATE(ep.date)'), [$start, $end]);

        if (!empty($categoryIds)) {
            $prodQ->whereIn('p.categoryId', $categoryIds);
        }

        $prod = $prodQ->selectRaw("
            COALESCE(SUM(COALESCE(NULLIF(TRIM((ep.qty)::text), '')::numeric, 0)), 0) as production_qty
        ")->first();

        return [
            'sale_qty'       => (float)($sales->sale_qty ?? 0),
            'return_qty'     => (float)($returns->return_qty ?? 0),
            'sale_amount'    => (float)($sales->sale_amount ?? 0),
            'return_amount'  => (float)($returns->return_amount ?? 0),
            'production_qty' => (float)($prod->production_qty ?? 0),
        ];
    }
}