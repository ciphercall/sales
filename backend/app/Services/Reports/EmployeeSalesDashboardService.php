<?php

namespace App\Services\Reports;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class EmployeeSalesDashboardService
{
    /*
     |--------------------------------------------------------------------------
     | Dealer/Report types
     |--------------------------------------------------------------------------
     */
    private const MODULES = [
        'feed'       => 'Feed',
        'chicks'     => 'Chicks',
        'egg'        => 'Egg',
        'fertilizer' => 'Fertilizer',
        'live_bird'  => 'Live Bird',
        'cull_bird'  => 'Cull Bird',
    ];
    /*
     |--------------------------------------------------------------------------
     | Live Bird / Cull Bird category IDs
     |--------------------------------------------------------------------------
     */
    private const LIVE_BIRD_CATEGORY_ID = 2;
    private const CULL_BIRD_CATEGORY_ID = 3;
    /*
     |--------------------------------------------------------------------------
     | Payment paymentFor mapping
     |--------------------------------------------------------------------------
     */
    private const PAYMENT_FOR_MODULE = [
        1 => 'feed',
        2 => 'chicks',
        3 => 'live_bird',
        4 => 'cull_bird',
        5 => 'egg',
        7 => 'fertilizer',
    ];
    /*
     |--------------------------------------------------------------------------
     | Main service method
     |--------------------------------------------------------------------------
     */
    public function getDashboard(array $filters): array
    {
        $modules = $this->selectedModules($filters);
        return [
            'report' => $this->buildReport(
                $filters,
                $modules
            ),
        ];
    }
    /*
     |--------------------------------------------------------------------------
     | Build final report
     |--------------------------------------------------------------------------
     */
    private function buildReport(
        array $filters,
        array $modules
    ): array {
        $transactionRows = $this->getTransactionRows(
            $filters,
            $modules
        );
        $employeeMatrix = [];
        foreach ($transactionRows as $row) {
            $this->addTransactionToMatrix(
                $employeeMatrix,
                $row
            );
        }
        $paymentRows = $this->getPaymentRows(
            $filters,
            $modules
        );
        $paymentResult = $this->allocatePayments(
            $employeeMatrix,
            $paymentRows,
            $modules
        );
        $selectedEmployeeIds = $this->integerList(
            $filters['employeeIds'] ?? []
        );
        if (!empty($selectedEmployeeIds)) {
            $this->appendMissingSelectedEmployees(
                $employeeMatrix,
                $selectedEmployeeIds
            );
        }
        $formattedEmployees = [];
        foreach (
            $employeeMatrix as $employeeId => $employee
        ) {
            if (
                !empty($selectedEmployeeIds) &&
                !in_array(
                    (int) $employeeId,
                    $selectedEmployeeIds,
                    true
                )
            ) {
                continue;
            }
            $formattedEmployees[] = $this->formatEmployee(
                $employee,
                $modules
            );
        }
        usort(
            $formattedEmployees,
            function (array $first, array $second): int {
                return strcasecmp(
                    $first['employeeName'],
                    $second['employeeName']
                );
            }
        );
        /*
         |--------------------------------------------------------------------------
         | Employee pagination
         |--------------------------------------------------------------------------
         */
        $totalEmployees = count($formattedEmployees);
        $page = max(
            (int) ($filters['page'] ?? 1),
            1
        );
        $perPage = min(
            max(
                (int) ($filters['perPage'] ?? 25),
                1
            ),
            100
        );
        $offset = ($page - 1) * $perPage;
        $paginatedEmployees = array_slice(
            $formattedEmployees,
            $offset,
            $perPage
        );
        return [
            'isTypeGrouped' => count($modules) > 1,
            'isEmployeeCollapsed' => $totalEmployees > 1,
            'employees' => array_values(
                $paginatedEmployees
            ),
            'meta' => [
                'currentPage'   => $page,
                'perPage'       => $perPage,
                'totalEmployees' => $totalEmployees,
                'from' => $totalEmployees > 0
                    ? $offset + 1
                    : 0,
                'to' => min(
                    $offset + $perPage,
                    $totalEmployees
                ),
                'lastPage' => max(
                    (int) ceil(
                        $totalEmployees / $perPage
                    ),
                    1
                ),
            ],
            'paymentAllocation' => [
                'method' =>
                'proportional_by_approved_net_sales',
                'description' =>
                'Payment authBy is not used. ' .
                    'Approved payment is collected dealer and type-wise. ' .
                    'Employee filters are applied before allocation. ' .
                    'For one selected employee, the dealer payment is shown ' .
                    'in full; for multiple selected employees, it is allocated ' .
                    'by approved net sales proportion (sale minus return).',
                'actualApprovedPayment' =>
                $this->fromCents(
                    $paymentResult['actual_payment_cents']
                ),
                'allocatedPayment' =>
                $this->fromCents(
                    $paymentResult['allocated_payment_cents']
                ),
                'unallocatedPayment' =>
                $this->fromCents(
                    $paymentResult['unallocated_payment_cents']
                ),
                'unallocatedByType' =>
                $this->formatMoneyByModule(
                    $paymentResult['unallocated_by_type'],
                    $modules
                ),
            ],
        ];
    }
    /*
     |--------------------------------------------------------------------------
     | Collect module-wise transaction rows
     |--------------------------------------------------------------------------
     */
    private function getTransactionRows(
        array $filters,
        array $modules
    ): Collection {
        $rows = collect();
        foreach ($modules as $module) {
            switch ($module) {
                case 'feed':
                    $rows = $rows
                        ->concat(
                            $this->getFeedOrderRows(
                                $filters,
                                'feed'
                            )
                        )
                        ->concat(
                            $this->getFeedReturnRows(
                                $filters,
                                'feed'
                            )
                        );
                    break;
                case 'fertilizer':
                    $rows = $rows
                        ->concat(
                            $this->getFeedOrderRows(
                                $filters,
                                'fertilizer'
                            )
                        )
                        ->concat(
                            $this->getFeedReturnRows(
                                $filters,
                                'fertilizer'
                            )
                        );
                    break;
                case 'egg':
                    $rows = $rows
                        ->concat(
                            $this->getEggOrderRows(
                                $filters
                            )
                        )
                        ->concat(
                            $this->getEggReturnRows(
                                $filters
                            )
                        );
                    break;
                case 'chicks':
                    $rows = $rows
                        ->concat(
                            $this->getChicksOrderRows(
                                $filters
                            )
                        )
                        ->concat(
                            $this->getChicksReturnRows(
                                $filters
                            )
                        );
                    break;
                case 'live_bird':
                    $rows = $rows
                        ->concat(
                            $this->getLiveBirdOrderRows(
                                $filters,
                                'live_bird',
                                self::LIVE_BIRD_CATEGORY_ID
                            )
                        )
                        ->concat(
                            $this->getLiveBirdReturnRows(
                                $filters,
                                'live_bird',
                                self::LIVE_BIRD_CATEGORY_ID
                            )
                        );
                    break;
                case 'cull_bird':
                    $rows = $rows
                        ->concat(
                            $this->getLiveBirdOrderRows(
                                $filters,
                                'cull_bird',
                                self::CULL_BIRD_CATEGORY_ID
                            )
                        )
                        ->concat(
                            $this->getLiveBirdReturnRows(
                                $filters,
                                'cull_bird',
                                self::CULL_BIRD_CATEGORY_ID
                            )
                        );
                    break;
            }
        }
        return $rows;
    }
    /*
     |--------------------------------------------------------------------------
     | Feed / Fertilizer approved sales
     |--------------------------------------------------------------------------
     */
    private function getFeedOrderRows(
        array $filters,
        string $module
    ): Collection {
        $query = DB::table('feed_orders as o')
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        DB::raw('e."employeeId"'),
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                'd.id',
                '=',
                'o.dealerId'
            )
            ->leftJoin(
                'categories as c',
                'c.id',
                '=',
                'o.saleCategoryId'
            )
            ->whereNull('o.deleted_at')
            ->whereBetween(
                DB::raw('o."invoiceDate"::date'),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        o."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyFeedCategoryFilter(
            $query,
            $module
        );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        $query->leftJoinSub(
            $this->feedQuantitySubquery('feed_order_details', 'feedId'),
            'fq',
            'fq.document_id',
            '=',
            'o.id'
        );

