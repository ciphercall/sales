<?php

namespace App\Services\Reports;

use Carbon\Carbon;

class SalesPerformanceReportService
{
    public function __construct(
        protected EggPerformanceService $eggService,
        protected FeedPerformanceService $feedService,   // feed + fertilizer both
        protected ChicksPerformanceService $chicksService,
        protected PaymentPerformanceService $paymentService
    ) {}

    /**
     * IMPORTANT:
     * - company_id গুলো আপনার DB অনুযায়ী update করবেন
     * - qty_mode: 'bag' | 'qty'
     */
    private const TYPE_SCOPE = [
        'feed' => [
            'category_ids' => [5],
            'company_id'   => 2,
            'qty_mode'     => 'bag',
            'payment_for_names' => ['Feed'],
        ],
        'fertilizer' => [
            'category_ids' => [6],
            'company_id'   => 8,
            'qty_mode'     => 'bag', // চাইলে qty
            'payment_for_names' => ['Fertilizer'],
        ],
        'egg' => [
            'category_ids' => [1],
            'company_id'   => 7,
            'qty_mode'     => 'qty',
            'payment_for_names' => ['Egg'],
        ],
        'chicks' => [
            'category_ids' => [4],
            'company_id'   => 3,
            'qty_mode'     => 'qty',
            'payment_for_names' => ['Chicks'],
        ],

        // optional (use করলে নিজের company id বসাও)
        'live_bird' => [
            'category_ids' => [2],
            'company_id'   => 3,
            'qty_mode'     => 'qty',
        ],
        'cull_bird' => [
            'category_ids' => [3],
            'company_id'   => 3,
            'qty_mode'     => 'qty',
        ],
        'wastage' => [
            'category_ids' => [7],
            'company_id'   => 3,
            'qty_mode'     => 'qty',
        ],
    ];


