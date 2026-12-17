<?php

namespace App\Services\Integration\Sales;

use App\Models\ChicksSales;
use App\Models\ChicksSalesDetail;
use App\Models\ChicksStock;
use App\Models\Commission;
use App\Models\DeliveryDetail;
use App\Models\DeliveryInfo;
use App\Models\FeedOrder;
use App\Models\FeedOrderDetails;
use App\Models\LbOrder;
use App\Models\LbOrderDetails;
use App\Models\Product;
use App\Models\SalesOrder;
use App\Models\SalesOrderDetails;
use App\Services\DeliveryAssignmentService;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SalesPersonWiseSalesService
{
    public function __construct(
        private readonly DeliveryAssignmentService $deliveryAssignmentService
    ) {
    }

    private const FEED_CATEGORY_ID = 5;
    private const FERTILIZER_CATEGORY_ID = 6;
    private const LIVE_BIRD_CATEGORY_ID = 2;
    private const CULL_BIRD_CATEGORY_ID = 3;

    private const STATUS_APPROVED = 'approved';
    private const STATUS_DELIVERED = 'delivered';

    /**
     * One URL ID is accepted.
     *
     * Resolution priority:
     * 1. sales_employees_flat.employeeId
     * 2. sales_employees_flat.id
     *
     * Module ID rules:
     * - Egg, Feed, Fertilizer, Live Bird, Cull Bird => employeeId
     * - Chicks                                      => primary id
     *
     * Status rules:
     * - Egg, Feed, Fertilizer, Chicks => approved
     * - Live Bird, Cull Bird           => delivered
     */
    public function getSalesPersonData(
        int $salesPersonId,
        array $filters
    ): array {
        $employee = $this->findEmployee($salesPersonId);

        $moduleRows = [
            'egg' => $this->getEggRows(
                employee: $employee,
                filters: $filters
            ),

            'feed' => $this->getFeedOrFertilizerRows(
                employee: $employee,
                filters: $filters,
                categoryId: self::FEED_CATEGORY_ID,
                module: 'feed'
            ),

            'fertilizer' => $this->getFeedOrFertilizerRows(
                employee: $employee,
                filters: $filters,
                categoryId: self::FERTILIZER_CATEGORY_ID,
                module: 'fertilizer'
            ),

            'chicks' => $this->getChicksRows(
                employee: $employee,
                filters: $filters
            ),

            'liveBird' => $this->getLiveBirdRows(
                employee: $employee,
                filters: $filters,
                categoryId: self::LIVE_BIRD_CATEGORY_ID,
                module: 'liveBird'
            ),

            'cullBird' => $this->getLiveBirdRows(
                employee: $employee,
                filters: $filters,
                categoryId: self::CULL_BIRD_CATEGORY_ID,
                module: 'cullBird'
            ),
        ];

        /*
        |--------------------------------------------------------------------------
        | Fill missing names, especially return rows
        |--------------------------------------------------------------------------
        */
        $allRows = collect();

        foreach ($moduleRows as $rows) {
            $allRows = $allRows->concat($rows);
        }

        $allRows = $this->hydrateNames(
            rows: $allRows,
            employee: $employee
        );

        $egg = $this->makeModuleData(
            rows: $allRows->where('module', 'egg')->values(),
            expectedStatus: 'all'
        );

        $feed = $this->makeModuleData(
            rows: $allRows->where('module', 'feed')->values(),
            expectedStatus: 'all'
        );

        $fertilizer = $this->makeModuleData(
            rows: $allRows->where('module', 'fertilizer')->values(),
            expectedStatus: 'all'
        );

        $chicks = $this->makeModuleData(
            rows: $allRows->where('module', 'chicks')->values(),
            expectedStatus: 'all'
        );

        $liveBird = $this->makeModuleData(
            rows: $allRows->where('module', 'liveBird')->values(),
            expectedStatus: 'all'
        );

        $cullBird = $this->makeModuleData(
            rows: $allRows->where('module', 'cullBird')->values(),
            expectedStatus: 'all'
        );

        $modules = [
            'egg' => $egg,
            'feed' => $feed,
            'fertilizer' => $fertilizer,
            'chicks' => $chicks,
            'liveBird' => $liveBird,
            'cullBird' => $cullBird,
        ];

        return [
            'employee' => [
                'input_id' => $salesPersonId,
                'matched_by' => (int) $employee->employeeId === $salesPersonId
                    ? 'employeeId'
                    : 'id',

                // Chicks uses this value.
                'id' => (int) $employee->id,

                // Other five modules use this value.
                'employee_id' => (int) $employee->employeeId,
                'employee_name' => $employee->employeeName,
            ],

            'filters' => [
                'from_date' => $filters['from_date'],
                'to_date' => $filters['to_date'],
                'status_rules' => [
                    'egg' => 'all',
                    'feed' => 'all',
                    'fertilizer' => 'all',
                    'chicks' => 'all',
                    'liveBird' => 'all',
                    'cullBird' => 'all',
                ],
            ],

            'overall' => $this->makeOverallSummary($modules),

            'egg' => $egg,
            'feed' => $feed,
            'fertilizer' => $fertilizer,
            'chicks' => $chicks,
            'liveBird' => $liveBird,
            'cullBird' => $cullBird,

            'integrity' => $this->makeOverallIntegrity($modules),
        ];
    }

    /**
     * Resolve one input ID to both primary id and employeeId.
     */
    private function findEmployee(int $salesPersonId): object
    {
        if ($salesPersonId <= 0) {
            throw ValidationException::withMessages([
                'salesPersonId' => 'A valid sales person ID is required.',
            ]);
        }

        $employee = DB::table('sales_employees_flat')
            ->select([
                'id',
                'employeeId',
                'employeeName',
            ])
            ->where(function (Builder $query) use ($salesPersonId) {
                $query
                    ->where('employeeId', $salesPersonId)
                    ->orWhere('id', $salesPersonId);
            })
            ->orderByRaw(
                'CASE WHEN "employeeId" = ? THEN 0 ELSE 1 END',
                [$salesPersonId]
            )
            ->first();

        if (!$employee) {
            throw ValidationException::withMessages([
                'salesPersonId' => 'Sales person was not found.',
            ]);
        }

        if ($employee->employeeId === null) {
            throw ValidationException::withMessages([
                'salesPersonId' => 'The selected sales person has no employeeId mapping.',
            ]);
        }

        return $employee;
    }

    /*
    |--------------------------------------------------------------------------
    | Egg: salesPerson = employeeId, status = all
    |--------------------------------------------------------------------------
    */
    private function getEggRows(
        object $employee,
        array $filters
    ): Collection {
        $salesPersonExpression = 'COALESCE(v."salesPerson", original_order."salesPerson")';
        $companyExpression = 'COALESCE(v."companyId", original_order."companyId")';
        $sectorExpression = 'COALESCE(v."salesPointId", original_order."salesPointId")';
        $categoryExpression = 'COALESCE(v."saleCategoryId", original_order."saleCategoryId")';

        $query = DB::table('view_egg_order_summary as v')
            ->leftJoin('sales_orders as original_order', function ($join) {
                $join
                    ->on('original_order.id', '=', 'v.bookingId')
                    ->where('v.type', '=', 'return');
            })
            ->selectRaw("'egg' AS module")
            ->selectRaw('v.sales_order_id AS order_id')
            ->selectRaw('v.order_saleId AS reference_no')
            ->selectRaw('v.detail_id')
            ->selectRaw('v.type')
            ->selectRaw('v."invoiceDate" AS invoice_date')
            ->selectRaw('v.order_status AS status')
            ->selectRaw($salesPersonExpression . ' AS source_sales_person_id')
            ->selectRaw($companyExpression . ' AS company_id')
            ->selectRaw('v.companyname AS company_name')
            ->selectRaw($sectorExpression . ' AS sector_id')
            ->selectRaw('v.salespointname AS sector_name')
            ->selectRaw($categoryExpression . ' AS sale_category_id')
            ->selectRaw('v.salecategoryname AS sale_category_name')
            ->selectRaw('v."dealerId" AS dealer_id')
            ->selectRaw('v.dealername AS dealer_name')
            ->selectRaw('v."productId" AS product_id')
            ->selectRaw('v.productname AS product_name')
            ->selectRaw('v."unitId" AS unit_id')
            ->selectRaw('v.unitname AS unit_name')
            ->selectRaw('NULL::double precision AS package_size')
            ->selectRaw('COALESCE(v.qty, 0)::double precision AS qty')
            ->selectRaw('NULL::double precision AS delivered_qty')
            ->selectRaw('NULL::double precision AS pcs_qty')
            ->selectRaw('NULL::double precision AS scale_weight')
            ->selectRaw('COALESCE(v."salePrice", 0)::double precision AS unit_price')
            ->selectRaw(
                '(COALESCE(v.qty, 0) * COALESCE(v."salePrice", 0))::double precision AS line_amount'
            )
            ->selectRaw(
                "CASE
                    WHEN v.type = 'return'
                        THEN -ABS(COALESCE(v.\"totalAmount\", 0))
                    ELSE COALESCE(v.\"totalAmount\", 0)
                END::double precision AS invoice_total"
            )
            ->whereNull('v.order_deleted_at')
            ->whereRaw(
                $salesPersonExpression . ' = ?',
                [(int) $employee->employeeId]
            );

        $this->applyDepotFilter(
            query: $query,
            filters: $filters,
            sectorExpression: $sectorExpression
        );

        $this->applyDateAndStatusFilter(
            query: $query,
            filters: $filters,
            dateColumn: 'v."invoiceDate"',
            statusColumn: 'v.order_status',
            requiredStatus: self::STATUS_APPROVED
        );

        return $this->normalizeRows($query->get());
    }

    /*
    |--------------------------------------------------------------------------
    | Feed/Fertilizer: salesPerson = employeeId, status = all
    |--------------------------------------------------------------------------
    |
    | Feed/Fertilizer qty is commonly stored in KG while salePrice is per bag.
    | line_amount therefore uses qty / package_size * salePrice when a numeric
    | sizeOrWeight is available. Example: 350 KG / 50 KG * 2950 = 20,650.
    |
    */
    private function getFeedOrFertilizerRows(
        object $employee,
        array $filters,
        int $categoryId,
        string $module
    ): Collection {
        $salesPersonExpression = 'COALESCE(v."salesPerson", original_order."salesPerson")';
        $companyExpression = 'COALESCE(v."companyId", original_order."companyId")';
        $sectorExpression = 'COALESCE(v."salesPointId", original_order."salesPointId")';
        $categoryExpression = 'COALESCE(v."saleCategoryId", original_order."saleCategoryId")';

        $packageSizeExpression = "NULLIF(
            regexp_replace(
                COALESCE(v.\"sizeOrWeight\"::text, product_master.\"sizeOrWeight\"::text, ''),
                '[^0-9.]',
                '',
                'g'
            ),
            ''
        )::double precision";

        $query = DB::table('view_feed_order_summary as v')
            ->leftJoin('feed_orders as original_order', function ($join) {
                $join
                    ->on('original_order.id', '=', 'v.bookingId')
                    ->where('v.type', '=', 'return');
            })
            ->leftJoin('products as product_master', 'product_master.id', '=', 'v.productId')
            ->selectRaw('? AS module', [$module])
            ->selectRaw('v.order_id')
            ->selectRaw('v.order_feedid AS reference_no')
            ->selectRaw('v.detail_id')
            ->selectRaw('v.type')
            ->selectRaw('v."invoiceDate" AS invoice_date')
            ->selectRaw('v.order_status AS status')
            ->selectRaw($salesPersonExpression . ' AS source_sales_person_id')
            ->selectRaw($companyExpression . ' AS company_id')
            ->selectRaw('v.companyname AS company_name')
            ->selectRaw($sectorExpression . ' AS sector_id')
            ->selectRaw('v.salespointname AS sector_name')
            ->selectRaw($categoryExpression . ' AS sale_category_id')
            ->selectRaw('v.salecategoryname AS sale_category_name')
            ->selectRaw('v."dealerId" AS dealer_id')
            ->selectRaw('v.dealername AS dealer_name')
            ->selectRaw('v."productId" AS product_id')
            ->selectRaw('v.productname AS product_name')
            ->selectRaw('v."unitId" AS unit_id')
            ->selectRaw('v.unitname AS unit_name')
            ->selectRaw($packageSizeExpression . ' AS package_size')
            ->selectRaw('COALESCE(v.qty, 0)::double precision AS qty')
            ->selectRaw('NULL::double precision AS delivered_qty')
            ->selectRaw('NULL::double precision AS pcs_qty')
            ->selectRaw('NULL::double precision AS scale_weight')
            ->selectRaw('COALESCE(v."salePrice", 0)::double precision AS unit_price')
            ->selectRaw(
                "CASE
                    WHEN COALESCE(($packageSizeExpression), 0) > 0
                        THEN (
                            COALESCE(v.qty, 0)
                            / ($packageSizeExpression)
                            * COALESCE(v.\"salePrice\", 0)
                        )::double precision
                    ELSE (
                        COALESCE(v.qty, 0)
                        * COALESCE(v.\"salePrice\", 0)
                    )::double precision
                END AS line_amount"
            )
            ->selectRaw(
                "CASE
                    WHEN v.type = 'return'
                        THEN -ABS(COALESCE(v.\"totalAmount\", 0))
                    ELSE COALESCE(v.\"totalAmount\", 0)
                END::double precision AS invoice_total"
            )
            ->whereNull('v.order_deleted_at')
            ->whereRaw(
                $salesPersonExpression . ' = ?',
                [(int) $employee->employeeId]
            )
            ->whereRaw(
                $categoryExpression . ' = ?',
                [$categoryId]
            );

        $this->applyDepotFilter(
            query: $query,
            filters: $filters,
            sectorExpression: $sectorExpression
        );

        $this->applyDateAndStatusFilter(
            query: $query,
            filters: $filters,
            dateColumn: 'v."invoiceDate"',
            statusColumn: 'v.order_status',
            requiredStatus: self::STATUS_APPROVED
        );

        return $this->normalizeRows($query->get());
    }

    /*
    |--------------------------------------------------------------------------
    | Chicks: salesPerson = primary id, status = all
    |--------------------------------------------------------------------------
    */
    private function getChicksRows(
        object $employee,
        array $filters
    ): Collection {
        $query = DB::table('view_chicks_sales_summary as v')
            ->selectRaw("'chicks' AS module")
            ->selectRaw('v.id AS order_id')
            ->selectRaw('v.chicksid AS reference_no')
            ->selectRaw('v.detail_id')
            ->selectRaw("'order' AS type")
            ->selectRaw('v."invoiceDate" AS invoice_date')
            ->selectRaw('v.status')
            ->selectRaw('v."salesPerson" AS source_sales_person_id')
            ->selectRaw('v."companyId" AS company_id')
            ->selectRaw('v.companyname AS company_name')
            ->selectRaw('v."salesPointId" AS sector_id')
            ->selectRaw('v.salespointname AS sector_name')
            ->selectRaw('v."saleCategoryId" AS sale_category_id')
            ->selectRaw('v.salecategoryname AS sale_category_name')
            ->selectRaw('v."dealerId" AS dealer_id')
            ->selectRaw('v.dealername AS dealer_name')
            ->selectRaw('v."pId" AS product_id')
            ->selectRaw('v.productname AS product_name')
            ->selectRaw('NULL::bigint AS unit_id')
            ->selectRaw("'pcs'::varchar AS unit_name")
            ->selectRaw('NULL::double precision AS package_size')
            ->selectRaw('COALESCE(v."saleQty", 0)::double precision AS qty')
            ->selectRaw('COALESCE(v."dQty", 0)::double precision AS delivered_qty')
            ->selectRaw('NULL::double precision AS pcs_qty')
            ->selectRaw('NULL::double precision AS scale_weight')
            ->selectRaw('COALESCE(v."salePrice", 0)::double precision AS unit_price')
            ->selectRaw(
                '(COALESCE(v."saleQty", 0) * COALESCE(v."salePrice", 0))::double precision AS line_amount'
            )
            ->selectRaw('COALESCE(v."totalAmount", 0)::double precision AS invoice_total')
            ->where('v.salesPerson', (int) $employee->id);

        $this->applyDepotFilter(
            query: $query,
            filters: $filters,
            sectorExpression: 'v."salesPointId"'
        );

        $this->applyDateAndStatusFilter(
            query: $query,
            filters: $filters,
            dateColumn: 'v."invoiceDate"',
            statusColumn: 'v.status',
            requiredStatus: self::STATUS_APPROVED
        );

        return $this->normalizeRows($query->get());
    }

    /*
    |--------------------------------------------------------------------------
    | Live Bird/Cull Bird: salesPerson = employeeId, status = all
    |--------------------------------------------------------------------------
    */
    private function getLiveBirdRows(
        object $employee,
        array $filters,
        int $categoryId,
        string $module
    ): Collection {
        $salesPersonExpression = 'COALESCE(v."salesPerson", original_order."salesPerson")';
        $companyExpression = 'COALESCE(v."companyId", original_order."companyId")';
        $sectorExpression = 'COALESCE(v."salesPointId", original_order."salesPointId")';
        $categoryExpression = 'COALESCE(v."saleCategoryId", original_order."saleCategoryId")';

        $query = DB::table('view_lb_order_summary as v')
            ->leftJoin('lb_orders as original_order', function ($join) {
                $join
                    ->on('original_order.id', '=', 'v.bookingId')
                    ->where('v.type', '=', 'return');
            })
            ->selectRaw('? AS module', [$module])
            ->selectRaw('v.order_id')
            ->selectRaw('v.order_lbid AS reference_no')
            ->selectRaw('v.detail_id')
            ->selectRaw('v.type')
            ->selectRaw('v."invoiceDate" AS invoice_date')
            ->selectRaw('v.order_status AS status')
            ->selectRaw($salesPersonExpression . ' AS source_sales_person_id')
            ->selectRaw($companyExpression . ' AS company_id')
            ->selectRaw('v.companyname AS company_name')
            ->selectRaw($sectorExpression . ' AS sector_id')
            ->selectRaw('v.salespointname AS sector_name')
            ->selectRaw($categoryExpression . ' AS sale_category_id')
            ->selectRaw('v.salecategoryname AS sale_category_name')
            ->selectRaw('v."dealerId" AS dealer_id')
            ->selectRaw('v.dealername AS dealer_name')
            ->selectRaw('v."productId" AS product_id')
            ->selectRaw('v.productname AS product_name')
            ->selectRaw('v."unitId" AS unit_id')
            ->selectRaw('v.unitname AS unit_name')
            ->selectRaw('NULL::double precision AS package_size')
            ->selectRaw('COALESCE(v.qty, 0)::double precision AS qty')
            ->selectRaw('NULL::double precision AS delivered_qty')
            ->selectRaw(
                "CASE
                    WHEN v.type = 'return' THEN
                        CASE
                            WHEN COALESCE(v.\"rPcsQty\", v.pcsqty) ~ '^-?[0-9]+([.][0-9]+)?$'
                                THEN -ABS(COALESCE(v.\"rPcsQty\", v.pcsqty)::double precision)
                            ELSE 0
                        END
                    ELSE
                        CASE
                            WHEN v.pcsqty ~ '^-?[0-9]+([.][0-9]+)?$'
                                THEN v.pcsqty::double precision
                            ELSE 0
                        END
                END AS pcs_qty"
            )
            ->selectRaw('COALESCE(v."scaleWeight", 0)::double precision AS scale_weight')
            ->selectRaw('COALESCE(v."salePrice", 0)::double precision AS unit_price')
            ->selectRaw(
                '(COALESCE(v.qty, 0) * COALESCE(v."salePrice", 0))::double precision AS line_amount'
            )
            ->selectRaw(
                "CASE
                    WHEN v.type = 'return'
                        THEN -ABS(COALESCE(v.\"totalAmount\", 0))
                    ELSE COALESCE(v.\"totalAmount\", 0)
                END::double precision AS invoice_total"
            )
            ->whereNull('v.order_deleted_at')
            ->whereRaw(
                $salesPersonExpression . ' = ?',
                [(int) $employee->employeeId]
            )
            ->whereRaw(
                $categoryExpression . ' = ?',
                [$categoryId]
            );

        $this->applyDepotFilter(
            query: $query,
            filters: $filters,
            sectorExpression: $sectorExpression
        );

        $this->applyDateAndStatusFilter(
            query: $query,
            filters: $filters,
            dateColumn: 'v."invoiceDate"',
            statusColumn: 'v.order_status',
            requiredStatus: self::STATUS_DELIVERED
        );

        return $this->normalizeRows($query->get());
    }

    /**
     * Narrow a module query to specific depots.
     *
     * `salesPointIds` is already resolved to this database's `sectors.id`
     * values (see PublicFeedPosService::resolveSectorIds — HRM speaks sector
     * codes, sales speaks ids). An absent or empty list means "every depot",
     * which is what a sales person's own report uses.
     *
     * The filter is on the ORDER's depot, not on the sales person's current
     * posting, so a depot in-charge keeps seeing the sales an ex-sales-person
     * made in his depot and never sees that person's other-depot sales.
     */
    private function applyDepotFilter(
        Builder $query,
        array $filters,
        string $sectorExpression
    ): void {
        $sectorIds = $filters['salesPointIds'] ?? [];

        if (! is_array($sectorIds) || $sectorIds === []) {
            return;
        }

        $sectorIds = array_values(array_filter(
            array_map('intval', $sectorIds),
            fn (int $id) => $id > 0
        ));

        if ($sectorIds === []) {
            return;
        }

        $query->whereIn(DB::raw($sectorExpression), $sectorIds);
    }

    /**
     * Employee filter is already applied inside each module query.
     * This method applies only date and the module-specific fixed status.
     */
    private function applyDateAndStatusFilter(
        Builder $query,
        array $filters,
        string $dateColumn,
        string $statusColumn,
        string $requiredStatus
    ): void {
        $query
            ->whereDate(
                DB::raw($dateColumn),
                '>=',
                $filters['from_date']
            )
            ->whereDate(
                DB::raw($dateColumn),
                '<=',
                $filters['to_date']
            );

    }

    /**
     * Convert database rows into one common response structure.
     */
    private function normalizeRows(Collection $rows): Collection
    {
        return $rows
            ->map(function ($row) {
                return [
                    'module' => $row->module,

                    'order_id' => $row->order_id !== null
                        ? (int) $row->order_id
                        : null,

                    'reference_no' => $row->reference_no,

                    'detail_id' => $row->detail_id !== null
                        ? (int) $row->detail_id
                        : null,

                    'type' => $row->type ?: 'order',
                    'invoice_date' => $row->invoice_date,
                    'status' => strtolower(trim((string) $row->status)),

                    'source_sales_person_id' => $row->source_sales_person_id !== null
                        ? (int) $row->source_sales_person_id
                        : null,

                    'company_id' => $row->company_id !== null
                        ? (int) $row->company_id
                        : null,

                    'company_name' => $row->company_name,

                    'sector_id' => $row->sector_id !== null
                        ? (int) $row->sector_id
                        : null,

                    'sector_name' => $row->sector_name,

                    'sale_category_id' => $row->sale_category_id !== null
                        ? (int) $row->sale_category_id
                        : null,

                    'sale_category_name' => $row->sale_category_name,

                    'dealer_id' => $row->dealer_id !== null
                        ? (int) $row->dealer_id
                        : null,

                    'dealer_name' => $row->dealer_name,

                    'product_id' => $row->product_id !== null
                        ? (int) $row->product_id
                        : null,

                    'product_name' => $row->product_name,

                    'unit_id' => $row->unit_id !== null
                        ? (int) $row->unit_id
                        : null,

                    'unit_name' => $row->unit_name,

                    'package_size' => $this->roundQuantity(
                        $row->package_size ?? 0
                    ),

                    'qty' => $this->roundQuantity($row->qty ?? 0),

                    'delivered_qty' => $this->roundQuantity(
                        $row->delivered_qty ?? 0
                    ),

                    'pcs_qty' => $this->roundQuantity($row->pcs_qty ?? 0),

                    'scale_weight' => $this->roundQuantity(
                        $row->scale_weight ?? 0
                    ),

                    'unit_price' => $this->roundQuantity(
                        $row->unit_price ?? 0
                    ),

                    // Detail-level calculated amount.
                    'line_amount' => $this->roundMoney(
                        $row->line_amount ?? 0
                    ),

                    // Order header amount. It repeats on each detail row by design.
                    'invoice_total' => $this->roundMoney(
                        $row->invoice_total ?? 0
                    ),
                ];
            })
            ->values();
    }

    /**
     * Fill names missing from return rows.
     */
    private function hydrateNames(
        Collection $rows,
        object $employee
    ): Collection {
        $sectorIds = $rows
            ->pluck('sector_id')
            ->filter(fn ($id) => $id !== null)
            ->unique()
            ->values();

        $companyIds = $rows
            ->pluck('company_id')
            ->filter(fn ($id) => $id !== null)
            ->unique()
            ->values();

        $dealerIds = $rows
            ->pluck('dealer_id')
            ->filter(fn ($id) => $id !== null)
            ->unique()
            ->values();

        $productIds = $rows
            ->pluck('product_id')
            ->filter(fn ($id) => $id !== null)
            ->unique()
            ->values();

        $categoryIds = $rows
            ->pluck('sale_category_id')
            ->filter(fn ($id) => $id !== null)
            ->unique()
            ->values();

        $unitIds = $rows
            ->pluck('unit_id')
            ->filter(fn ($id) => $id !== null)
            ->unique()
            ->values();

        $sectors = $this->pluckNames(
            table: 'sectors',
            ids: $sectorIds,
            nameColumn: 'name'
        );

        $companies = $this->pluckNames(
            table: 'companies',
            ids: $companyIds,
            nameColumn: 'nameEn'
        );

        $dealers = $this->pluckNames(
            table: 'dealers',
            ids: $dealerIds,
            nameColumn: 'tradeName'
        );

        $products = $this->pluckNames(
            table: 'products',
            ids: $productIds,
            nameColumn: 'productName'
        );

        $categories = $this->pluckNames(
            table: 'categories',
            ids: $categoryIds,
            nameColumn: 'name'
        );

        $units = $this->pluckNames(
            table: 'units',
            ids: $unitIds,
            nameColumn: 'name'
        );

        return $rows
            ->map(function ($row) use (
                $employee,
                $sectors,
                $companies,
                $dealers,
                $products,
                $categories,
                $units
            ) {
                $row['sales_person_id'] = (int) $employee->id;
                $row['employee_id'] = (int) $employee->employeeId;
                $row['employee_name'] = $employee->employeeName;

                $row['sector_name'] = $row['sector_name']
                    ?: $sectors->get($row['sector_id']);

                $row['company_name'] = $row['company_name']
                    ?: $companies->get($row['company_id']);

                $row['dealer_name'] = $row['dealer_name']
                    ?: $dealers->get($row['dealer_id']);

                $row['product_name'] = $row['product_name']
                    ?: $products->get($row['product_id']);

                $row['sale_category_name'] = $row['sale_category_name']
                    ?: $categories->get($row['sale_category_id']);

                $row['unit_name'] = $row['unit_name']
                    ?: $units->get($row['unit_id']);

                return $row;
            })
            ->values();
    }

    private function pluckNames(
        string $table,
        Collection $ids,
        string $nameColumn
    ): Collection {
        if ($ids->isEmpty()) {
            return collect();
        }

        return DB::table($table)
            ->whereIn('id', $ids->all())
            ->pluck($nameColumn, 'id');
    }

    /**
     * Build one module response.
     *
     * Data is placed first for the mobile app. JSON object ordering should not be
     * treated as a contract by the client, but Laravel preserves this insertion
     * order in the encoded response.
     */
    private function makeModuleData(
        Collection $rows,
        string $expectedStatus
    ): array {
        $duplicateReport = $this->inspectDuplicates($rows);

        // Remove accidental duplicate rows before every summary/group calculation.
        $rows = $this->removeDuplicates($rows)
            ->sortByDesc(function ($row) {
                return sprintf(
                    '%s-%010d-%010d',
                    $row['invoice_date'] ?? '',
                    $row['order_id'] ?? 0,
                    $row['detail_id'] ?? 0
                );
            })
            ->values();

        $summary = $this->makeSummary($rows);

        return [
            'data' => $rows->all(),

            'summary' => $summary,

            'products' => $this->groupDimension(
                rows: $rows,
                idField: 'product_id',
                nameField: 'product_name',
                includeUnit: true
            ),

            'dealers' => $this->groupDimension(
                rows: $rows,
                idField: 'dealer_id',
                nameField: 'dealer_name'
            ),

            'sectors' => $this->groupDimension(
                rows: $rows,
                idField: 'sector_id',
                nameField: 'sector_name'
            ),

            'integrity' => array_merge(
                $duplicateReport,
                [
                    'expected_status' => $expectedStatus,
                    'unexpected_status_rows' =>
                    $expectedStatus === 'all'
                        ? 0
                        : $rows
                            ->filter(
                                fn ($row) =>
                                    strtolower((string) $row['status'])
                                    !== strtolower($expectedStatus)
                            )
                            ->count(),

                    'multi_line_order_count' => $rows
                        ->where('type', 'order')
                        ->groupBy('order_id')
                        ->filter(fn (Collection $group) => $group->count() > 1)
                        ->count(),

                    'amount_reconciliation' => [
                        'net_line_amount' => $summary['net_sales'],
                        'invoice_net_total' => $summary['invoice_net_total'],
                        'difference' => $summary['amount_difference'],
                        'is_reconciled' => $summary['is_amount_reconciled'],
                    ],
                ]
            ),
        ];
    }

    /**
     * A real duplicate has the same module + type + order + detail ID.
     *
     * The same order_id with different detail_id values is not a duplicate; it
     * means one invoice contains multiple products.
     */
    private function inspectDuplicates(Collection $rows): array
    {
        $duplicateGroups = $rows
            ->groupBy(fn ($row) => $this->makeDuplicateKey($row))
            ->filter(fn (Collection $group) => $group->count() > 1);

        return [
            'source_row_count' => $rows->count(),
            'unique_row_count' => $rows
                ->unique(fn ($row) => $this->makeDuplicateKey($row))
                ->count(),
            'duplicate_row_count' => $duplicateGroups
                ->sum(fn (Collection $group) => $group->count() - 1),
            'has_duplicates' => $duplicateGroups->isNotEmpty(),
            'duplicate_keys' => $duplicateGroups
                ->map(function (Collection $group, string $key) {
                    $first = $group->first();

                    return [
                        'key' => $key,
                        'count' => $group->count(),
                        'module' => $first['module'] ?? null,
                        'type' => $first['type'] ?? null,
                        'order_id' => $first['order_id'] ?? null,
                        'detail_id' => $first['detail_id'] ?? null,
                    ];
                })
                ->values()
                ->all(),
        ];
    }

    private function removeDuplicates(Collection $rows): Collection
    {
        return $rows
            ->unique(fn ($row) => $this->makeDuplicateKey($row))
            ->values();
    }

    private function makeDuplicateKey(array $row): string
    {
        return implode('|', [
            $row['module'] ?? '',
            $row['type'] ?? '',
            $row['order_id'] ?? '',
            $row['detail_id'] ?? '',
        ]);
    }

    /**
     * Module summary.
     *
     * gross_sales / net_sales are detail-line amounts.
     * invoice_net_total is the unique order-header amount, counted once/order.
     */
    private function makeSummary(Collection $rows): array
    {
        $orderRows = $rows->where('type', 'order');
        $returnRows = $rows->where('type', 'return');

        $invoiceNetTotal = $rows
            ->unique(function ($row) {
                return implode('|', [
                    $row['module'],
                    $row['type'],
                    $row['order_id'],
                ]);
            })
            ->sum('invoice_total');

        $grossSales = $this->roundMoney(
            $orderRows->sum('line_amount')
        );

        $salesReturn = $this->roundMoney(
            abs((float) $returnRows->sum('line_amount'))
        );

        $netSales = $this->roundMoney(
            $rows->sum('line_amount')
        );

        $invoiceNetTotal = $this->roundMoney(
            $invoiceNetTotal
        );

        $amountDifference = $this->roundMoney(
            $invoiceNetTotal - $netSales
        );

        return [
            'total_orders' => $orderRows
                ->pluck('order_id')
                ->filter(fn ($id) => $id !== null)
                ->unique()
                ->count(),

            'total_returns' => $returnRows
                ->pluck('order_id')
                ->filter(fn ($id) => $id !== null)
                ->unique()
                ->count(),

            'total_details' => $rows->count(),

            'total_products' => $rows
                ->pluck('product_id')
                ->filter(fn ($id) => $id !== null)
                ->unique()
                ->count(),

            'total_dealers' => $rows
                ->pluck('dealer_id')
                ->filter(fn ($id) => $id !== null)
                ->unique()
                ->count(),

            'total_sectors' => $rows
                ->pluck('sector_id')
                ->filter(fn ($id) => $id !== null)
                ->unique()
                ->count(),

            'gross_qty' => $this->roundQuantity(
                $orderRows->sum('qty')
            ),

            'return_qty' => $this->roundQuantity(
                abs((float) $returnRows->sum('qty'))
            ),

            'net_qty' => $this->roundQuantity(
                $rows->sum('qty')
            ),

            'delivered_qty' => $this->roundQuantity(
                $rows->sum('delivered_qty')
            ),

            'pcs_qty' => $this->roundQuantity(
                $rows->sum('pcs_qty')
            ),

            'scale_weight' => $this->roundQuantity(
                $rows->sum('scale_weight')
            ),

            'gross_sales' => $grossSales,
            'sales_return' => $salesReturn,
            'net_sales' => $netSales,
            'invoice_net_total' => $invoiceNetTotal,

            'amount_difference' => $amountDifference,
            'is_amount_reconciled' => abs($amountDifference) < 0.01,
        ];
    }

    /**
     * Product, dealer or sector-wise grouping.
     */
    private function groupDimension(
        Collection $rows,
        string $idField,
        string $nameField,
        bool $includeUnit = false
    ): array {
        return $rows
            ->filter(fn ($row) => $row[$idField] !== null)
            ->groupBy(fn ($row) => (string) $row[$idField])
            ->map(function ($group) use (
                $idField,
                $nameField,
                $includeUnit
            ) {
                $first = $group->first();
                $orderRows = $group->where('type', 'order');
                $returnRows = $group->where('type', 'return');

                $grossAmount = $this->roundMoney(
                    $orderRows->sum('line_amount')
                );

                $returnAmount = $this->roundMoney(
                    abs((float) $returnRows->sum('line_amount'))
                );

                $netAmount = $this->roundMoney(
                    $group->sum('line_amount')
                );

                $data = [
                    'id' => $first[$idField],
                    'name' => $first[$nameField],

                    'total_orders' => $orderRows
                        ->pluck('order_id')
                        ->filter(fn ($id) => $id !== null)
                        ->unique()
                        ->count(),

                    'total_returns' => $returnRows
                        ->pluck('order_id')
                        ->filter(fn ($id) => $id !== null)
                        ->unique()
                        ->count(),

                    'gross_qty' => $this->roundQuantity(
                        $orderRows->sum('qty')
                    ),

                    'return_qty' => $this->roundQuantity(
                        abs((float) $returnRows->sum('qty'))
                    ),

                    'net_qty' => $this->roundQuantity(
                        $group->sum('qty')
                    ),

                    'delivered_qty' => $this->roundQuantity(
                        $group->sum('delivered_qty')
                    ),

                    'pcs_qty' => $this->roundQuantity(
                        $group->sum('pcs_qty')
                    ),

                    'scale_weight' => $this->roundQuantity(
                        $group->sum('scale_weight')
                    ),

                    'gross_amount' => $grossAmount,
                    'return_amount' => $returnAmount,
                    'net_amount' => $netAmount,
                ];

                if ($includeUnit) {
                    $data['unit_id'] = $first['unit_id'];
                    $data['unit_name'] = $first['unit_name'];
                    $data['package_size'] = $first['package_size'];
                }

                return $data;
            })
            ->sortByDesc('net_amount')
            ->values()
            ->all();
    }

    /**
     * Combined summary.
     *
     * Quantities from different modules are not directly added together because
     * KG, PCS, bags and chicks are different units. Only money and record counts
     * are combined. Quantity is separately grouped by unit.
     */
    private function makeOverallSummary(array $modules): array
    {
        $allRows = collect();
        $totalOrders = 0;
        $totalReturns = 0;
        $totalDetails = 0;
        $grossSales = 0.0;
        $salesReturn = 0.0;
        $netSales = 0.0;
        $invoiceNetTotal = 0.0;

        foreach ($modules as $module) {
            $summary = $module['summary'];

            $totalOrders += $summary['total_orders'];
            $totalReturns += $summary['total_returns'];
            $totalDetails += $summary['total_details'];
            $grossSales += $summary['gross_sales'];
            $salesReturn += $summary['sales_return'];
            $netSales += $summary['net_sales'];
            $invoiceNetTotal += $summary['invoice_net_total'];

            $allRows = $allRows->concat($module['data']);
        }

        return [
            'total_orders' => $totalOrders,
            'total_returns' => $totalReturns,
            'total_details' => $totalDetails,
            'gross_sales' => $this->roundMoney($grossSales),
            'sales_return' => $this->roundMoney($salesReturn),
            'net_sales' => $this->roundMoney($netSales),
            'invoice_net_total' => $this->roundMoney($invoiceNetTotal),

            'quantity_by_unit' => $this->makeQuantityByUnit($allRows),
        ];
    }

    private function makeQuantityByUnit(Collection $rows): array
    {
        return $rows
            ->groupBy(function ($row) {
                $unitName = strtolower(trim((string) ($row['unit_name'] ?? 'unknown')));

                return ($row['unit_id'] ?? 'null') . '|' . $unitName;
            })
            ->map(function (Collection $group) {
                $first = $group->first();
                $orderRows = $group->where('type', 'order');
                $returnRows = $group->where('type', 'return');

                return [
                    'unit_id' => $first['unit_id'],
                    'unit_name' => $first['unit_name'] ?: 'unknown',
                    'gross_qty' => $this->roundQuantity($orderRows->sum('qty')),
                    'return_qty' => $this->roundQuantity(
                        abs((float) $returnRows->sum('qty'))
                    ),
                    'net_qty' => $this->roundQuantity($group->sum('qty')),
                ];
            })
            ->values()
            ->all();
    }

    private function makeOverallIntegrity(array $modules): array
    {
        $duplicateRows = 0;
        $hasDuplicates = false;
        $unexpectedStatusRows = 0;
        $unreconciledModules = [];

        foreach ($modules as $moduleName => $module) {
            $duplicateRows += $module['integrity']['duplicate_row_count'];
            $unexpectedStatusRows += $module['integrity']['unexpected_status_rows'];
            $hasDuplicates = $hasDuplicates || $module['integrity']['has_duplicates'];

            if (!$module['summary']['is_amount_reconciled']) {
                $unreconciledModules[] = [
                    'module' => $moduleName,
                    'difference' => $module['summary']['amount_difference'],
                ];
            }
        }

        return [
            'has_duplicates' => $hasDuplicates,
            'duplicate_rows_removed' => $duplicateRows,
            'unexpected_status_rows' => $unexpectedStatusRows,
            'unreconciled_modules' => $unreconciledModules,
        ];
    }

    private function roundQuantity(mixed $value): float
    {
        return round((float) ($value ?? 0), 4);
    }

    private function roundMoney(mixed $value): float
    {
        return round((float) ($value ?? 0), 2);
    }

    //////////////////////////////////////////////////////////////////////////////////////////////////////
    public function storeSalesPersonOrder(
        int $salesPersonId,
        string $module,
        array $payload
    ): array {
        $employee = $this->findEmployee($salesPersonId);

        $user = $this->findUserByEmployeeId(
            (int) $employee->employeeId
        );

        return DB::transaction(function () use (
            $employee,
            $user,
            $module,
            $payload
        ) {
            return match ($module) {
                'egg' => $this->storeEggOrder(
                    employee: $employee,
                    userId: (int) $user->id,
                    payload: $payload
                ),

                'feed' => $this->storeFeedOrder(
                    employee: $employee,
                    userId: (int) $user->id,
                    payload: $payload,
                    categoryId: self::FEED_CATEGORY_ID,
                    module: 'feed'
                ),

                'fertilizer' => $this->storeFeedOrder(
                    employee: $employee,
                    userId: (int) $user->id,
                    payload: $payload,
                    categoryId: self::FERTILIZER_CATEGORY_ID,
                    module: 'fertilizer'
                ),

                'chicks' => $this->storeChicksOrder(
                    employee: $employee,
                    userId: (int) $user->id,
                    payload: $payload
                ),

                'liveBird' => $this->storeLiveBirdOrder(
                    employee: $employee,
                    userId: (int) $user->id,
                    payload: $payload,
                    categoryId: self::LIVE_BIRD_CATEGORY_ID,
                    module: 'liveBird'
                ),

                'cullBird' => $this->storeLiveBirdOrder(
                    employee: $employee,
                    userId: (int) $user->id,
                    payload: $payload,
                    categoryId: self::CULL_BIRD_CATEGORY_ID,
                    module: 'cullBird'
                ),

                default => throw ValidationException::withMessages([
                    'module' => 'Invalid sales module.',
                ]),
            };
        });
    }
    private function findUserByEmployeeId(
        int $employeeId
    ): object {
        $user = DB::table('users')
            ->select([
                'id',
                'employeeId',
                'name',
            ])
            ->where('employeeId', $employeeId)
            ->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'salesPersonId' =>
                    'এই sales person-এর user account পাওয়া যায়নি।',
            ]);
        }

        return $user;
    }
    private function storeEggOrder(
        object $employee,
        int $userId,
        array $payload
    ): array {
        $order = new SalesOrder();

        $order->saleId =
            $payload['saleId'] ?? null;

        $order->bookingId =
            $payload['bookingId'] ?? null;

        $order->saleCategoryId =
            $payload['saleCategoryId'];

        $order->dealerId =
            $payload['dealerId'];

        $order->salesPointId =
            $payload['salesPointId'];

        $order->salesDraftId =
            $payload['salesDraftId'] ?? null;

        // Existing software logic
        $order->companyId = 7;

        $order->saleType =
            $payload['saleType'] ?? null;

        // Egg uses employeeId
        $order->salesPerson =
            (int) $employee->employeeId;

        $order->transportType =
            $payload['transportType'] ?? null;

        $order->outTransportInfo =
            json_encode($payload['outTransportInfo'] ?? []);

        $order->dueAmount =
            $payload['totalAmount'];

        $order->totalAmount =
            $payload['totalAmount'];

        $order->discount =
            $payload['discount'] ?? 0;

        $order->discountType =
            $payload['discountType'] ?? null;

        $order->fDiscount =
            $payload['fDiscount'] ?? 0;

        $order->vat =
            $payload['vat'] ?? 0;

        $order->invoiceDate =
            $payload['invoiceDate'];

        $order->note =
            $payload['note'] ?? null;

        $order->pOverRideBy =
            $payload['pOverRideBy'] ?? null;

        $order->transportCost =
            $payload['transportCost'] ?? 0;

        $order->othersCost =
            json_encode($payload['othersCost'] ?? []);

        $order->dueDate =
            $payload['dueDate'] ?? null;

        $order->depotCost =
            $payload['depotCost'] ?? 0;

        $order->chartOfHeadId =
            $payload['chartOfHeadId'] ?? null;

        $order->paymentStatus = 'DUE';

        $order->billingAddress =
            $payload['billingAddress'] ?? null;

        $order->deliveryAddress =
            $payload['deliveryAddress'] ?? null;

        // Employee mapped users.id
        $order->crBy = $userId;

        $order->status = 'pending';

        $order->save();

        foreach ($payload['details'] as $detail) {
            $dbDetail = new SalesOrderDetails();

            $dbDetail->saleId = $order->id;
            $dbDetail->productId = $detail['productId'];
            $dbDetail->tradePrice = $detail['tradePrice'];
            $dbDetail->salePrice = $detail['salePrice'];
            $dbDetail->qty = $detail['qty'];
            $dbDetail->unitId = $detail['unitId'];
            $dbDetail->unitBatchNo =
                $detail['unitBatchNo'] ?? null;

            $dbDetail->save();
        }

        return [
            'module' => 'egg',
            'id' => (int) $order->id,
            'reference_no' => $order->saleId,
            'status' => $order->status,
            'salesPerson' => (int) $order->salesPerson,
            'createdBy' => (int) $order->crBy,
            'totalAmount' => (float) $order->totalAmount,
        ];
    }
    private function storeFeedOrder(
        object $employee,
        int $userId,
        array $payload,
        int $categoryId,
        string $module
    ): array {
        foreach ($payload['details'] as $index => $detail) {
            if (
                (float) ($detail['qty'] ?? 0) <= 0
                || (float) ($detail['salePrice'] ?? 0) <= 0
                || (float) ($detail['tradePrice'] ?? 0) <= 0
            ) {
                throw ValidationException::withMessages([
                    "details.{$index}" =>
                        'Qty, Sale Price and Trade Price must be greater than zero.',
                ]);
            }
        }

        $approvedCommission = Commission::query()
            ->where('dealerId', $payload['dealerId'])
            ->where('status', 'approved')
            ->first();

        $order = new FeedOrder();

        $order->feedId =
            $payload['feedId'] ?? null;

        $order->bookingId =
            $payload['bookingId'] ?? null;

        // Module wise fixed
        $order->saleCategoryId = $categoryId;

        $order->subCategoryId =
            $payload['subCategoryId'] ?? null;

        $order->childCategoryId =
            $payload['childCategoryId'] ?? null;

        $order->dealerId =
            $payload['dealerId'];

        $order->salesPointId =
            $payload['salesPointId'];

        $order->feedDraftId =
            $payload['feedDraftId'] ?? null;

        $order->companyId =
            $payload['companyId'];

        $order->saleType =
            $payload['saleType'] ?? null;

        // Feed/Fertilizer uses employeeId
        $order->salesPerson =
            (int) $employee->employeeId;

        $order->commissionId =
            $approvedCommission?->id;

        $order->transportType =
            $payload['transportType'] ?? null;

        $order->loadBy =
            $payload['loadBy'] ?? null;

        $order->isLabourBill =
            $payload['isLabourBill'] ?? null;

        $order->weightScaleId =
            $payload['weightScaleId'] ?? null;

        $order->transportBy =
            $payload['transportBy'] ?? null;

        $order->outTransportInfo =
            json_encode($payload['outTransportInfo'] ?? []);

        $order->subTotal =
            $payload['subTotal'] ?? null;

        $order->dueAmount =
            $payload['totalAmount'];

        $order->totalAmount =
            $payload['totalAmount'];

        $order->discount =
            $payload['discount'] ?? 0;

        $order->discountType =
            $payload['discountType'] ?? null;

        $order->fDiscount =
            $payload['fDiscount'] ?? 0;

        $order->vat =
            $payload['vat'] ?? 0;

        $order->invoiceDate =
            $payload['invoiceDate'];

        $order->note =
            $payload['note'] ?? null;

        $order->pOverRideBy =
            $payload['pOverRideBy'] ?? null;

        $order->transportCost =
            $payload['transportCost'] ?? 0;

        $order->othersCost =
            json_encode($payload['othersCost'] ?? []);

        $order->dueDate =
            $payload['dueDate'] ?? null;

        $order->depotCost =
            $payload['depotCost'] ?? 0;

        $order->chartOfHeadId =
            $payload['chartOfHeadId'] ?? null;

        $order->paymentStatus = 'DUE';

        $order->billingAddress =
            $payload['billingAddress'] ?? null;

        $order->deliveryAddress =
            $payload['deliveryAddress'] ?? null;

        $order->crBy = $userId;
        $order->status = 'pending';

        $order->save();

        foreach ($payload['details'] as $detail) {
            $dbDetail = new FeedOrderDetails();

            $dbDetail->feedId = $order->id;
            $dbDetail->productId = $detail['productId'];
            $dbDetail->tradePrice = $detail['tradePrice'];
            $dbDetail->salePrice = $detail['salePrice'];
            $dbDetail->qty = $detail['qty'];
            $dbDetail->unitId = $detail['unitId'];

            $dbDetail->unitBatchNo =
                $detail['unitBatchNo'] ?? null;

            $dbDetail->weightScaleId =
                $detail['weightScaleId'] ?? null;

            $dbDetail->scaleWeight =
                $detail['scaleWeight'] ?? null;

            $dbDetail->pcsQty =
                $detail['pcsQty'] ?? null;

            $dbDetail->save();
        }

        return [
            'module' => $module,
            'id' => (int) $order->id,
            'reference_no' => $order->feedId,
            'status' => $order->status,
            'salesPerson' => (int) $order->salesPerson,
            'createdBy' => (int) $order->crBy,
            'totalAmount' => (float) $order->totalAmount,
        ];
    }
    private function storeLiveBirdOrder(
        object $employee,
        int $userId,
        array $payload,
        int $categoryId,
        string $module
    ): array {
        foreach ($payload['details'] as $index => $detail) {
            if (
                (float) ($detail['qty'] ?? 0) <= 0
                || (float) ($detail['salePrice'] ?? 0) <= 0
                || (float) ($detail['tradePrice'] ?? 0) <= 0
            ) {
                throw ValidationException::withMessages([
                    "details.{$index}" =>
                        'Qty, Sale Price and Trade Price must be greater than zero.',
                ]);
            }
        }

        $approvedCommission = Commission::query()
            ->where('dealerId', $payload['dealerId'])
            ->where('status', 'approved')
            ->first();

        $order = new LbOrder();

        $order->feedId =
            $payload['feedId'] ?? null;

        $order->bookingId =
            $payload['bookingId'] ?? null;

        // Live = 2, Cull = 3
        $order->saleCategoryId = $categoryId;

        $order->subCategoryId =
            $payload['subCategoryId'] ?? null;

        $order->childCategoryId =
            $payload['childCategoryId'] ?? null;

        $order->dealerId =
            $payload['dealerId'];

        $order->salesPointId =
            $payload['salesPointId'];

        $order->feedDraftId =
            $payload['feedDraftId'] ?? null;

        $order->companyId =
            $payload['companyId'];

        $order->saleType =
            $payload['saleType'] ?? null;

        $order->salesPerson =
            (int) $employee->employeeId;

        $order->commissionId =
            $approvedCommission?->id;

        $order->transportType =
            $payload['transportType'] ?? null;

        $order->loadBy =
            $payload['loadBy'] ?? null;

        $order->isLabourBill =
            $payload['isLabourBill'] ?? null;

        $order->weightScaleId =
            $payload['weightScaleId'] ?? null;

        $order->transportBy =
            $payload['transportBy'] ?? null;

        $order->outTransportInfo =
            json_encode($payload['outTransportInfo'] ?? []);

        $order->subTotal =
            $payload['subTotal'] ?? null;

        $order->dueAmount =
            $payload['totalAmount'];

        $order->totalAmount =
            $payload['totalAmount'];

        $order->discount =
            $payload['discount'] ?? 0;

        $order->discountType =
            $payload['discountType'] ?? null;

        $order->fDiscount =
            $payload['fDiscount'] ?? 0;

        $order->vat =
            $payload['vat'] ?? 0;

        $order->invoiceDate =
            $payload['invoiceDate'];

        $order->note =
            $payload['note'] ?? null;

        $order->pOverRideBy =
            $payload['pOverRideBy'] ?? null;

        $order->transportCost =
            $payload['transportCost'] ?? 0;

        $order->othersCost =
            json_encode($payload['othersCost'] ?? []);

        $order->dueDate =
            $payload['dueDate'] ?? null;

        $order->depotCost =
            $payload['depotCost'] ?? 0;

        $order->chartOfHeadId =
            $payload['chartOfHeadId'] ?? null;

        $order->paymentStatus = 'DUE';

        $order->billingAddress =
            $payload['billingAddress'] ?? null;

        $order->deliveryAddress =
            $payload['deliveryAddress'] ?? null;

        $order->crBy = $userId;
        $order->status = 'pending';

        $order->save();

        foreach ($payload['details'] as $detail) {
            $dbDetail = new LbOrderDetails();

            $dbDetail->feedId = $order->id;
            $dbDetail->productId = $detail['productId'];
            $dbDetail->tradePrice = $detail['tradePrice'];
            $dbDetail->salePrice = $detail['salePrice'];
            $dbDetail->qty = $detail['qty'];
            $dbDetail->unitId = $detail['unitId'];

            $dbDetail->unitBatchNo =
                $detail['unitBatchNo'] ?? null;

            $dbDetail->weightScaleId =
                $detail['weightScaleId'] ?? null;

            $dbDetail->scaleWeight =
                $detail['scaleWeight'] ?? null;

            $dbDetail->pcsQty =
                $detail['pcsQty'] ?? null;

            $dbDetail->save();
        }

        return [
            'module' => $module,
            'id' => (int) $order->id,
            'reference_no' => $order->feedId,
            'status' => $order->status,
            'salesPerson' => (int) $order->salesPerson,
            'createdBy' => (int) $order->crBy,
            'totalAmount' => (float) $order->totalAmount,
        ];
    }

    private function storeChicksOrder(
        object $employee,
        int $userId,
        array $payload
    ): array {
        /*
         |--------------------------------------------------------------------------
         | Duplicate check
         |--------------------------------------------------------------------------
         */
        $alreadyExists = ChicksSales::query()
            ->where('dealerId', $payload['dealerId'])
            ->where('salesPointId', $payload['salesPointId'])
            ->whereDate('invoiceDate', $payload['invoiceDate'])
            ->whereIn('status', [
                'pending',
                'approved',
            ])
            ->exists();

        if ($alreadyExists) {
            throw ValidationException::withMessages([
                'dealerId' =>
                    'এই Dealer, Sales Point ও Date-এ আগে থেকেই Pending/Approved Chicks Sale আছে।',
            ]);
        }

        /*
         |--------------------------------------------------------------------------
         | Batch validation
         |--------------------------------------------------------------------------
         */
        $this->validateChicksBatchBySector(
            salesPointId: (int) $payload['salesPointId'],
            details: $payload['details']
        );

        $main = $payload['mainDelivery'] ?? [];
        $subs = $payload['subDeliveries'] ?? [];

        $routes = [];

        if (!empty($main['route'])) {
            $routes[] = (int) $main['route'];
        }

        if (is_array($subs) && !empty($subs)) {
            foreach ($subs as $sub) {
                if (!empty($sub['route'])) {
                    $routes[] = (int) $sub['route'];
                }
            }
        }

        $routes = array_values(
            array_unique(
                array_filter($routes)
            )
        );

        if (empty($routes)) {
            $routes = $payload['routeIds'] ?? [];
        }

        $isMultiDelivery = filter_var(
            $payload['isMultiDelivery'] ?? false,
            FILTER_VALIDATE_BOOLEAN
        );

        $pOverride =
            $payload['pOverRideBy'] ?? null;

        if (
            is_string($pOverride)
            && strtolower($pOverride) === 'no'
        ) {
            $pOverride = null;
        }

        $order = new ChicksSales();

        $order->bookingId =
            $payload['bookingId'] ?? null;

        $order->dealerId =
            $payload['dealerId'];

        $order->saleCategoryId = 4;

        $order->salesPointId =
            $payload['salesPointId'];

        $order->companyId = 3;

        $order->saleType =
            $payload['saleType'] ?? null;

        // Chicks uses sales_employees_flat.id
        $order->salesPerson =
            (int) $employee->id;

        $order->commissionId = 0;

        $order->cZoneId =
            $payload['cZoneId'] ?? null;

        $order->routeIds = $routes;

        $order->isMultiDelivery =
            $isMultiDelivery;

        $order->subTotal =
            $payload['subTotal']
            ?? $payload['totalAmount'];

        $order->totalAmount =
            $payload['totalAmount'];

        $order->dueAmount =
            $payload['totalAmount'];

        $order->discount =
            $payload['discount'] ?? 0;

        $order->discountType =
            $payload['discountType'] ?? 'flat';

        $order->fDiscount =
            $payload['fDiscount'] ?? 0;

        $order->vat =
            $payload['vat'] ?? 0;

        $order->invoiceDate =
            $payload['invoiceDate'];

        $order->dueDate =
            $payload['dueDate'] ?? null;

        $order->note =
            $payload['note'] ?? null;

        $order->hNote =
            $payload['hNote'] ?? null;

        $order->deliveryAddress =
            $main['contactAddress']
            ?? $payload['deliveryAddress']
            ?? null;

        $order->pOverRideBy = $pOverride;

        $order->transportCost =
            $payload['transportCost'] ?? 0;

        // Chicks model-এ array cast আছে
        $order->othersCost =
            $payload['othersCost'] ?? [];

        $order->paymentType =
            $payload['paymentType'] ?? 'Cash';

        $order->paymentStatus = 'DUE';
        $order->crBy = $userId;
        $order->status = 'pending';

        $order->save();

        /*
         |--------------------------------------------------------------------------
         | Chicks details
         |--------------------------------------------------------------------------
         */
        foreach ($payload['details'] as $detail) {
            $productId = (int) $detail['productId'];

            $product = Product::query()
                ->select([
                    'categoryId',
                    'subCategoryId',
                    'childCategoryId',
                ])
                ->find($productId);

            if (!$product) {
                throw ValidationException::withMessages([
                    'details' =>
                        "Product not found for ID {$productId}.",
                ]);
            }

            ChicksSalesDetail::create([
                'chicksId' => $order->id,
                'pId' => $productId,
                'categoryId' => $product->categoryId,
                'subCategoryId' => $product->subCategoryId,
                'childCategoryId' => $product->childCategoryId,
                'invoiceName' =>
                    $detail['invoiceName'] ?? null,
                'saleQty' =>
                    (int) $detail['saleQty'],
                'dQty' =>
                    (int) $detail['saleQty'],
                'zonePrice' =>
                    (float) ($detail['trPrice'] ?? 0),
                'salePrice' =>
                    (float) $detail['salePrice'],
                'batchNo' =>
                    $detail['batchNo'] ?? null,
                'note' => null,
            ]);
        }

        /*
         |--------------------------------------------------------------------------
         | Invoice-name map
         |--------------------------------------------------------------------------
         */
        $invoiceMap = collect($payload['details'])
            ->mapWithKeys(function (array $detail) {
                $productId =
                    $detail['productId'];

                $batchNo =
                    $detail['batchNo'] ?? null;

                return [
                    "{$productId}|{$batchNo}" =>
                        $detail['invoiceName'] ?? null,
                ];
            });

        /*
         |--------------------------------------------------------------------------
         | Main delivery
         |--------------------------------------------------------------------------
         */
        if (!empty($main)) {
            $mainDelivery = new DeliveryInfo();

            $mainDelivery->dealerId =
                $payload['dealerId'];

            $mainDelivery->sectorId =
                $payload['salesPointId'];

            $mainDelivery->saleId =
                $order->id;

            $mainDelivery->routeId =
                $main['route'] ?? null;

            $mainDelivery->recName =
                $main['contactName'] ?? null;

            $mainDelivery->recPhone =
                $main['contactNumber'] ?? null;

            $mainDelivery->dAddress =
                $main['contactAddress'] ?? null;

            $mainDelivery->note =
                $payload['note'] ?? null;

            $mainDelivery->receiverType = 'main';

            $mainDelivery->invoiceDate =
                $payload['invoiceDate'];

            $mainDelivery->deliveryDate =
                $payload['invoiceDate'];

            $mainDelivery->isOurEmployee = null;
            $mainDelivery->status = 'pending';
            $mainDelivery->crBy = $userId;

            if (!empty($mainDelivery->routeId)) {
                $source =
                    $this->deliveryAssignmentService
                        ->latestForRouteAndDate(
                            (int) $mainDelivery->routeId,
                            $mainDelivery->invoiceDate
                        );

                $this->deliveryAssignmentService
                    ->applyAssignmentIfAvailable(
                        $mainDelivery,
                        $source
                    );
            }

            $mainDelivery->save();

            foreach (
                $main['remainingProducts'] ?? []
                as $product
            ) {
                $productId =
                    $product['productId']
                    ?? $product['pid']
                    ?? null;

                $batchNo =
                    $product['batchNo'] ?? null;

                $key =
                    "{$productId}|{$batchNo}";

                DeliveryDetail::create([
                    'deliveryId' => $mainDelivery->id,
                    'pId' => $productId,
                    'invoiceName' =>
                        $invoiceMap->get($key)
                        ?? $product['invoiceName']
                        ?? $product['productname']
                        ?? null,
                    'batchNo' => $batchNo,
                    'sQty' => (int) (
                        $product['remainingQty']
                        ?? $product['saleQty']
                        ?? 0
                    ),
                    'recQty' => 0,
                    'dQty' => null,
                    'note' => null,
                ]);
            }
        }

        /*
         |--------------------------------------------------------------------------
         | Sub deliveries
         |--------------------------------------------------------------------------
         */
        if (
            $isMultiDelivery
            && is_array($subs)
            && !empty($subs)
        ) {
            foreach ($subs as $sub) {
                $subDelivery = new DeliveryInfo();

                $subDelivery->dealerId =
                    $payload['dealerId'];

                $subDelivery->sectorId =
                    $payload['salesPointId'];

                $subDelivery->saleId =
                    $order->id;

                $subDelivery->routeId =
                    $sub['route'] ?? null;

                $subDelivery->recName =
                    $sub['name'] ?? null;

                $subDelivery->recPhone =
                    $sub['phone'] ?? null;

                $subDelivery->dAddress =
                    $sub['address'] ?? null;

                $subDelivery->receiverType = 'sub';

                $subDelivery->invoiceDate =
                    $payload['invoiceDate'];

                $subDelivery->deliveryDate =
                    $payload['invoiceDate'];

                $subDelivery->isOurEmployee = null;
                $subDelivery->status = 'pending';
                $subDelivery->crBy = $userId;

                if (!empty($subDelivery->routeId)) {
                    $source =
                        $this->deliveryAssignmentService
                            ->latestForRouteAndDate(
                                (int) $subDelivery->routeId,
                                $subDelivery->invoiceDate
                            );

                    $this->deliveryAssignmentService
                        ->applyAssignmentIfAvailable(
                            $subDelivery,
                            $source
                        );
                }

                $subDelivery->save();

                foreach (
                    $sub['products'] ?? []
                    as $product
                ) {
                    $productId =
                        $product['productId']
                        ?? $product['pid']
                        ?? null;

                    $batchNo =
                        $product['batchNo'] ?? null;

                    $key =
                        "{$productId}|{$batchNo}";

                    DeliveryDetail::create([
                        'deliveryId' => $subDelivery->id,
                        'pId' => $productId,
                        'invoiceName' =>
                            $invoiceMap->get($key)
                            ?? $product['invoiceName']
                            ?? $product['productname']
                            ?? null,
                        'batchNo' => $batchNo,
                        'sQty' => (int) (
                            $product['quantity'] ?? 0
                        ),
                        'recQty' => 0,
                        'dQty' => null,
                        'note' => null,
                    ]);
                }
            }
        }

        return [
            'module' => 'chicks',
            'id' => (int) $order->id,
            'reference_no' => $order->chicksId,
            'status' => $order->status,
            'salesPerson' => (int) $order->salesPerson,
            'employeeId' => (int) $employee->employeeId,
            'createdBy' => (int) $order->crBy,
            'totalAmount' => (float) $order->totalAmount,
            'routeIds' => $routes,
        ];
    }
    private function validateChicksBatchBySector(
        int $salesPointId,
        array $details
    ): void {
        if ($salesPointId <= 0) {
            throw ValidationException::withMessages([
                'salesPointId' =>
                    'Sales Point/Sector is required.',
            ]);
        }

        foreach ($details as $index => $detail) {
            $productId =
                $detail['productId'] ?? null;

            $batchNo = trim(
                (string) ($detail['batchNo'] ?? '')
            );

            if (!$productId || $batchNo === '') {
                continue;
            }

            $stock = ChicksStock::query()
                ->where('sectorId', $salesPointId)
                ->where('productId', $productId)
                ->where('batchNo', $batchNo)
                ->whereIn('stockType', [
                    'finalized',
                    'approx',
                ])
                ->whereNull('deleted_at')
                ->orderByDesc('id')
                ->first();

            if (!$stock) {
                throw ValidationException::withMessages([
                    "details.{$index}.batchNo" =>
                        "Product ID {$productId}, Batch {$batchNo} selected Sales Point-এর stock-এ পাওয়া যায়নি।",
                ]);
            }
        }
    }
}