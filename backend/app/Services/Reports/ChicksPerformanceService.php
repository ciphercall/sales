<?php

namespace App\Services\Reports;

use Illuminate\Support\Facades\DB;

class ChicksPerformanceService
{
    /**
     * Safe numeric cast -> invalid/empty হলে 0
     */
    private function num(string $col): string
    {
        return "
            CASE
                WHEN NULLIF(TRIM(($col)::text), '') IS NULL THEN 0
                WHEN TRIM(($col)::text) ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN ($col)::numeric
                ELSE 0
            END
        ";
    }

    /**
     * Safe numeric cast -> invalid/empty হলে NULL
     */
    private function nullableNum(string $col): string
    {
        return "
            CASE
                WHEN NULLIF(TRIM(($col)::text), '') IS NULL THEN NULL
                WHEN TRIM(($col)::text) ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN ($col)::numeric
                ELSE NULL
            END
        ";
    }

    public function summarize(string $start, string $end, array $categoryIds = []): array
    {
        /**
         * -------------------------
         * SALES
         * -------------------------
         */
        $saleQtyExpr   = $this->num('csd."saleQty"');
        $salePriceExpr = $this->num('csd."salePrice"');

        $salesQ = DB::table('chicks_sales as cs')
            ->join('chicks_sale_details as csd', 'csd.chicksId', '=', 'cs.id')
            ->whereRaw("LOWER(COALESCE(cs.\"status\"::text, '')) = 'approved'")
            ->whereNull('cs.deleted_at')
            ->whereBetween(DB::raw('DATE(cs."invoiceDate")'), [$start, $end]);

        if (!empty($categoryIds)) {

            $salesQ->whereIn('csd.categoryId', $categoryIds);
        }

        $sales = $salesQ->selectRaw("
            COALESCE(SUM($saleQtyExpr), 0) as sale_qty,
            COALESCE(SUM($saleQtyExpr * $salePriceExpr), 0) as sale_amount
        ")->first();


        $categoryMap = DB::table('chicks_sale_details as x')
            ->selectRaw("
                x.\"chicksId\",
                x.\"pId\",
                MIN(
                    CASE
                        WHEN TRIM((x.\"categoryId\")::text) ~ '^[0-9]+$'
                        THEN (x.\"categoryId\")::bigint
                        ELSE NULL
                    END
                ) as \"categoryId\"
            ")
            ->groupBy('x.chicksId', 'x.pId');

        /**
         * -------------------------
         * RETURNS
         * -------------------------
         */
        $rQtyNullable   = $this->nullableNum('csrd."rQty"');
        $sQtyExpr       = $this->num('csrd."sQty"');
        $returnQtyExpr  = "COALESCE($rQtyNullable, $sQtyExpr, 0)";

        $salePriceN     = $this->nullableNum('csrd."salePrice"');
        $unitPriceExpr  = $this->num('csrd."unitPrice"');
        $returnPriceExp = "COALESCE($salePriceN, $unitPriceExpr, 0)";

        $returnQ = DB::table('chicks_sale_returns as csr')
            ->join('chicks_sale_return_details as csrd', 'csrd.saleReturnId', '=', 'csr.id')
            ->leftJoinSub($categoryMap, 'cmap', function ($join) {
                $join->on('cmap.chicksId', '=', 'csr.saleId')
                    ->on('cmap.pId', '=', 'csrd.productId');
            })
            ->whereRaw("LOWER(COALESCE(csr.\"status\"::text, '')) = 'approved'")
            ->whereNull('csr.deleted_at')
            ->whereBetween(DB::raw('DATE(csr."returnDate")'), [$start, $end]);

        if (!empty($categoryIds)) {
            $returnQ->whereIn('cmap.categoryId', $categoryIds);
        }

        $returns = $returnQ->selectRaw("
            COALESCE(SUM($returnQtyExpr), 0) as return_qty,
            COALESCE(SUM($returnQtyExpr * $returnPriceExp), 0) as return_amount
        ")->first();

        /**
         * -------------------------
         * PRODUCTION
         * -------------------------
         */
        $finalQtyN         = $this->nullableNum('cpd."finalQty"');
        $approxQtyExpr     = $this->num('cpd."approxQty"');
        $productionQtyExpr = "COALESCE($finalQtyN, $approxQtyExpr, 0)";

        $prodQ = DB::table('chicks_productions as cp')
            ->join('chicks_production_details as cpd', 'cpd.settingId', '=', 'cp.settingId')
            ->leftJoin('products as p', 'p.id', '=', 'cpd.productId')
            ->whereRaw("LOWER(COALESCE(cp.\"status\"::text, '')) = 'approved'")
            ->whereNull('cp.deleted_at')
            ->whereBetween(DB::raw('DATE(cp."hatchDate")'), [$start, $end]);

        if (!empty($categoryIds)) {
            $prodQ->whereIn('p.categoryId', $categoryIds);
        }

        $prod = $prodQ->selectRaw("
            COALESCE(SUM($productionQtyExpr), 0) as production_qty
        ")->first();

        return [
            'sale_qty'       => (float) ($sales->sale_qty ?? 0),
            'return_qty'     => (float) ($returns->return_qty ?? 0),
            'sale_amount'    => (float) ($sales->sale_amount ?? 0),
            'return_amount'  => (float) ($returns->return_amount ?? 0),
            'production_qty' => (float) ($prod->production_qty ?? 0),
        ];
    }
}