    public function build000(array $filters): array
    {
        $start = Carbon::parse($filters['start'])->startOfDay();
        $end   = Carbon::parse($filters['end'])->endOfDay();

        $types = $this->normalizeTypes($filters['types'] ?? ['egg', 'feed', 'chicks']);
        $requestedCategoryIds = $this->normalizeCategoryIds($filters['category_ids'] ?? []);

        $days      = $start->copy()->startOfDay()->diffInDays($end->copy()->startOfDay()) + 1;
        $prevEnd   = $start->copy()->subDay()->endOfDay();
        $prevStart = $prevEnd->copy()->subDays($days - 1)->startOfDay();

        $monthLabel = $this->rangeLabel($start, $end);

        $rows   = [];
        $totals = $this->emptyTotals();

        $typeCategoryIdsMeta = [];
        $typeCompanyIdsMeta  = [];

        foreach ($types as $type) {
            $scope = $this->resolveTypeScope($type, $requestedCategoryIds, $filters);

            $typeCategoryIdsMeta[$type] = $scope['category_ids'];
            $typeCompanyIdsMeta[$type]  = $scope['company_id'];

            $current = $this->summarizeByType(
                $type,
                $start->toDateString(),
                $end->toDateString(),
                $scope['category_ids'],
                $scope['company_id']
            );

            $previous = $this->summarizeByType(
                $type,
                $prevStart->toDateString(),
                $prevEnd->toDateString(),
                $scope['category_ids'],
                $scope['company_id']
            );

            $isBagBased = ($scope['qty_mode'] === 'bag');

            if ($isBagBased) {
                $saleQtyDisplay       = $this->num($current['sale_bag_qty'] ?? $current['sale_qty'] ?? 0);
                $returnQtyDisplay     = $this->num($current['return_bag_qty'] ?? $current['return_qty'] ?? 0);
                $productionQtyDisplay = $this->num($current['production_bag_qty'] ?? $current['production_qty'] ?? 0);

                $prevSaleQtyDisplay   = $this->num($previous['sale_bag_qty'] ?? $previous['sale_qty'] ?? 0);
                $prevReturnQtyDisplay = $this->num($previous['return_bag_qty'] ?? $previous['return_qty'] ?? 0);

                $saleQtyKg       = $this->num($current['sale_qty_kg'] ?? 0);
                $returnQtyKg     = $this->num($current['return_qty_kg'] ?? 0);
                $productionQtyKg = $this->num($current['production_qty_kg'] ?? 0);
            } else {
                $saleQtyDisplay       = $this->num($current['sale_qty'] ?? 0);
                $returnQtyDisplay     = $this->num($current['return_qty'] ?? 0);
                $productionQtyDisplay = $this->num($current['production_qty'] ?? 0);

                $prevSaleQtyDisplay   = $this->num($previous['sale_qty'] ?? 0);
                $prevReturnQtyDisplay = $this->num($previous['return_qty'] ?? 0);

                $saleQtyKg = null;
                $returnQtyKg = null;
                $productionQtyKg = null;
            }

            $netQty    = $saleQtyDisplay - $returnQtyDisplay;
            $netAmount = $this->num($current['sale_amount'] ?? 0) - $this->num($current['return_amount'] ?? 0);

            $qtyTrend = $this->trend($netQty, $prevSaleQtyDisplay - $prevReturnQtyDisplay);
            $amountTrend = $this->trend(
                $netAmount,
                $this->num($previous['sale_amount'] ?? 0) - $this->num($previous['return_amount'] ?? 0)
            );

            $row = [
                'type' => $this->displayType($type),
                'month' => $monthLabel,

                'qty_unit' => $isBagBased ? 'bag' : 'qty',
                'sale_qty' => round($saleQtyDisplay, 2),
                'return_qty' => round($returnQtyDisplay, 2),
                'net_qty' => round($netQty, 2),
                'production_qty' => round($productionQtyDisplay, 2),

                'sale_qty_kg' => $isBagBased ? round((float)$saleQtyKg, 2) : null,
                'return_qty_kg' => $isBagBased ? round((float)$returnQtyKg, 2) : null,
                'production_qty_kg' => $isBagBased ? round((float)$productionQtyKg, 2) : null,

                'sale_amount' => round($this->num($current['sale_amount'] ?? 0), 2),
                'return_amount' => round($this->num($current['return_amount'] ?? 0), 2),
                'net_amount' => round($netAmount, 2),

                'qty_change_pct' => round($qtyTrend['pct'], 2),
                'qty_change_direction' => $qtyTrend['direction'],
                'qty_change_color' => $qtyTrend['color'],

                'amount_change_pct' => round($amountTrend['pct'], 2),
                'amount_change_direction' => $amountTrend['direction'],
                'amount_change_color' => $amountTrend['color'],
            ];

            $rows[] = $row;
            $totals = $this->addToTotals($totals, $row);
        }

        return [
            'meta' => [
                'start' => $start->toDateString(),
                'end' => $end->toDateString(),
                'month_label' => $monthLabel,
                'previous_start' => $prevStart->toDateString(),
                'previous_end' => $prevEnd->toDateString(),
                'types' => $types,
                'category_ids' => $this->finalCategoryIdsForMeta($types, $requestedCategoryIds),
                'company_ids' => $typeCompanyIdsMeta,
                'type_category_ids' => $typeCategoryIdsMeta,
            ],
            'rows' => $rows,
            'top_totals' => $totals,
            'footer_totals' => $totals,
            'graph' => array_map(fn ($r) => [
                'type' => $r['type'],
                'qty_change_pct' => $r['qty_change_pct'],
                'qty_change_direction' => $r['qty_change_direction'],
                'qty_change_color' => $r['qty_change_color'],
                'amount_change_pct' => $r['amount_change_pct'],
                'amount_change_direction' => $r['amount_change_direction'],
                'amount_change_color' => $r['amount_change_color'],
            ], $rows),
        ];
    }

