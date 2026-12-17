<?php

namespace App\Services\Reports;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class FeedPerformanceService
{
    private bool $onlyDealerSale = true;

    private array $salesViewPriceColumns = [];
    private array $returnsViewPriceColumns = [];
    private array $columnMapCache = [];

    private const SALES_VIEW   = 'view_feed_order_summary';
    private const RETURNS_VIEW = 'view_feed_sale_return';
    private const PROD_VIEW    = 'farm_feed_productions_view';

    public function __construct()
    {
        // View-based price columns (case-insensitive lookup)
        $this->salesViewPriceColumns = $this->existingColumns(self::SALES_VIEW, [
            'salePrice', 'saleprice',
            'tradePrice', 'tradeprice',
            'unitPrice', 'unitprice',
            'price',
        ]);

        $this->returnsViewPriceColumns = $this->existingColumns(self::RETURNS_VIEW, [
            'salePrice', 'saleprice',
            'tradePrice', 'tradeprice',
            'unitPrice', 'unitprice',
            'price',
        ]);
    }

    public function summarize(string $start, string $end, array $categoryIds = [], ?int $companyId = null): array
    {
        $categoryIds = $this->normalizeCategoryIds($categoryIds);
        $startAt = $start . ' 00:00:00';
        $endAt   = $end . ' 23:59:59';

        $sales = $this->summarizeSales($startAt, $endAt, $categoryIds, $companyId);
        $returns = $this->summarizeReturns($startAt, $endAt, $categoryIds, $companyId);
        $production = $this->summarizeProduction($startAt, $endAt, $categoryIds, $companyId);

        return [
            'sale_qty'       => (float)($sales['sale_bag_qty'] ?? 0),
            'return_qty'     => (float)($returns['return_bag_qty'] ?? 0),
            'production_qty' => (float)($production['production_bag_qty'] ?? 0),

            'sale_qty_kg'       => (float)($sales['sale_qty_kg'] ?? 0),
            'return_qty_kg'     => (float)($returns['return_qty_kg'] ?? 0),
            'production_qty_kg' => (float)($production['production_qty_kg'] ?? 0),

            'sale_amount'   => (float)($sales['sale_amount'] ?? 0),
            'return_amount' => (float)($returns['return_amount'] ?? 0),

            'sale_bag_qty'       => (float)($sales['sale_bag_qty'] ?? 0),
            'return_bag_qty'     => (float)($returns['return_bag_qty'] ?? 0),
            'production_bag_qty' => (float)($production['production_bag_qty'] ?? 0),
        ];
    }

