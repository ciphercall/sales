<?php

namespace App\Services\Reports;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class OfficerWiseFeedSalesService
{
    public function __construct(
        private readonly OfficerWiseFeedTargetService $targetService
    ) {}

    public function generate(
        int $year,
        int $companyId = 2,
        ?int $zoneId = null,
        ?int $employeeId = null,
        int $throughMonth = 12,
        int $fromMonth = 1
    ): array {

        if ($fromMonth < 1 || $throughMonth > 12 || $fromMonth > $throughMonth) {
            throw new \InvalidArgumentException("Invalid reporting month range.");
        }

        // Employee Setup is the authoritative source of current zone membership.
        // Feed sales are company 2, but sales employees may belong to
        // Demo Trading & Hatchery (company 3): do not filter the
        // employee roster using the feed-order company ID.
        $roster = DB::table('sales_employees_flat as e')
            ->join('zones as z', 'z.id', '=', 'e.zoneId')
            ->whereRaw("LOWER(TRIM(COALESCE(e.status::text, ''))) = 'approved'")
            ->when(
                $zoneId !== null,
                fn ($q) => $q->where('e.zoneId', $zoneId)
            )
            ->when(
                $employeeId !== null,
                fn ($q) => $q->where('e.employeeId', $employeeId)
            )
            ->selectRaw('
                e."employeeId" AS employee_id,
                e."employeeName" AS employee_name,
                e."designationName" AS designation,
                z.id AS zone_id,
                z."zoneName" AS zone_name
            ')
            ->get();

        $employees = [];
        $rosterByEmployeeId = [];

        foreach ($roster as $row) {
            $zid = (int) $row->zone_id;
            $eid = (int) $row->employee_id;
            $key = $zid . ':' . $eid;

            $rosterByEmployeeId[$eid] = $key;

            $employees[$key] = $this->emptyEmployee(
                $zid,
                $row->zone_name ?: 'Unassigned Zone',
                $eid,
                $row->employee_name ?: "Employee #{$eid}",
                $row->designation ?: '—'
            );
        }

        // Load all approved targets, then map them to the employee's
        // CURRENT zone. Dealer/target zone must not create a report row.
        $targets = $this->targetService->generate(
            $year,
            $companyId,
            null,
            $employeeId,
            $throughMonth
        );

        //
       
\Illuminate\Support\Facades\Log::debug(
    'Officer Target Investigation',
    [
        'year' => $year,
        'companyId' => $companyId,

        'allPlans' => DB::table('sales_target_plans')
            ->where('year', $year)
            ->select(
                'id',
                'company_id',
                'month',
                'period_type',
                'status',
                'target_code'
            )
            ->orderBy('month')
            ->get()
            ->toArray(),

        'targetServiceEmployeeIds' =>
            collect($targets['zones'] ?? [])
                ->flatMap(fn ($zone) =>
                    $zone['employees'] ?? []
                )
                ->pluck('employeeId')
                ->values()
                ->all(),

        'approvedPlanIdsByMonth' =>
            $targets['approvedPlanIdsByMonth'] ?? [],
    ]
);

        //


        foreach ($targets['zones'] ?? [] as $zone) {
            foreach ($zone['employees'] ?? [] as $emp) {
                $eid = (int) $emp['employeeId'];

                if (!isset($rosterByEmployeeId[$eid])) {
                    continue;
                }

                $key = $rosterByEmployeeId[$eid];

                foreach ($emp['monthlyTon'] ?? [] as $month => $ton) {
                    $month = (int) $month;
                    if ($month < 1 || $month > 12 || $ton === null) {
                        continue;
                    }

                    $employees[$key]['monthlyTargetTon'][$month] =
                        (float) ($employees[$key]['monthlyTargetTon'][$month] ?? 0)
                        + (float) $ton;
                }
            }
        }

        // Retain all existing approved sale/return calculations.
        // IMPORTANT: pass null for the dealer-zone filter because sales
        // are now attributed to the employee's CURRENT roster zone.
        $transactions = $this->getTransactions(
            $year,
            $companyId,
            null,
            $employeeId
        );

        foreach ($transactions as $row) {
            $eid = (int) $row->employee_id;

            // Excludes employees outside the selected/current zone,
            // unassigned employees, and unapproved employees.
            if (!isset($rosterByEmployeeId[$eid])) {
                continue;
            }

            $key = $rosterByEmployeeId[$eid];
            $month = (int) $row->month_no;

            if ($month < 1 || $month > 12) {
                continue;
            }

            $sign = $row->transaction_type === 'return' ? -1 : 1;

            $employees[$key]['monthlySalesKg'][$month] +=
                $sign * (float) $row->qty_kg;

            $employees[$key]['monthlyBag'][$month] +=
                $sign * (float) $row->qty_bag;
        }

        // 3. Final employee calculations.
        $result = [];

        foreach ($employees as $employee) {

            for ($month = 1; $month <= 12; $month++) {
                $employee['monthlyTon'][$month] = round(
                    $employee['monthlySalesKg'][$month] / 1000,
                    4
                );

                $employee['monthlyBag'][$month] = round(
                    $employee['monthlyBag'][$month],
                    4
                );
            }

            $monthly = $employee['monthlyTon'];

            $employee['firstHalfTon'] = round(
                array_sum(array_slice($monthly, 0, 6)),
                4
            );

            $employee['secondHalfTon'] = round(
                array_sum(array_slice($monthly, 6, 6)),
                4
            );

            $employee['annualSalesTon'] = round(
                array_sum($monthly),
                4
            );

            $employee['ytdSalesTon'] = round(
                array_sum(
                    array_slice($monthly, $fromMonth - 1, $throughMonth - $fromMonth + 1)
                ),
                4
            );

            $employee['monthlyAverageTon'] = round(
                $employee['ytdSalesTon'] / ($throughMonth - $fromMonth + 1),
                4
            );

            $employee['ytdBag'] = round(
                array_sum(
                    array_slice(
                        $employee['monthlyBag'],
                        $fromMonth - 1,
                        $throughMonth - $fromMonth + 1
                    )
                ),
                4
            );

            $employee['annualTargetTon'] = round(
                array_sum(
                    array_map(
                        fn ($v) => (float) ($v ?? 0),
                        $employee['monthlyTargetTon']
                    )
                ),
                4
            );

            $employee['ytdTargetTon'] = round(
                array_sum(
                    array_map(
                        fn ($v) => (float) ($v ?? 0),
                        array_slice(
                            $employee['monthlyTargetTon'],
                            $fromMonth - 1,
                            $throughMonth - $fromMonth + 1
                        )
                    )
                ),
                4
            );

            $employee['achievementPercent'] =
                $employee['ytdTargetTon'] > 0
                    ? round(
                        $employee['ytdSalesTon']
                        / $employee['ytdTargetTon'] * 100,
                        2
                    )
                    : null;

            unset($employee['monthlySalesKg']);

            $result[] = $employee;
        }

        // 4. Actual selected-period sales ranking (existing global rank retained).
        usort($result, function ($a, $b) {
            return ($b['ytdSalesTon'] <=> $a['ytdSalesTon'])
                ?: strcasecmp(
                    $a['employeeName'],
                    $b['employeeName']
                );
        });

        $previousScore = null;
        $previousRank = 0;

        foreach ($result as $index => &$employee) {

            $score = $employee['ytdSalesTon'];

            if (
                $previousScore === null ||
                abs($score - $previousScore) > 0.00001
            ) {
                $previousRank = $index + 1;
                $previousScore = $score;
            }

            $employee['rank'] = $previousRank;
        }

        unset($employee);

        // 5. Zone-wise grouping.
        $zones = [];

        foreach ($result as $employee) {

            $id = $employee['zoneId'];

            if (!isset($zones[$id])) {
                $zones[$id] = [
                    'zoneId' => $id,
                    'zoneName' => $employee['zoneName'],
                    'employees' => [],
                    'totals' => $this->emptyTotals(),
                ];
            }

            $zones[$id]['employees'][] = $employee;

            $this->addTotals(
                $zones[$id]['totals'],
                $employee
            );
        }

        foreach ($zones as &$zone) {
            // Rank inside each zone, not across all zones. Same positive sales share rank.
            usort($zone['employees'], static fn ($a, $b) =>
                ($b['ytdSalesTon'] <=> $a['ytdSalesTon'])
                ?: strcasecmp($a['employeeName'], $b['employeeName'])
            );
            $previousSales = null;
            $previousRank = 0;
            foreach ($zone['employees'] as $index => &$officer) {
                $sales = (float) $officer['ytdSalesTon'];
                if ($sales <= 0) {
                    $officer['zoneRank'] = null;
                    continue;
                }
                if ($previousSales === null || abs($sales - $previousSales) > 0.00001) {
                    $previousRank = $index + 1;
                    $previousSales = $sales;
                }
                $officer['zoneRank'] = $previousRank;
            }
            unset($officer);
            $this->finalizeTotals(
                $zone['totals'],
                $throughMonth - $fromMonth + 1
            );
        }

        unset($zone);

        uasort(
            $zones,
            fn ($a, $b) =>
                $b['totals']['ytdSalesTon']
                <=> $a['totals']['ytdSalesTon']
        );

        // 6. Grand total.
        $grand = $this->emptyTotals();

        foreach ($result as $employee) {
            $this->addTotals($grand, $employee);
        }

        $this->finalizeTotals($grand, $throughMonth - $fromMonth + 1);

        return [
            'year' => $year,
            'companyId' => $companyId,
            'fromMonth' => $fromMonth,
            'throughMonth' => $throughMonth,
            'unit' => 'Ton',
            'salesBasis' => 'approved_feed_sales_minus_approved_returns',
            'targetBasis' => 'approved_monthly_employee_sales_target',
            'rankingBasis' => 'actual_ytd_sales_ton',
            'zoneBasis' => 'sales_employee_current_zone',
            'averageBasis' => 'selected_period_sales_divided_by_selected_calendar_months',
            'zones' => array_values($zones),
            'totals' => $grand,
            'employeeCount' => count($result),
            'approvedPlanIdsByMonth' =>
                $targets['approvedPlanIdsByMonth'] ?? [],
        ];
    }

    private function emptyEmployee(
        int $zoneId,
        string $zoneName,
        int $employeeId,
        string $employeeName,
        string $designation
    ): array {
        return [
            'zoneId' => $zoneId,
            'zoneName' => $zoneName,
            'employeeId' => $employeeId,
            'employeeName' => $employeeName,
            'designation' => $designation,
            'monthlySalesKg' => array_fill(1, 12, 0),
            'monthlyTon' => array_fill(1, 12, 0),
            'monthlyBag' => array_fill(1, 12, 0),
            'monthlyTargetTon' => array_fill(1, 12, null),
        ];
    }

    private function emptyTotals(): array
    {
        return [
            'monthlyTon' => array_fill(1, 12, 0),
            'monthlyBag' => array_fill(1, 12, 0),
            'annualSalesTon' => 0,
            'ytdSalesTon' => 0,
            'ytdBag' => 0,
            'annualTargetTon' => 0,
            'ytdTargetTon' => 0,
            'monthlyAverageTon' => 0,
            'achievementPercent' => null,
            'employeeCount' => 0,
        ];
    }

    private function addTotals(
        array &$total,
        array $employee
    ): void {

        for ($month = 1; $month <= 12; $month++) {

            $total['monthlyTon'][$month] +=
                $employee['monthlyTon'][$month];

            $total['monthlyBag'][$month] +=
                $employee['monthlyBag'][$month];
        }

        foreach ([
            'annualSalesTon',
            'ytdSalesTon',
            'ytdBag',
            'annualTargetTon',
            'ytdTargetTon',
        ] as $key) {
            $total[$key] += $employee[$key];
        }

        $total['employeeCount']++;
    }

    private function finalizeTotals(
        array &$total,
        int $throughMonth
    ): void {

        foreach (range(1, 12) as $month) {
            $total['monthlyTon'][$month] =
                round($total['monthlyTon'][$month], 4);

            $total['monthlyBag'][$month] =
                round($total['monthlyBag'][$month], 4);
        }

        foreach ([
            'annualSalesTon',
            'ytdSalesTon',
            'ytdBag',
            'annualTargetTon',
            'ytdTargetTon',
        ] as $key) {
            $total[$key] = round($total[$key], 4);
        }

        $total['monthlyAverageTon'] = round(
            $total['ytdSalesTon'] / $throughMonth,
            4
        );

        $total['achievementPercent'] =
            $total['ytdTargetTon'] > 0
                ? round(
                    $total['ytdSalesTon']
                    / $total['ytdTargetTon'] * 100,
                    2
                )
                : null;
    }

    private function quantitySubquery(
        string $table,
        string $foreignKey,
        string $quantityColumn = 'qty'
    ): Builder {

        $weight = "COALESCE(
            (substring(
                pq.\"sizeOrWeight\"::text
                from '([0-9]+([.][0-9]+)?)'
            ))::numeric, 0
        )";

        // Feed sales return details store the returned quantity in rQty,
        // whereas feed order details use qty.
        if (!in_array($quantityColumn, ['qty', 'rQty'], true)) {
            throw new \InvalidArgumentException('Invalid quantity column.');
        }
        $quantity = 'COALESCE(qd."' . $quantityColumn . '"::numeric, 0)';

        $isBag = "LOWER(TRIM(
            COALESCE(qu.name::text, '')
        )) IN ('bag', 'bags', 'bgs')";

        $kg = "CASE WHEN {$isBag}
            THEN {$quantity} * {$weight}
            ELSE {$quantity} END";

        $bag = "CASE
            WHEN {$isBag} THEN {$quantity}
            WHEN {$weight} > 0
                THEN {$quantity} / NULLIF({$weight}, 0)
            ELSE 0 END";

        return DB::table($table . ' as qd')
            ->leftJoin(
                'products as pq',
                'pq.id',
                '=',
                'qd.productId'
            )
            ->leftJoin(
                'units as qu',
                'qu.id',
                '=',
                'qd.unitId'
            )
            ->selectRaw(
                'qd."' . $foreignKey
                . '"::bigint AS document_id'
            )
            ->selectRaw("SUM({$kg}) AS qty_kg")
            ->selectRaw("SUM({$bag}) AS qty_bag")
            ->groupBy('qd.' . $foreignKey);
    }

    private function getTransactions(
        int $year,
        int $companyId,
        ?int $zoneId,
        ?int $employeeId
    ) {

        $start = "{$year}-01-01";
        $end = "{$year}-12-31";

        // Approved sales.
        $sales = DB::table('feed_orders as o')
            ->join(
                'sales_employees_flat as e',
                DB::raw('e."employeeId"'),
                '=',
                DB::raw('o."salesPerson"::bigint')
            )
            ->leftJoin(
                'dealers as d',
                'd.id',
                '=',
                'o.dealerId'
            )
            ->leftJoin(
                'zones as z',
                'z.id',
                '=',
                'd.zoneId'
            )
            ->leftJoinSub(
                $this->quantitySubquery(
                    'feed_order_details',
                    'feedId'
                ),
                'fq',
                'fq.document_id',
                '=',
                'o.id'
            )
            ->whereNull('o.deleted_at')
            ->where('o.companyId', $companyId)
            ->where('o.saleCategoryId', 5)
            ->whereBetween(
                DB::raw('o."invoiceDate"::date'),
                [$start, $end]
            )
            ->whereRaw(
                "LOWER(COALESCE(o.status::text,'')) IN ('approved','1')"
            )
            ->when(
                $zoneId !== null,
                fn ($q) => $q->where('d.zoneId', $zoneId)
            )
            ->when(
                $employeeId !== null,
                fn ($q) => $q->where('e.employeeId', $employeeId)
            )
            ->selectRaw("
                e.\"employeeId\" AS employee_id,
                MAX(e.\"employeeName\") AS employee_name,
                MAX(e.\"designationName\") AS designation,
                d.\"zoneId\" AS zone_id,
                MAX(z.\"zoneName\") AS zone_name,
                EXTRACT(MONTH FROM o.\"invoiceDate\"::date)::int AS month_no,
                'sale'::text AS transaction_type,
                SUM(COALESCE(fq.qty_kg,0)) AS qty_kg,
                SUM(COALESCE(fq.qty_bag,0)) AS qty_bag
            ")
            ->groupByRaw('
                e."employeeId",
                d."zoneId",
                EXTRACT(MONTH FROM o."invoiceDate"::date)
            ')
            ->get();

        // Approved returns, attributed to their return month.
        $returns = DB::table('feed_sales_returns as r')
            ->join(
                'feed_orders as o',
                'o.id',
                '=',
                'r.saleId'
            )
            ->join(
                'sales_employees_flat as e',
                DB::raw('e."employeeId"'),
                '=',
                DB::raw('o."salesPerson"::bigint')
            )
            ->leftJoin(
                'dealers as d',
                'd.id',
                '=',
                DB::raw(
                    'COALESCE(r."dealerId"::bigint, o."dealerId"::bigint)'
                )
            )
            ->leftJoin(
                'zones as z',
                'z.id',
                '=',
                'd.zoneId'
            )
            ->leftJoinSub(
                $this->quantitySubquery(
                    'feed_sales_return_details',
                    'saleReturnId',
                    'rQty'
                ),
                'fq',
                'fq.document_id',
                '=',
                'r.id'
            )
            ->whereNull('r.deleted_at')
            ->where('o.companyId', $companyId)
            ->where('o.saleCategoryId', 5)
            ->whereBetween(
                DB::raw(
                    'COALESCE(r."returnDate",r."invoiceDate")::date'
                ),
                [$start, $end]
            )
            ->whereRaw(
                "LOWER(COALESCE(r.status::text,'')) IN ('approved','1')"
            )
            ->when(
                $zoneId !== null,
                fn ($q) => $q->where('d.zoneId', $zoneId)
            )
            ->when(
                $employeeId !== null,
                fn ($q) => $q->where('e.employeeId', $employeeId)
            )
            ->selectRaw("
                e.\"employeeId\" AS employee_id,
                MAX(e.\"employeeName\") AS employee_name,
                MAX(e.\"designationName\") AS designation,
                d.\"zoneId\" AS zone_id,
                MAX(z.\"zoneName\") AS zone_name,
                EXTRACT(
                    MONTH FROM
                    COALESCE(r.\"returnDate\",r.\"invoiceDate\")::date
                )::int AS month_no,
                'return'::text AS transaction_type,
                SUM(COALESCE(fq.qty_kg,0)) AS qty_kg,
                SUM(COALESCE(fq.qty_bag,0)) AS qty_bag
            ")
            ->groupByRaw('
                e."employeeId",
                d."zoneId",
                EXTRACT(
                    MONTH FROM
                    COALESCE(r."returnDate",r."invoiceDate")::date
                )
            ')
            ->get();

        return $sales->concat($returns);
    }
}