    public function build(array $filters): array
{
    $start = Carbon::parse($filters['start'])->startOfDay();
    $end   = Carbon::parse($filters['end'])->endOfDay();

    $groupBy = $filters['group_by'] ?? 'total';
    $groupBy = in_array($groupBy, ['total', 'monthly'], true) ? $groupBy : 'total';

    $types = $this->normalizeTypes($filters['types'] ?? ['egg', 'feed', 'chicks']);
    $requestedCategoryIds = $this->normalizeCategoryIds($filters['category_ids'] ?? []);

    // ✅ full range previous (graph/top totals এর জন্য)
    $days      = $start->copy()->startOfDay()->diffInDays($end->copy()->startOfDay()) + 1;
    $prevEnd   = $start->copy()->subDay()->endOfDay();
    $prevStart = $prevEnd->copy()->subDays($days - 1)->startOfDay();

    $monthLabel = $this->rangeLabel($start, $end);

    $typeCategoryIdsMeta = [];
    $typeCompanyIdsMeta  = [];

    // ✅ 1) topRows (always full range; used for top_totals + graph)
    $topRows = [];
    $topTotals = $this->emptyTotals();

    foreach ($types as $type) {
        $scope = $this->resolveTypeScope($type, $requestedCategoryIds, $filters);

        $typeCategoryIdsMeta[$type] = $scope['category_ids'];
        $typeCompanyIdsMeta[$type]  = $scope['company_id'];

        $current = $this->summarizeByType(
            $type,
            $start->toDateString(),
            $end->toDateString(),
            $scope['category_ids'],
            $scope['company_id']
        );

        $previous = $this->summarizeByType(
            $type,
            $prevStart->toDateString(),
            $prevEnd->toDateString(),
            $scope['category_ids'],
            $scope['company_id']
        );

        $payCur = $this->paymentService->summarize(
            $start->toDateString().' 00:00:00',
            $end->toDateString().' 23:59:59',
            $scope['company_id'],
            $scope['payment_for_names'] ?? []
        );

        $payPrev = $this->paymentService->summarize(
            $prevStart->toDateString().' 00:00:00',
            $prevEnd->toDateString().' 23:59:59',
            $scope['company_id'],
            $scope['payment_for_names'] ?? []
        );

        $row = $this->makeRow($type, $monthLabel, $current, $previous, $scope, $payCur, $payPrev);

        $topRows[] = $row;
        $topTotals = $this->addToTotals($topTotals, $row);
    }

    // ✅ 2) rows (table rows)
    $rows = [];
    $footerTotals = $this->emptyTotals();

    if ($groupBy === 'monthly') {
        $buckets = $this->monthBuckets($start, $end);

        foreach ($types as $type) {
            $scope = $this->resolveTypeScope($type, $requestedCategoryIds, $filters);

            foreach ($buckets as $b) {
                [$bPrevStart, $bPrevEnd] = $this->previousRangeFor($b['start'], $b['end']);

                $cur = $this->summarizeByType(
                    $type,
                    $b['start']->toDateString(),
                    $b['end']->toDateString(),
                    $scope['category_ids'],
                    $scope['company_id']
                );

                $pre = $this->summarizeByType(
                    $type,
                    $bPrevStart->toDateString(),
                    $bPrevEnd->toDateString(),
                    $scope['category_ids'],
                    $scope['company_id']
                );

                $payCur = $this->paymentService->summarize(
                    $b['start']->toDateString().' 00:00:00',
                    $b['end']->toDateString().' 23:59:59',
                    $scope['company_id'],
                    $scope['payment_for_names'] ?? []
                );

                $payPrev = $this->paymentService->summarize(
                    $bPrevStart->toDateString().' 00:00:00',
                    $bPrevEnd->toDateString().' 23:59:59',
                    $scope['company_id'],
                    $scope['payment_for_names'] ?? []
                );

                $label = $this->rangeLabel($b['start'], $b['end']);

                $r = $this->makeRow($type, $label, $cur, $pre, $scope, $payCur, $payPrev);

                $rows[] = $r;
                $footerTotals = $this->addToTotals($footerTotals, $r);
            }
        }
    } else {
        // total mode = same as topRows
        $rows = $topRows;
        $footerTotals = $topTotals;
    }

    return [
        'meta' => [
            'start' => $start->toDateString(),
            'end' => $end->toDateString(),
            'month_label' => $monthLabel,
            'previous_start' => $prevStart->toDateString(),
            'previous_end' => $prevEnd->toDateString(),
            'types' => $types,
            'group_by' => $groupBy, // ✅ add to meta
            'category_ids' => $this->finalCategoryIdsForMeta($types, $requestedCategoryIds),
            'company_ids' => $typeCompanyIdsMeta,
            'type_category_ids' => $typeCategoryIdsMeta,
        ],
        'rows' => $rows,

        // ✅ always full-range totals
        'top_totals' => $topTotals,

        // ✅ table totals (monthly হলে sum of months)
        'footer_totals' => $footerTotals,

        // ✅ graph always one per type (full range)
        'graph' => array_map(fn ($r) => [
            'type' => $r['type'],
            'qty_change_pct' => $r['qty_change_pct'],
            'qty_change_direction' => $r['qty_change_direction'],
            'qty_change_color' => $r['qty_change_color'],
            'amount_change_pct' => $r['amount_change_pct'],
            'amount_change_direction' => $r['amount_change_direction'],
            'amount_change_color' => $r['amount_change_color'],
        ], $topRows),
    ];
}

/**
 * ✅ common row builder (your old loop logic moved here)
 */
private function makeRow(string $type, string $monthLabel, array $current, array $previous, array $scope,array $payCur = [],
array $payPrev = []): array
{
    $isBagBased = (($scope['qty_mode'] ?? 'qty') === 'bag');

    if ($isBagBased) {
        $saleQtyDisplay       = $this->num($current['sale_bag_qty'] ?? $current['sale_qty'] ?? 0);
        $returnQtyDisplay     = $this->num($current['return_bag_qty'] ?? $current['return_qty'] ?? 0);
        $productionQtyDisplay = $this->num($current['production_bag_qty'] ?? $current['production_qty'] ?? 0);

        $prevSaleQtyDisplay   = $this->num($previous['sale_bag_qty'] ?? $previous['sale_qty'] ?? 0);
        $prevReturnQtyDisplay = $this->num($previous['return_bag_qty'] ?? $previous['return_qty'] ?? 0);

        $saleQtyKg       = $this->num($current['sale_qty_kg'] ?? 0);
        $returnQtyKg     = $this->num($current['return_qty_kg'] ?? 0);
        $productionQtyKg = $this->num($current['production_qty_kg'] ?? 0);
    } else {
        $saleQtyDisplay       = $this->num($current['sale_qty'] ?? 0);
        $returnQtyDisplay     = $this->num($current['return_qty'] ?? 0);
        $productionQtyDisplay = $this->num($current['production_qty'] ?? 0);

        $prevSaleQtyDisplay   = $this->num($previous['sale_qty'] ?? 0);
        $prevReturnQtyDisplay = $this->num($previous['return_qty'] ?? 0);

        $saleQtyKg = null;
        $returnQtyKg = null;
        $productionQtyKg = null;
    }

    $netQty    = $saleQtyDisplay - $returnQtyDisplay;
    $netAmount = $this->num($current['sale_amount'] ?? 0) - $this->num($current['return_amount'] ?? 0);

    $qtyTrend = $this->trend($netQty, $prevSaleQtyDisplay - $prevReturnQtyDisplay);
    $amountTrend = $this->trend(
        $netAmount,
        $this->num($previous['sale_amount'] ?? 0) - $this->num($previous['return_amount'] ?? 0)
    );

    return [
        'type' => $this->displayType($type),
        'month' => $monthLabel,

        'qty_unit' => $isBagBased ? 'bag' : 'qty',
        'sale_qty' => round($saleQtyDisplay, 2),
        'return_qty' => round($returnQtyDisplay, 2),
        'net_qty' => round($netQty, 2),
        'production_qty' => round($productionQtyDisplay, 2),

        'sale_qty_kg' => $isBagBased ? round((float)$saleQtyKg, 2) : null,
        'return_qty_kg' => $isBagBased ? round((float)$returnQtyKg, 2) : null,
        'production_qty_kg' => $isBagBased ? round((float)$productionQtyKg, 2) : null,

        'sale_amount' => round($this->num($current['sale_amount'] ?? 0), 2),
        'return_amount' => round($this->num($current['return_amount'] ?? 0), 2),
        'net_amount' => round($netAmount, 2),

        'qty_change_pct' => round($qtyTrend['pct'], 2),
        'qty_change_direction' => $qtyTrend['direction'],
        'qty_change_color' => $qtyTrend['color'],

        'amount_change_pct' => round($amountTrend['pct'], 2),
        'amount_change_direction' => $amountTrend['direction'],
        'amount_change_color' => $amountTrend['color'],
        'payment_amount' => round((float)($payCur['payment_amount'] ?? 0), 2),
        'payment_count'  => (int)($payCur['payment_count'] ?? 0),
    ];
}

/**
 * ✅ month buckets between start-end
 */
private function monthBuckets(Carbon $start, Carbon $end): array
{
    $cursor = $start->copy()->startOfMonth();
    $last   = $end->copy()->startOfMonth();

    $out = [];

    while ($cursor->lte($last)) {
        $bStart = $cursor->copy()->startOfMonth()->startOfDay();
        $bEnd   = $cursor->copy()->endOfMonth()->endOfDay();

        if ($bStart->lt($start)) $bStart = $start->copy();
        if ($bEnd->gt($end)) $bEnd = $end->copy();

        $out[] = ['start' => $bStart, 'end' => $bEnd];

        $cursor->addMonth();
    }

    return $out;
}

/**
 * ✅ previous range for any bucket (same day-length)
 */
private function previousRangeFor(Carbon $start, Carbon $end): array
{
    $days = $start->copy()->startOfDay()->diffInDays($end->copy()->startOfDay()) + 1;

    $prevEnd = $start->copy()->subDay()->endOfDay();
    $prevStart = $prevEnd->copy()->subDays($days - 1)->startOfDay();

    return [$prevStart, $prevEnd];
}