        return $query
            ->selectRaw("
                '{$module}'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                d.\"zoneId\"::bigint
                    AS zone_id,
                'sale'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        o.\"totalAmount\",
                        0
                    )
                )::numeric AS amount,

                SUM(COALESCE(fq.qty_bag, 0))::numeric AS qty_bag,
                SUM(COALESCE(fq.qty_kg, 0))::numeric AS qty_kg
            ")
            ->groupBy([
                'e.employeeId',
                'd.id',
                'd.zoneId',
            ])
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Feed / Fertilizer approved returns
     |--------------------------------------------------------------------------
     */
    /**
     * Feed/Fertilizer quantities are stored in KG in the current sales details.
     * Convert KG to bags using each product's pack size (50/25/40/5/1 KG).
     * Explicit bag UOM is also supported; the default is KG, as in the
     * verified Depot Report example (51,800 KG = 1,036 bags of 50 KG).
     * One row per document avoids multiplying invoice amounts.
     */
    private function feedQuantitySubquery(string $table, string $foreignKey): Builder
    {
        $weight = "COALESCE((substring(pq.\"sizeOrWeight\"::text from '([0-9]+([.][0-9]+)?)'))::numeric, 0)";
        $quantity = 'COALESCE(qd."qty"::numeric, 0)';
        $isBagUnit = "LOWER(TRIM(COALESCE(qu.name::text, ''))) IN ('bag', 'bags', 'bgs')";

        // Bag unit -> multiply by product pack KG; KG unit -> already KG.
        $qtyBag = "CASE WHEN {$isBagUnit} THEN {$quantity} "
            . "WHEN {$weight} > 0 THEN {$quantity} / NULLIF({$weight}, 0) "
            . "ELSE 0 END";
        $qtyKg = "CASE WHEN {$isBagUnit} THEN {$quantity} * {$weight} "
            . "ELSE {$quantity} END";

        return DB::table($table . ' as qd')
            ->leftJoin('products as pq', 'pq.id', '=', 'qd.productId')
            ->leftJoin('units as qu', 'qu.id', '=', 'qd.unitId')
            ->selectRaw('qd."' . $foreignKey . '"::bigint AS document_id')
            ->selectRaw("SUM({$qtyBag})::numeric AS qty_bag")
            ->selectRaw("SUM({$qtyKg})::numeric AS qty_kg")
            ->groupBy('qd.' . $foreignKey);
    }

    private function getFeedReturnRows(
        array $filters,
        string $module
    ): Collection {
        $query = DB::table(
            'feed_sales_returns as r'
        )
            ->join(
                'feed_orders as o',
                function ($join) {
                    $join->on(
                        'o.id',
                        '=',
                        DB::raw(
                            'r."saleId"::bigint'
                        )
                    );
                }
            )
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        DB::raw('e."employeeId"'),
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                function ($join) {
                    $join->on(
                        'd.id',
                        '=',
                        DB::raw(
                            'COALESCE(
                                r."dealerId"::bigint,
                                o."dealerId"::bigint
                            )'
                        )
                    );
                }
            )
            ->leftJoin(
                'categories as c',
                'c.id',
                '=',
                'o.saleCategoryId'
            )
            ->whereNull('r.deleted_at')
            ->whereBetween(
                DB::raw(
                    'COALESCE(
                        r."returnDate",
                        r."invoiceDate"
                    )::date'
                ),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        r."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyFeedCategoryFilter(
            $query,
            $module
        );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        $query->leftJoinSub(
            $this->feedQuantitySubquery('feed_sales_return_details', 'saleReturnId'),
            'fq',
            'fq.document_id',
            '=',
            'r.id'
        );

        return $query
            ->selectRaw("
                '{$module}'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                d.\"zoneId\"::bigint
                    AS zone_id,
                'return'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        r.\"totalReturnAmount\",
                        0
                    )
                )::numeric AS amount,
                SUM(COALESCE(fq.qty_bag, 0))::numeric AS qty_bag,
                SUM(COALESCE(fq.qty_kg, 0))::numeric AS qty_kg
            ")
            ->groupBy([
                'e.employeeId',
                'd.id',
                'd.zoneId',
            ])
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Feed / Fertilizer category separation
     |--------------------------------------------------------------------------
     */
    private function applyFeedCategoryFilter(
        Builder $query,
        string $module
    ): void {
        if ($module === 'fertilizer') {
            $query->whereRaw(
                'LOWER(
                    COALESCE(
                        c.name,
                        \'\'
                    )
                ) LIKE ?',
                [
                    '%fertilizer%',
                ]
            );
            return;
        }
        $query->where(function ($subQuery) {
            $subQuery
                ->whereNull('c.name')
                ->orWhereRaw(
                    'LOWER(c.name) NOT LIKE ?',
                    [
                        '%fertilizer%',
                    ]
                );
        });
    }
    /*
     |--------------------------------------------------------------------------
     | Egg approved sales
     |--------------------------------------------------------------------------
     */
    private function getEggOrderRows(
        array $filters
    ): Collection {
        $query = DB::table('sales_orders as o')
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        DB::raw('e."employeeId"'),
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                'd.id',
                '=',
                'o.dealerId'
            )
            ->whereNull('o.deleted_at')
            ->whereBetween(
                DB::raw('o."invoiceDate"::date'),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        o."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        return $query
            ->selectRaw("
                'egg'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                d.\"zoneId\"::bigint
                    AS zone_id,
                'sale'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        o.\"totalAmount\",
                        0
                    )
                )::numeric AS amount
            ")
            ->groupBy([
                'e.employeeId',
                'd.id',
                'd.zoneId',
            ])
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Egg approved returns
     |--------------------------------------------------------------------------
     */
    private function getEggReturnRows(
        array $filters
    ): Collection {
        $query = DB::table('sales_returns as r')
            ->join(
                'sales_orders as o',
                function ($join) {
                    $join->on(
                        'o.id',
                        '=',
                        DB::raw(
                            'r."saleId"::bigint'
                        )
                    );
                }
            )
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        DB::raw('e."employeeId"'),
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                function ($join) {
                    $join->on(
                        'd.id',
                        '=',
                        DB::raw(
                            'COALESCE(
                                r."dealerId"::bigint,
                                o."dealerId"::bigint
                            )'
                        )
                    );
                }
            )
            ->whereNull('r.deleted_at')
            ->whereBetween(
                DB::raw(
                    'COALESCE(
                        r."returnDate",
                        r."invoiceDate"
                    )::date'
                ),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        r."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        return $query
            ->selectRaw("
                'egg'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                d.\"zoneId\"::bigint
                    AS zone_id,
                'return'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        r.\"totalReturnAmount\",
                        0
                    )
                )::numeric AS amount
            ")
            ->groupBy([
                'e.employeeId',
                'd.id',
                'd.zoneId',
            ])
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Chicks approved sales
     |--------------------------------------------------------------------------
     */
    private function getChicksOrderRows(
        array $filters
    ): Collection {
        $query = DB::table('chicks_sales as o')
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        'e.id',
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                function ($join) {
                    $join->on(
                        'd.id',
                        '=',
                        DB::raw(
                            'o."dealerId"::bigint'
                        )
                    );
                }
            )
            ->whereNull('o.deleted_at')
            ->whereBetween(
                DB::raw('o."invoiceDate"::date'),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        o."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'COALESCE(
                d."zoneId",
                o."cZoneId"::bigint
            )'
        );
        
        $query->leftJoinSub(
            DB::table('chicks_sale_details as csd')
                ->selectRaw('csd."chicksId"::bigint AS document_id')
                ->selectRaw('SUM(COALESCE(csd."saleQty", 0))::numeric AS chicks_qty')
                ->groupBy('csd.chicksId'),
            'cq',
            'cq.document_id',
            '=',
            'o.id'
        );

        return $query
            ->selectRaw("
                'chicks'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                COALESCE(
                    d.\"zoneId\",
                    o.\"cZoneId\"::bigint
                )::bigint AS zone_id,
                'sale'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        o.\"totalAmount\",
                        0
                    )
                )::numeric AS amount,
                SUM(COALESCE(cq.chicks_qty, 0))::numeric AS chicks_qty
            ")
            ->groupByRaw('
                e."employeeId",
                d.id,
                d."zoneId",
                o."cZoneId"
            ')
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Chicks approved returns
     |--------------------------------------------------------------------------
     */
    private function getChicksReturnRows(
        array $filters
    ): Collection {
        $query = DB::table(
            'chicks_sale_returns as r'
        )
            ->join(
                'chicks_sales as o',
                function ($join) {
                    $join->on(
                        'o.id',
                        '=',
                        DB::raw(
                            'r."saleId"::bigint'
                        )
                    );
                }
            )
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        'e.id',
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                function ($join) {
                    $join->on(
                        'd.id',
                        '=',
                        DB::raw(
                            'COALESCE(
                                r."dealerId"::bigint,
                                o."dealerId"::bigint
                            )'
                        )
                    );
                }
            )
            ->whereNull('r.deleted_at')
            ->whereBetween(
                DB::raw(
                    'COALESCE(
                        r."returnDate",
                        r."invoiceDate"
                    )::date'
                ),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        r."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'COALESCE(
                d."zoneId",
                r."cZoneId"::bigint,
                o."cZoneId"::bigint
            )'
        );
        return $query
            ->selectRaw("
                'chicks'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                COALESCE(
                    d.\"zoneId\",
                    r.\"cZoneId\"::bigint,
                    o.\"cZoneId\"::bigint
                )::bigint AS zone_id,
                'return'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        r.\"totalReturnAmount\",
                        0
                    )
                )::numeric AS amount
            ")
            ->groupByRaw('
                e."employeeId",
                d.id,
                d."zoneId",
                r."cZoneId",
                o."cZoneId"
            ')
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Live Bird / Cull Bird delivered sales
     |--------------------------------------------------------------------------
     */
    private function getLiveBirdOrderRows(
        array $filters,
        string $module,
        int $categoryId
    ): Collection {
        $query = DB::table('lb_orders as o')
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        DB::raw('e."employeeId"'),
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                'd.id',
                '=',
                'o.dealerId'
            )
            ->whereNull('o.deleted_at')
            ->where(
                'o.saleCategoryId',
                $categoryId
            )
            ->whereBetween(
                DB::raw('o."invoiceDate"::date'),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        o."status"::text,
                        \'\'
                    )
                ) = ?',
                [
                    'delivered',
                ]
            );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        return $query
            ->selectRaw("
                '{$module}'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                d.\"zoneId\"::bigint
                    AS zone_id,
                'sale'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        o.\"totalAmount\",
                        0
                    )
                )::numeric AS amount
            ")
            ->groupBy([
                'e.employeeId',
                'd.id',
                'd.zoneId',
            ])
            ->get();
    }
    private function getLiveBirdReturnRows(
        array $filters,
        string $module,
        int $categoryId
    ): Collection {
        $query = DB::table(
            'lb_sales_returns as r'
        )
            ->join(
                'lb_orders as o',
                function ($join) {
                    $join->on(
                        'o.id',
                        '=',
                        DB::raw(
                            'r."saleId"::bigint'
                        )
                    );
                }
            )
            ->join(
                'sales_employees_flat as e',
                function ($join) {
                    $join->on(
                        DB::raw('e."employeeId"'),
                        '=',
                        DB::raw(
                            'o."salesPerson"::bigint'
                        )
                    );
                }
            )
            ->leftJoin(
                'dealers as d',
                function ($join) {
                    $join->on(
                        'd.id',
                        '=',
                        DB::raw(
                            'COALESCE(
                                r."dealerId"::bigint,
                                o."dealerId"::bigint
                            )'
                        )
                    );
                }
            )
            ->whereNull('r.deleted_at')
            ->where(
                'o.saleCategoryId',
                $categoryId
            )
            ->whereBetween(
                DB::raw(
                    'COALESCE(
                        r."returnDate",
                        r."invoiceDate"
                    )::date'
                ),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        r."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyEmployeeFilter(
            $query,
            $filters,
            'e."employeeId"'
        );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        return $query
            ->selectRaw("
                '{$module}'::text AS module,
                e.\"employeeId\"::bigint
                    AS employee_id,
                MAX(e.\"employeeName\")
                    AS employee_name,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d.\"tradeName\"),
                    'Unknown Dealer'
                ) AS dealer_name,
                d.\"zoneId\"::bigint
                    AS zone_id,
                'return'::text
                    AS transaction_type,
                SUM(
                    COALESCE(
                        r.\"totalReturnAmount\",
                        0
                    )
                )::numeric AS amount
            ")
            ->groupBy([
                'e.employeeId',
                'd.id',
                'd.zoneId',
            ])
            ->get();
    }
    /*
     |--------------------------------------------------------------------------
     | Approved payment rows
     |--------------------------------------------------------------------------
     */
    private function getPaymentRows(
        array $filters,
        array $modules
    ): Collection {
        $paymentForIds = collect(
            self::PAYMENT_FOR_MODULE
        )
            ->filter(
                fn($module) => in_array(
                    $module,
                    $modules,
                    true
                )
            )
            ->keys()
            ->map(
                fn($id) => (int) $id
            )
            ->values()
            ->all();
        if (empty($paymentForIds)) {
            return collect();
        }
        $query = DB::table(
            'payment_receive_infos as p'
        )
            ->leftJoin(
                'dealers as d',
                function ($join) {
                    $join->on(
                        'd.id',
                        '=',
                        DB::raw(
                            'p."chartOfHeadId"::bigint'
                        )
                    );
                }
            )
            ->whereNull('p.deleted_at')
            ->whereIn(
                'p.paymentFor',
                $paymentForIds
            )
            ->whereBetween(
                DB::raw('p."recDate"::date'),
                [
                    $filters['fromDate'],
                    $filters['toDate'],
                ]
            )
            ->whereRaw(
                'LOWER(
                    COALESCE(
                        p."status"::text,
                        \'\'
                    )
                ) IN (?, ?)',
                [
                    'approved',
                    '1',
                ]
            );
        $this->applyDealerAndZoneFilters(
            $query,
            $filters,
            'd."zoneId"'
        );
        return $query
            ->selectRaw('
                p."paymentFor"::bigint
                    AS payment_for,
                COALESCE(d.id, 0)::bigint
                    AS dealer_id,
                COALESCE(
                    MAX(d."tradeName"),
                    \'Unknown Dealer\'
                ) AS dealer_name,
                d."zoneId"::bigint
                    AS zone_id,
                SUM(
                    COALESCE(
                        p.amount,
                        0
                    )
                )::numeric AS amount
            ')
            ->groupBy([
                'p.paymentFor',
                'd.id',
                'd.zoneId',
            ])
            ->get()
            ->map(function ($payment) {
                $paymentFor = (int)
                $payment->payment_for;
                return (object) [
                    'module' =>
                    self::PAYMENT_FOR_MODULE[$paymentFor] ?? null,
                    'dealer_id' =>
                    (int) $payment->dealer_id,
                    'dealer_name' =>
                    $payment->dealer_name,
                    'zone_id' =>
                    $payment->zone_id
                        ? (int) $payment->zone_id
                        : null,
                    'amount' =>
                    $payment->amount,
                ];
            })
            ->filter(
                fn($payment) =>
                $payment->module !== null
            )
            ->values();
    }
    /*
     |--------------------------------------------------------------------------
     | Dealer and zone filters
     |--------------------------------------------------------------------------
     */
    /*
     |--------------------------------------------------------------------------
     | Employee filter before payment allocation
     |--------------------------------------------------------------------------
     |
     | employeeIds contains sales_employees_flat.employeeId values. Applying
     | this filter while collecting sale/return rows ensures dealer payment is
     | allocated only among the employee(s) selected in the report.
     |
     */
    private function applyEmployeeFilter(
        Builder $query,
        array $filters,
        string $employeeExpression
    ): void {
        $employeeIds = $this->integerList(
            $filters['employeeIds'] ?? []
        );
        if (empty($employeeIds)) {
            return;
        }
        $placeholders = implode(
            ',',
            array_fill(
                0,
                count($employeeIds),
                '?'
            )
        );
        $query->whereRaw(
            "{$employeeExpression} IN ({$placeholders})",
            $employeeIds
        );
    }
    private function applyDealerAndZoneFilters(
        Builder $query,
        array $filters,
        string $zoneExpression
    ): void {
        $dealerIds = $this->integerList(
            $filters['dealerIds'] ?? []
        );
        $zoneIds = $this->integerList(
            $filters['zoneIds'] ?? []
        );
        if (!empty($dealerIds)) {
            $query->whereIn(
                'd.id',
                $dealerIds
            );
        }
        if (!empty($zoneIds)) {
            $placeholders = implode(
                ',',
                array_fill(
                    0,
                    count($zoneIds),
                    '?'
                )
            );
            $query->whereRaw(
                "{$zoneExpression} IN ({$placeholders})",
                $zoneIds
            );
        }
    }
    /*
     |--------------------------------------------------------------------------
     | Add transaction to employee matrix
     |--------------------------------------------------------------------------
     */
    private function addTransactionToMatrix(
        array &$matrix,
        object $row
    ): void {
        $employeeId = (int)
        $row->employee_id;
        $dealerId = (int)
        $row->dealer_id;
        $module = $row->module;
        $this->ensureEmployee(
            $matrix,
            $employeeId,
            $row->employee_name
        );
        $this->ensureDealer(
            $matrix[$employeeId],
            $dealerId,
            $row->dealer_name,
            $row->zone_id
                ? (int) $row->zone_id
                : null
        );
        $this->ensureType(
            $matrix[$employeeId]['dealers'][$dealerId]['types'],
            $module
        );
        $amountCents = $this->toCents(
            $row->amount
        );
        
        if (
            $module === 'chicks' &&
            $row->transaction_type === 'sale'
        ) {
            $matrix[$employeeId]['dealers'][$dealerId]['types'][$module]['chicksQty']
                += (float) ($row->chicks_qty ?? 0);
        }


        if (in_array($module, ['feed', 'fertilizer'], true)) {
            $qtySign = $row->transaction_type === 'return' ? -1 : 1;
            $matrix[$employeeId]['dealers'][$dealerId]['types'][$module]['qtyBag'] +=
                $qtySign * (float) ($row->qty_bag ?? 0);
            $matrix[$employeeId]['dealers'][$dealerId]['types'][$module]['qtyKg'] +=
                $qtySign * (float) ($row->qty_kg ?? 0);
        }


        if (
            $row->transaction_type === 'return'
        ) {
            $matrix[$employeeId]['dealers'][$dealerId]['types'][$module]['return'] += $amountCents;
            return;
        }
        $matrix[$employeeId]['dealers'][$dealerId]['types'][$module]['sale'] += $amountCents;
    }
    /*
     |--------------------------------------------------------------------------
     | Payment allocation without authBy
     |--------------------------------------------------------------------------
     */
    private function allocatePayments(
        array &$matrix,
        Collection $paymentRows,
        array $modules
    ): array {
        $actualPaymentCents = 0;
        $allocatedPaymentCents = 0;
        $unallocatedPaymentCents = 0;
        $unallocatedByType = array_fill_keys(
            $modules,
            0
        );
        foreach ($paymentRows as $payment) {
            $module = $payment->module;
            $dealerId = (int)
            $payment->dealer_id;
            $paymentCents = $this->toCents(
                $payment->amount
            );
            $actualPaymentCents +=
                $paymentCents;
            $owners = [];
            foreach (
                $matrix as $employeeId => $employee
            ) {
                $dealer =
                    $employee['dealers'][$dealerId]
                    ?? null;
                if (!$dealer) {
                    continue;
                }
                $raw =
                    $dealer['types'][$module]
                    ?? null;
                if (!$raw) {
                    continue;
                }
                $owners[(int) $employeeId] = [
                    'employee_id' =>
                    (int) $employeeId,
                    'weight' => max(
                        (int) ($raw['sale'] ?? 0)
                            - (int) ($raw['return'] ?? 0),
                        0
                    ),
                ];
            }
            if (empty($owners)) {
                $unallocatedPaymentCents +=
                    $paymentCents;
                $unallocatedByType[$module] +=
                    $paymentCents;
                continue;
            }
            $totalWeight = array_sum(
                array_column(
                    $owners,
                    'weight'
                )
            );
            if (
                $totalWeight <= 0 &&
                count($owners) === 1
            ) {
                $employeeId = array_key_first(
                    $owners
                );
                $this->addAllocatedPayment(
                    $matrix,
                    $employeeId,
                    $payment,
                    $paymentCents
                );
                $allocatedPaymentCents +=
                    $paymentCents;
                continue;
            }
            if ($totalWeight <= 0) {
                $unallocatedPaymentCents +=
                    $paymentCents;
                $unallocatedByType[$module] +=
                    $paymentCents;
                continue;
            }
            $remainingCents = $paymentCents;
            $ownerIds = array_keys($owners);
            $lastIndex = count($ownerIds) - 1;
            foreach (
                $ownerIds as $index => $employeeId
            ) {
                if ($index === $lastIndex) {
                    $allocatedCents =
                        $remainingCents;
                } else {
                    $allocatedCents = (int) floor(
                        $paymentCents *
                            (
                                $owners[$employeeId]['weight']
                                /
                                $totalWeight
                            )
                    );
                    $remainingCents -=
                        $allocatedCents;
                }
                $this->addAllocatedPayment(
                    $matrix,
                    $employeeId,
                    $payment,
                    $allocatedCents
                );
                $allocatedPaymentCents +=
                    $allocatedCents;
            }
        }
        return [
            'actual_payment_cents' =>
            $actualPaymentCents,
            'allocated_payment_cents' =>
            $allocatedPaymentCents,
            'unallocated_payment_cents' =>
            $unallocatedPaymentCents,
            'unallocated_by_type' =>
            $unallocatedByType,
        ];
    }
    /*
     |--------------------------------------------------------------------------
     | Add allocated payment
     |--------------------------------------------------------------------------
     */
    private function addAllocatedPayment(
        array &$matrix,
        int $employeeId,
        object $payment,
        int $paymentCents
    ): void {
        $dealerId = (int)
        $payment->dealer_id;
        $module = $payment->module;
        if (!isset($matrix[$employeeId])) {
            return;
        }
        $this->ensureDealer(
            $matrix[$employeeId],
            $dealerId,
            $payment->dealer_name,
            $payment->zone_id
        );
        $this->ensureType(
            $matrix[$employeeId]['dealers'][$dealerId]['types'],
            $module
        );
        $matrix[$employeeId]['dealers'][$dealerId]['types'][$module]['payment'] += $paymentCents;
    }
    /*
     |--------------------------------------------------------------------------
     | Add selected employees without transactions
     |--------------------------------------------------------------------------
     */
    private function appendMissingSelectedEmployees(
        array &$matrix,
        array $selectedEmployeeIds
    ): void {
        $employeeNames = DB::table(
            'sales_employees_flat'
        )
            ->whereIn(
                'employeeId',
                $selectedEmployeeIds
            )
            ->selectRaw('
                "employeeId"::bigint
                    AS employee_id,
                MAX("employeeName")
                    AS employee_name
            ')
            ->groupBy('employeeId')
            ->get()
            ->keyBy(
                fn($employee) =>
                (int) $employee->employee_id
            );
        foreach (
            $selectedEmployeeIds as $employeeId
        ) {
            if (isset($matrix[$employeeId])) {
                continue;
            }
            $employee = $employeeNames->get(
                $employeeId
            );
            $matrix[$employeeId] = [
                'employeeId' =>
                $employeeId,
                'employeeName' =>
                $employee->employee_name
                    ?? 'Employee #' . $employeeId,
                'dealers' => [],
            ];
        }
    }
    /*
     |--------------------------------------------------------------------------
     | Format one employee
     |--------------------------------------------------------------------------
     */
    private function formatEmployee(
        array $employee,
        array $modules
    ): array {
        $formattedDealers = [];
        foreach (
            $employee['dealers'] as $dealer
        ) {
            $dealerRaw = $this->blankTypeCollection(
                $modules
            );
            foreach ($modules as $module) {
                $dealerRaw[$module] =
                    $dealer['types'][$module]
                    ?? $this->blankRawAmounts();
            }
            $hasTransaction = false;
            foreach ($dealerRaw as $raw) {
                if (
                    (int) ($raw['sale'] ?? 0) !== 0 ||
                    (int) ($raw['return'] ?? 0) !== 0 ||
                    (int) ($raw['payment'] ?? 0) !== 0
                ) {
                    $hasTransaction = true;
                    break;
                }
            }
            if (!$hasTransaction) {
                continue;
            }
            $formatted = $this->formatTypeCollection(
                $dealerRaw,
                $modules
            );
            $formattedDealers[] = [
                'dealerId' =>
                $dealer['dealerId'],
                'dealerName' =>
                $dealer['dealerName'],
                'zoneId' =>
                $dealer['zoneId'],
                'types' =>
                $formatted['types'],

                'chicksQty' => (float) (
                    $formatted['types']['chicks']['chicksQty'] ?? 0
                ),
                'feedQtyBag' => (float) ($formatted['types']['feed']['qtyBag'] ?? 0),
                'feedQtyTon' => (float) ($formatted['types']['feed']['qtyTon'] ?? 0),
                'fertilizerQtyBag' => (float) ($formatted['types']['fertilizer']['qtyBag'] ?? 0),
                'fertilizerQtyTon' => (float) ($formatted['types']['fertilizer']['qtyTon'] ?? 0),

                'all' =>
                $formatted['all'],
            ];
        }
        usort(
            $formattedDealers,
            function (
                array $first,
                array $second
            ): int {
                $saleCompare =
                    $second['all']['sale']
                    <=>
                    $first['all']['sale'];
                if ($saleCompare !== 0) {
                    return $saleCompare;
                }
                return strcasecmp(
                    $first['dealerName'],
                    $second['dealerName']
                );
            }
        );
        $employeeChicksQty = array_sum(
    array_map(
        static fn(array $dealer): float =>
            (float) ($dealer['chicksQty'] ?? 0),
        $formattedDealers
    )
);
        $employeeFeedTon = array_sum(array_map(
            static fn(array $dealer): float => (float) ($dealer['feedQtyTon'] ?? 0),
            $formattedDealers
        ));
        $employeeFeedBag = array_sum(array_map(
            static fn(array $dealer): float => (float) ($dealer['feedQtyBag'] ?? 0),
            $formattedDealers
        ));

        $employeeFertilizerBag = array_sum(array_map(
            static fn(array $dealer): float => (float) ($dealer['fertilizerQtyBag'] ?? 0),
            $formattedDealers
        ));
        $employeeFertilizerTon = array_sum(array_map(
            static fn(array $dealer): float => (float) ($dealer['fertilizerQtyTon'] ?? 0),
            $formattedDealers
        ));

        return [
            
            'chicksQty' => round($employeeChicksQty, 4),
            'feedQtyBag' => round($employeeFeedBag, 4),
            'feedQtyTon' => round($employeeFeedTon, 4),
            'fertilizerQtyBag' => round($employeeFertilizerBag, 4),
            'fertilizerQtyTon' => round($employeeFertilizerTon, 4),

            'employeeId' =>
            $employee['employeeId'],
            'employeeName' =>
            $employee['employeeName'],
            'dealers' =>
            array_values($formattedDealers),
            'dealerCount' =>
            count($formattedDealers),
        ];
    }
    private function formatTypeCollection(
        array $rawTypes,
        array $modules
    ): array {
        $types = [];
        $allRaw = $this->blankRawAmounts();
        foreach ($modules as $module) {
            $raw = $rawTypes[$module]
                ?? $this->blankRawAmounts();
            $types[$module] =
                $this->finalizeAmounts($raw);
            $allRaw = $this->addRawAmounts(
                $allRaw,
                $raw
            );
        }
        return [
            'types' => $types,
            'all' => $this->finalizeAmounts(
                $allRaw
            ),
        ];
    }
    /*
     |--------------------------------------------------------------------------
     | Final amount calculation
     |--------------------------------------------------------------------------
     */
    private function finalizeAmounts(
        array $raw
    ): array {
        $sale = (int) (
            $raw['sale'] ?? 0
        );
        $return = (int) (
            $raw['return'] ?? 0
        );
        $payment = (int) (
            $raw['payment'] ?? 0
        );
        /*
         * Net = Sale - Return
         */
        $net = $sale - $return;
        /*
         * Balance = Net - Payment
         */
        $balance = $net - $payment;
        /*
         * Positive balance = Due
         * Negative balance = Extra
         */
        $due = max(
            $balance,
            0
        );
        $extra = max(
            -$balance,
            0
        );
        if ($due > 0) {
            $status = 'DUE';
        } elseif ($extra > 0) {
            $status = 'EXTRA';
        } else {
            $status = 'PAID';
        }
        $qtyBag = round((float) ($raw['qtyBag'] ?? 0), 4);
        $qtyKg = round((float) ($raw['qtyKg'] ?? 0), 4);

        $chicksQty = round(
            (float) ($raw['chicksQty'] ?? 0),
            4
        );

        return [
            'chicksQty' => $chicksQty,
            'qtyBag' => $qtyBag,
            'qtyTon' => round($qtyKg / 1000, 4),

            'sale' =>
            $this->fromCents($sale),
            'return' =>
            $this->fromCents($return),
            'net' =>
            $this->fromCents($net),
            'payment' =>
            $this->fromCents($payment),
            'balance' =>
            $this->fromCents($balance),
            'due' =>
            $this->fromCents($due),
            'extra' =>
            $this->fromCents($extra),
            'status' =>
            $status,
        ];
    }
    /*
     |--------------------------------------------------------------------------
     | Matrix helpers
     |--------------------------------------------------------------------------
     */
    private function ensureEmployee(
        array &$matrix,
        int $employeeId,
        string $employeeName
    ): void {
        if (isset($matrix[$employeeId])) {
            return;
        }
        $matrix[$employeeId] = [
            'employeeId' =>
            $employeeId,
            'employeeName' =>
            $employeeName,
            'dealers' => [],
        ];
    }
    private function ensureDealer(
        array &$employee,
        int $dealerId,
        string $dealerName,
        ?int $zoneId
    ): void {
        if (
            isset(
                $employee['dealers'][$dealerId]
            )
        ) {
            return;
        }
        $employee['dealers'][$dealerId] = [
            'dealerId' =>
            $dealerId,
            'dealerName' =>
            $dealerName,
            'zoneId' =>
            $zoneId,
            'types' => [],
        ];
    }
    private function ensureType(
        array &$types,
        string $module
    ): void {
        if (isset($types[$module])) {
            return;
        }
        $types[$module] =
            $this->blankRawAmounts();
    }
    private function blankRawAmounts(): array
    {
        return [
            'chicksQty' => 0,
            'qtyBag' => 0,
            'qtyKg' => 0,
            'sale' => 0,
            'return' => 0,
            'payment' => 0,
        ];
    }
    private function blankTypeCollection(
        array $modules
    ): array {
        $collection = [];
        foreach ($modules as $module) {
            $collection[$module] =
                $this->blankRawAmounts();
        }
        return $collection;
    }
    private function addRawAmounts(
        array $left,
        array $right
    ): array {
        return [
            'chicksQty' =>
            (float) ($left['chicksQty'] ?? 0)
            + (float) ($right['chicksQty'] ?? 0),
            'qtyBag' =>
            (float) ($left['qtyBag'] ?? 0) +
                (float) ($right['qtyBag'] ?? 0),
            'qtyKg' =>
            (float) ($left['qtyKg'] ?? 0) +
                (float) ($right['qtyKg'] ?? 0),

            'sale' =>
            (int) ($left['sale'] ?? 0)
                +
                (int) ($right['sale'] ?? 0),
            'return' =>
            (int) ($left['return'] ?? 0)
                +
                (int) ($right['return'] ?? 0),
            'payment' =>
            (int) ($left['payment'] ?? 0)
                +
                (int) ($right['payment'] ?? 0),
        ];
    }
    /*
     |--------------------------------------------------------------------------
     | Selected module helpers
     |--------------------------------------------------------------------------
     */
    private function selectedModules(
        array $filters
    ): array {
        $selected = $filters['dealerTypes']
            ?? [];
        if (!is_array($selected)) {
            $selected = [$selected];
        }
        $selected = array_values(
            array_filter(
                $selected,
                fn($module) =>
                isset(self::MODULES[$module])
            )
        );
        return !empty($selected)
            ? $selected
            : array_keys(self::MODULES);
    }
    /*
     |--------------------------------------------------------------------------
     | Array parameter helpers
     |--------------------------------------------------------------------------
     */
    private function integerList(
        mixed $values
    ): array {
        if (
            $values === null ||
            $values === ''
        ) {
            return [];
        }
        if (!is_array($values)) {
            $values = [$values];
        }
        return collect($values)
            ->filter(
                fn($value) =>
                $value !== null &&
                    $value !== '' &&
                    strtoupper(
                        (string) $value
                    ) !== 'ALL'
            )
            ->map(
                fn($value) =>
                (int) $value
            )
            ->filter(
                fn($value) =>
                $value > 0
            )
            ->unique()
            ->values()
            ->all();
    }
    /*
     |--------------------------------------------------------------------------
     | Money helpers
     |--------------------------------------------------------------------------
     */
    private function toCents(
        mixed $amount
    ): int {
        return (int) round(
            ((float) ($amount ?? 0)) * 100
        );
    }
    private function fromCents(
        int $amount
    ): float {
        return round(
            $amount / 100,
            2
        );
    }
    private function formatMoneyByModule(
        array $amounts,
        array $modules
    ): array {
        $result = [];
        foreach ($modules as $module) {
            $result[$module] =
                $this->fromCents(
                    (int) (
                        $amounts[$module]
                        ?? 0
                    )
                );
        }
        return $result;
    }
}