    public function summarizeSales(string $startAt, string $endAt, array $categoryIds = [], ?int $companyId = null): array
    {
        if (!$this->relationExists(self::SALES_VIEW)) {
            return [
                'sale_qty_kg' => 0,
                'sale_bag_qty' => 0,
                'sale_amount' => 0,
            ];
        }

        $statusCol   = $this->pickColumn(self::SALES_VIEW, ['order_status', 'status']);
        $typeCol     = $this->pickColumn(self::SALES_VIEW, ['type']);
        $dateCol     = $this->pickColumn(self::SALES_VIEW, ['invoiceDate', 'invoicedate']);
        $qtyCol      = $this->pickColumn(self::SALES_VIEW, ['qty']);
        $sizeCol     = $this->pickColumn(self::SALES_VIEW, ['sizeOrWeight', 'sizeorweight']);
        $dealerCol   = $this->pickColumn(self::SALES_VIEW, ['dealerId', 'dealerid']);
        $categoryCol = $this->pickColumn(self::SALES_VIEW, ['saleCategoryId', 'salecategoryid']);
        $companyCol  = $this->pickColumn(self::SALES_VIEW, ['companyId', 'companyid']);
        $deletedCol  = $this->pickColumn(self::SALES_VIEW, ['order_deleted_at', 'deleted_at']);

        if (!$statusCol || !$typeCol || !$dateCol || !$qtyCol) {
            return [
                'sale_qty_kg' => 0,
                'sale_bag_qty' => 0,
                'sale_amount' => 0,
            ];
        }

        $saleQtyKgExpr  = $this->num($this->ref('v', $qtyCol));
        $sizeSaleExpr   = $sizeCol ? $this->num($this->ref('v', $sizeCol)) : '0';
        $saleBagExpr    = "CASE WHEN $sizeSaleExpr > 0 THEN ($saleQtyKgExpr / $sizeSaleExpr) ELSE 0 END";
        $salePriceExpr  = $this->priceExpr('v', $this->salesViewPriceColumns);
        $saleAmountExpr = "($saleBagExpr * $salePriceExpr)";

        $q = DB::table(self::SALES_VIEW . ' as v')
            ->whereRaw("TRIM(LOWER(COALESCE(" . $this->ref('v', $statusCol) . "::text, ''))) = 'approved'")
            ->whereRaw("TRIM(LOWER(COALESCE(" . $this->ref('v', $typeCol) . "::text, ''))) = 'order'");

        $this->applyDateRange($q, $this->ref('v', $dateCol), $startAt, $endAt);

        if ($deletedCol) {
            $q->whereRaw($this->ref('v', $deletedCol) . ' IS NULL');
        }

        if ($this->onlyDealerSale) {
            if ($dealerCol) {
                $q->whereNotNull('v.' . $dealerCol);
            } else {
                $q->whereRaw('1=0');
            }
        }

        if (!is_null($companyId)) {
            if ($companyCol) {
                $q->where('v.' . $companyCol, $companyId);
            } else {
                $q->whereRaw('1=0');
            }
        }

        if (!empty($categoryIds)) {
            if ($categoryCol) {
                $q->whereIn('v.' . $categoryCol, $categoryIds);
            } else {
                $q->whereRaw('1=0');
            }
        }

        $row = $q->selectRaw("
            COALESCE(SUM($saleQtyKgExpr), 0)  AS sale_qty_kg,
            COALESCE(SUM($saleBagExpr), 0)    AS sale_bag_qty,
            COALESCE(SUM($saleAmountExpr), 0) AS sale_amount
        ")->first();

        return [
            'sale_qty_kg' => (float)($row->sale_qty_kg ?? 0),
            'sale_bag_qty' => (float)($row->sale_bag_qty ?? 0),
            'sale_amount' => (float)($row->sale_amount ?? 0),
        ];
    }

    public function summarizeReturns(string $startAt, string $endAt, array $categoryIds = [], ?int $companyId = null): array
    {
        if (!$this->relationExists(self::RETURNS_VIEW)) {
            return [
                'return_qty_kg' => 0,
                'return_bag_qty' => 0,
                'return_amount' => 0,
            ];
        }

        $statusCol   = $this->pickColumn(self::RETURNS_VIEW, ['status']);
        $dateCol     = $this->pickColumn(self::RETURNS_VIEW, ['returnDate', 'returndate']); // returnDate only
        $dealerCol   = $this->pickColumn(self::RETURNS_VIEW, ['dealerId', 'dealerid']);
        $categoryCol = $this->pickColumn(self::RETURNS_VIEW, ['categoryId', 'categoryid']);
        $companyCol  = $this->pickColumn(self::RETURNS_VIEW, ['companyId', 'companyid']); // usually নেই in view
        $saleIdCol   = $this->pickColumn(self::RETURNS_VIEW, ['saleId', 'saleid']);       // company fallback join
        $sizeCol     = $this->pickColumn(self::RETURNS_VIEW, ['sizeOrWeight', 'sizeorweight']);
        $rQtyCol     = $this->pickColumn(self::RETURNS_VIEW, ['rQty', 'rqty']);           // STRICT: only rQty
        $deletedCol  = $this->pickColumn(self::RETURNS_VIEW, ['deleted_at']);

        // STRICT MODE: rQty must exist, না থাকলে zero return
        if (!$statusCol || !$dateCol || !$rQtyCol) {
            return [
                'return_qty_kg' => 0,
                'return_bag_qty' => 0,
                'return_amount' => 0,
            ];
        }

        $q = DB::table(self::RETURNS_VIEW . ' as v')
            ->whereRaw("TRIM(LOWER(COALESCE(" . $this->ref('v', $statusCol) . "::text, ''))) = 'approved'");

        // returnDate range
        $this->applyDateRange($q, $this->ref('v', $dateCol), $startAt, $endAt);

        if ($deletedCol) {
            $q->whereRaw($this->ref('v', $deletedCol) . ' IS NULL');
        }

        // feed_orders join (company filter fallback only)
        $joinedFeedOrders = false;
        $joinFeedOrders = function () use (&$joinedFeedOrders, $q, $saleIdCol) {
            if ($joinedFeedOrders) return;
            if (!$saleIdCol) return;
            if (!Schema::hasTable('feed_orders')) return;

            $q->leftJoin('feed_orders as fo', 'fo.id', '=', 'v.' . $saleIdCol);
            if (Schema::hasColumn('feed_orders', 'deleted_at')) {
                $q->whereNull('fo.deleted_at');
            }
            $joinedFeedOrders = true;
        };

        // dealer scope
        if ($this->onlyDealerSale) {
            if ($dealerCol) {
                $q->whereNotNull('v.' . $dealerCol);
            } else {
                $q->whereRaw('1=0');
            }
        }

        // company scope
        if (!is_null($companyId)) {
            if ($companyCol) {
                $q->where('v.' . $companyCol, $companyId);
            } elseif (Schema::hasColumn('feed_orders', 'companyId')) {
                $joinFeedOrders();
                $q->where('fo.companyId', $companyId);
            } else {
                $q->whereRaw('1=0');
            }
        }

        // category scope (returns table first)
        if (!empty($categoryIds)) {
            if ($categoryCol) {
                $q->whereIn('v.' . $categoryCol, $categoryIds);
            } elseif (Schema::hasColumn('feed_orders', 'saleCategoryId')) {
                // optional fallback রাখতে চাইলে this block থাকবে
                $joinFeedOrders();
                $q->whereIn('fo.saleCategoryId', $categoryIds);
            } else {
                $q->whereRaw('1=0');
            }
        }

        // STRICT RETURN KG: only rQty
        $returnKgExpr = $this->num($this->ref('v', $rQtyCol));

        // only positive return qty
        $q->whereRaw("COALESCE($returnKgExpr, 0) > 0");

        $sizeExpr         = $sizeCol ? $this->num($this->ref('v', $sizeCol)) : "0";
        $returnBagExpr    = "CASE WHEN $sizeExpr > 0 THEN ($returnKgExpr / $sizeExpr) ELSE 0 END";
        $returnPriceExpr  = $this->priceExpr('v', $this->returnsViewPriceColumns);
        $returnAmountExpr = "($returnBagExpr * $returnPriceExpr)";

        $row = $q->selectRaw("
            COALESCE(SUM($returnKgExpr), 0)     AS return_qty_kg,
            COALESCE(SUM($returnBagExpr), 0)    AS return_bag_qty,
            COALESCE(SUM($returnAmountExpr), 0) AS return_amount
        ")->first();

        return [
            'return_qty_kg'  => (float)($row->return_qty_kg ?? 0),
            'return_bag_qty' => (float)($row->return_bag_qty ?? 0),
            'return_amount'  => (float)($row->return_amount ?? 0),
        ];
    }


    public function summarizeProduction(string $startAt, string $endAt, array $categoryIds = [], ?int $companyId = null): array
    {
        // business rule: production report always company = 2
        $fixedCompanyId   = 2;
        $defaultBagWeight = 50; // kg per bag fallback

        if (!$this->relationExists(self::PROD_VIEW)) {
            return [
                'production_qty_kg'  => 0,
                'production_bag_qty' => 0,
            ];
        }

        $statusCol   = $this->pickColumn(self::PROD_VIEW, ['status']);
        $dateCol     = $this->pickColumn(self::PROD_VIEW, ['productionDate', 'productiondate', 'production_date']);
        $qtyCol      = $this->pickColumn(self::PROD_VIEW, ['qty']);
        $categoryCol = $this->pickColumn(self::PROD_VIEW, ['categoryId', 'categoryid', 'category_id']);
        $companyCol  = $this->pickColumn(self::PROD_VIEW, ['companyId', 'companyid', 'company_id']);
        $productCol  = $this->pickColumn(self::PROD_VIEW, ['productId', 'productid', 'product_id']);
        $sectorCol   = $this->pickColumn(self::PROD_VIEW, ['sectorId', 'sectorid', 'sector_id']);
        $deletedCol  = $this->pickColumn(self::PROD_VIEW, ['deleted_at']);
        $vSizeCol    = $this->pickColumn(self::PROD_VIEW, ['sizeOrWeight', 'sizeorweight', 'size_or_weight']);

        // ✅ IMPORTANT: dedupe key এখন feed_productionid first priority
        $groupKeyCol = $this->pickColumn(self::PROD_VIEW, [
            'feed_productionid', 'feedProductionId',
            'productionId', 'productionid',
            'id'
        ]);

        if (!$statusCol || !$dateCol || !$qtyCol || !$groupKeyCol) {
            return [
                'production_qty_kg'  => 0,
                'production_bag_qty' => 0,
            ];
        }

        // normalize category; default feed category = 5
        $categoryIds = array_values(array_unique(array_map(
            fn ($v) => (int)$v,
            array_filter($categoryIds, fn ($v) => is_numeric($v) && (int)$v > 0)
        )));
        if (empty($categoryIds)) {
            $categoryIds = [5];
        }

        $startDate = substr($startAt, 0, 10);
        $endDate   = substr($endAt, 0, 10);

        $q = DB::table(self::PROD_VIEW . ' as v')
            ->whereRaw("TRIM(LOWER(COALESCE(" . $this->ref('v', $statusCol) . "::text, ''))) = 'approved'")
            ->whereRaw(
                $this->ref('v', $dateCol) . "::date >= ? AND " . $this->ref('v', $dateCol) . "::date <= ?",
                [$startDate, $endDate]
            );

        if ($deletedCol) {
            $q->whereRaw($this->ref('v', $deletedCol) . ' IS NULL');
        }

        // products join for category/size/company fallback
        $pCategoryCol   = null;
        $pSizeCol       = null;
        $pCompanyCol    = null;
        $joinedProducts = false;

        if ($productCol && $this->relationExists('products')) {
            $q->leftJoin('products as p', 'p.id', '=', 'v.' . $productCol);
            $joinedProducts = true;

            $pCategoryCol = $this->pickColumn('products', ['categoryId', 'categoryid', 'category_id']);
            $pSizeCol     = $this->pickColumn('products', ['sizeOrWeight', 'sizeorweight', 'size_or_weight']);
            $pCompanyCol  = $this->pickColumn('products', ['companyId', 'companyid', 'company_id']);
        }

        // Category filter (strict)
        if ($categoryCol && $pCategoryCol && $joinedProducts) {
            $q->where(function ($w) use ($categoryCol, $pCategoryCol, $categoryIds) {
                $w->whereIn('v.' . $categoryCol, $categoryIds)
                  ->orWhere(function ($x) use ($categoryCol, $pCategoryCol, $categoryIds) {
                      $x->whereNull('v.' . $categoryCol)
                        ->whereIn('p.' . $pCategoryCol, $categoryIds);
                  });
            });
        } elseif ($categoryCol) {
            $q->whereIn('v.' . $categoryCol, $categoryIds);
        } elseif ($pCategoryCol && $joinedProducts) {
            $q->whereIn('p.' . $pCategoryCol, $categoryIds);
        } else {
            $q->whereRaw('1=0');
        }

        // Company filter (fixed = 2, strict)
        $companyApplied = false;

        if ($companyCol) {
            $q->where('v.' . $companyCol, $fixedCompanyId);
            $companyApplied = true;
        } elseif ($pCompanyCol && $joinedProducts) {
            $q->where('p.' . $pCompanyCol, $fixedCompanyId);
            $companyApplied = true;
        } elseif ($sectorCol && $this->relationExists('sectors')) {
            $sCompanyCol = $this->pickColumn('sectors', ['companyId', 'companyid', 'company_id']);
            if ($sCompanyCol) {
                $q->leftJoin('sectors as s', 's.id', '=', 'v.' . $sectorCol);
                $q->where('s.' . $sCompanyCol, $fixedCompanyId);
                $companyApplied = true;
            }
        }

        if (!$companyApplied) {
            $q->whereRaw('1=0');
        }

        $qtyExpr = $this->num($this->ref('v', $qtyCol));

        // effective size: p.size -> v.size -> 50
        $pSizeExpr = ($pSizeCol && $joinedProducts)
            ? $this->nullableNum($this->ref('p', $pSizeCol))
            : 'NULL';

        $vSizeExpr = $vSizeCol
            ? $this->nullableNum($this->ref('v', $vSizeCol))
            : 'NULL';

        $effectiveSizeExpr = "COALESCE(NULLIF($pSizeExpr, 0), NULLIF($vSizeExpr, 0), {$defaultBagWeight})";

        // ✅ DEDUPE by feed_productionid / productionId / id
        $groupKeyExpr = $this->ref('v', $groupKeyCol);

        $sub = (clone $q)
            ->selectRaw("
                $groupKeyExpr AS prod_key,
                MAX($qtyExpr) AS qty_kg,
                MAX($effectiveSizeExpr) AS kg_per_bag
            ")
            ->groupByRaw($groupKeyExpr);

        $row = DB::query()
            ->fromSub($sub, 'x')
            ->selectRaw("
                COALESCE(SUM(x.qty_kg), 0) AS production_qty_kg,
                COALESCE(SUM(x.qty_kg / NULLIF(x.kg_per_bag, 0)), 0) AS production_bag_qty
            ")
            ->first();

        return [
            'production_qty_kg'  => (float)($row->production_qty_kg ?? 0),
            'production_bag_qty' => (float)($row->production_bag_qty ?? 0),
        ];
    }

    private function normalizeCategoryIds(array $categoryIds): array
    {
        return array_values(array_unique(array_map(
            fn ($v) => (int)$v,
            array_filter($categoryIds, fn ($v) => is_numeric($v) && (int)$v > 0)
        )));
    }

    private function relationExists(string $relation): bool
    {
        $row = DB::selectOne(
            "
            SELECT EXISTS (
                SELECT 1
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = current_schema()
                  AND c.relname = ?
                  AND c.relkind IN ('r','p','v','m')
            ) AS ok
            ",
            [$relation]
        );

        return (bool)($row->ok ?? false);
    }

    private function columnMap(string $table): array
    {
        if (array_key_exists($table, $this->columnMapCache)) {
            return $this->columnMapCache[$table];
        }

        if (!$this->relationExists($table)) {
            return $this->columnMapCache[$table] = [];
        }

        $rows = DB::select(
            "
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = ?
            ORDER BY ordinal_position
            ",
            [$table]
        );

        $map = [];
        foreach ($rows as $r) {
            $col = (string)$r->column_name;
            $map[strtolower($col)] = $col;
        }

        return $this->columnMapCache[$table] = $map;
    }

    private function pickColumn(string $table, array $candidates): ?string
    {
        $map = $this->columnMap($table);

        foreach ($candidates as $c) {
            $key = strtolower($c);
            if (isset($map[$key])) {
                return $map[$key];
            }
        }

        return null;
    }

    private function existingColumns(string $table, array $candidates): array
    {
        $map = $this->columnMap($table);
        if (empty($map)) return [];

        $out = [];
        $seen = [];

        foreach ($candidates as $c) {
            $key = strtolower($c);
            if (isset($map[$key]) && !isset($seen[$key])) {
                $out[] = $map[$key];
                $seen[$key] = true;
            }
        }

        return $out;
    }

    private function q(string $identifier): string
    {
        return '"' . str_replace('"', '""', $identifier) . '"';
    }

    private function ref(string $alias, string $col): string
    {
        return $alias . '.' . $this->q($col);
    }

    private function nullableNum(string $col): string
    {
        return "NULLIF(REGEXP_REPLACE(COALESCE(($col)::text, ''), '[^0-9.\\-]', '', 'g'), '')::numeric";
    }

    private function num(string $col): string
    {
        return "COALESCE(" . $this->nullableNum($col) . ", 0)";
    }

    private function priceExpr(string $alias, array $columns): string
    {
        if (empty($columns)) {
            return "0";
        }

        $parts = [];
        foreach ($columns as $col) {
            $parts[] = $this->nullableNum($alias . '.' . $this->q($col));
        }

        return "COALESCE(" . implode(', ', $parts) . ", 0)";
    }

    private function applyDateRange($query, string $qualifiedCol, string $startAt, string $endAt): void
    {
        $query->whereRaw("$qualifiedCol >= ? AND $qualifiedCol <= ?", [$startAt, $endAt]);
    }
}