    /**
     * type scope resolve:
     * - category_ids না দিলে default map
     * - category_ids দিলে intersect
     * - company_ids[type] override support
     */
    private function resolveTypeScope(string $type, array $requestedCategoryIds, array $filters): array
    {
        $base = self::TYPE_SCOPE[$type] ?? [
            'category_ids' => [],
            'company_id'   => null,
            'qty_mode'     => 'qty',
        ];

        if (!empty($requestedCategoryIds)) {
            $base['category_ids'] = array_values(array_intersect($base['category_ids'], $requestedCategoryIds));
        }

        // Optional override: company_ids[feed]=2, company_ids[fertilizer]=8
        if (isset($filters['company_ids']) && is_array($filters['company_ids']) && array_key_exists($type, $filters['company_ids'])) {
            $v = (int)$filters['company_ids'][$type];
            $base['company_id'] = $v > 0 ? $v : null;
        }

        return $base;
    }

    /**
     * NOTE:
     * FeedService summarize signature হওয়া উচিত:
     * summarize(string $start, string $end, array $categoryIds = [], ?int $companyId = null): array
     */

    protected function summarizeByType(
        string $type,
        string $start,
        string $end,
        array $categoryIds,
        ?int $companyId = null
    ): array {
        if (empty($categoryIds)) {
            return $this->emptySummary();
        }

        return match ($type) {
            'feed', 'fertilizer'
                => $this->feedService->summarize($start, $end, $categoryIds, $companyId),

            'egg', 'live_bird', 'cull_bird', 'wastage'
                => $this->eggService->summarize($start, $end, $categoryIds, $companyId),

            'chicks'
                => $this->chicksService->summarize($start, $end, $categoryIds, $companyId),

            default => $this->emptySummary(),
        };
    }

    private function normalizeTypes(mixed $types): array
    {
        $types = is_array($types) ? $types : [$types];
        $types = array_map(fn ($t) => strtolower(trim((string)$t)), $types);
        $types = array_values(array_unique(array_filter($types)));

        $allowed = array_keys(self::TYPE_SCOPE);
        $types = array_values(array_intersect($types, $allowed));

        return !empty($types) ? $types : ['egg', 'feed', 'chicks'];
    }

    private function normalizeCategoryIds(mixed $ids): array
    {
        if (is_string($ids)) {
            $ids = array_map('trim', explode(',', $ids));
        }

        $ids = is_array($ids) ? $ids : [$ids];
        $ids = array_map(fn ($v) => (int)$v, $ids);
        $ids = array_filter($ids, fn ($v) => $v > 0);

        return array_values(array_unique($ids));
    }

    private function finalCategoryIdsForMeta(array $types, array $requestedCategoryIds): array
    {
        if (!empty($requestedCategoryIds)) {
            return $requestedCategoryIds;
        }

        $all = [];
        foreach ($types as $type) {
            $all = array_merge($all, self::TYPE_SCOPE[$type]['category_ids'] ?? []);
        }

        return array_values(array_unique($all));
    }

    protected function trend(float $current, float $previous): array
    {
        $delta = $current - $previous;

        if (abs($previous) < 0.000001) {
            $pct = abs($current) < 0.000001 ? 0.0 : 100.0;
        } else {
            $pct = ($delta / abs($previous)) * 100.0;
        }

        $direction = $delta > 0 ? 'increase' : ($delta < 0 ? 'decrease' : 'flat');
        $color = match ($direction) {
            'increase' => 'green',
            'decrease' => 'red',
            default => 'gray',
        };

        return [
            'pct' => $pct,
            'direction' => $direction,
            'color' => $color,
        ];
    }

    protected function rangeLabel(Carbon $start, Carbon $end): string
    {
        return $start->format('F(d-m-Y)') . '-' . $end->format('F(d-m-Y)');
    }

    protected function emptyTotals(): array
    {
        return [
            'sale_qty' => 0,
            'return_qty' => 0,
            'net_qty' => 0,
            'sale_amount' => 0,
            'return_amount' => 0,
            'net_amount' => 0,
            'production_qty' => 0,

            'payment_amount' => 0,
            'payment_count'  => 0,
        ];
    }

    protected function addToTotals(array $totals, array $row): array
    {
        $totals['sale_qty'] += $this->num($row['sale_qty'] ?? 0);
        $totals['return_qty'] += $this->num($row['return_qty'] ?? 0);
        $totals['net_qty'] += $this->num($row['net_qty'] ?? 0);

        $totals['sale_amount'] += $this->num($row['sale_amount'] ?? 0);
        $totals['return_amount'] += $this->num($row['return_amount'] ?? 0);
        $totals['net_amount'] += $this->num($row['net_amount'] ?? 0);

        $totals['production_qty'] += $this->num($row['production_qty'] ?? 0);

        $totals['payment_amount'] += $this->num($row['payment_amount'] ?? 0);
        $totals['payment_count']  += (int)($row['payment_count'] ?? 0);


        foreach ($totals as $k => $v) {
            $totals[$k] = round((float)$v, 2);
        }

        return $totals;
    }

    private function emptySummary(): array
    {
        return [
            'sale_qty' => 0,
            'return_qty' => 0,
            'production_qty' => 0,
            'sale_bag_qty' => 0,
            'return_bag_qty' => 0,
            'production_bag_qty' => 0,
            'sale_qty_kg' => 0,
            'return_qty_kg' => 0,
            'production_qty_kg' => 0,
            'sale_amount' => 0,
            'return_amount' => 0,
        ];
    }

    private function num(mixed $v): float
    {
        if (is_numeric($v)) return (float)$v;

        if (is_string($v)) {
            $clean = trim($v);
            if ($clean === '') return 0.0;
            $clean = preg_replace('/[^\d\.\-]/', '', $clean);
            return is_numeric($clean) ? (float)$clean : 0.0;
        }

        return 0.0;
    }

    private function displayType(string $type): string
    {
        return ucwords(str_replace('_', ' ', $type));
    }
}