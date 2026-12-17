<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Http\Requests\Report\SalesTargetPlanRequest;
use App\Http\Requests\Report\SalesTargetStatusRequest;
use App\Http\Resources\Report\SalesTargetPlanResource;
use App\Models\SalesTargetPlan;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Throwable;
use App\Models\SalesEmployeeFlat;
use App\Models\Zone;
use App\Models\Company;
use Illuminate\Validation\ValidationException;

class SalesTargetPlanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $limit = min(
                max((int) $request->input('limit', 50), 1),
                500
            );

            $query = SalesTargetPlan::query()
                ->with([
                    'zoneLines' => fn($zoneQuery) =>
                    $zoneQuery
                        ->orderBy('sort_order')
                        ->orderBy('id'),

                    'zoneLines.children' => fn($employeeQuery) =>
                    $employeeQuery
                        ->orderBy('sort_order')
                        ->orderBy('id'),

                    'zoneLines.children.children' => fn($targetQuery) =>
                    $targetQuery
                        ->orderBy('sort_order')
                        ->orderBy('id'),
                ])

                ->select([
                    'id',
                    'company_id',
                    'target_code',
                    'target_name',
                    'period_type',
                    'year',
                    'month',
                    'from_date',
                    'to_date',
                    'status',
                    'created_by',
                    'approved_by',
                    'approved_at',
                    'remarks',
                    'created_at',
                    'updated_at',
                ]);

            if ($request->filled('companyId')) {
                $query->where(
                    'company_id',
                    $request->companyId
                );
            }

            if ($request->filled('year')) {
                $query->where('year', $request->year);
            }

            if ($request->filled('month')) {
                $query->where('month', $request->month);
            }

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            if ($request->filled('periodType')) {
                $query->where(
                    'period_type',
                    $request->periodType
                );
            }

            if ($request->filled('fromDate')) {
                $query->whereDate(
                    'from_date',
                    '>=',
                    $request->fromDate
                );
            }

            if ($request->filled('toDate')) {
                $query->whereDate(
                    'to_date',
                    '<=',
                    $request->toDate
                );
            }

            if ($request->filled('search')) {
                $search = trim($request->search);

                $query->where(function ($subQuery) use ($search) {
                    $subQuery
                        ->where(
                            'target_code',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'target_name',
                            'ILIKE',
                            "%{$search}%"
                        );
                });
            }
            /*
            |--------------------------------------------------------------------------
            | Zone filter
            |--------------------------------------------------------------------------
            */
            if ($request->filled('zoneId')) {
                $query->whereHas(
                    'zoneLines',
                    function ($zoneQuery) use ($request) {
                        $zoneQuery->where(
                            'zone_id',
                            $request->input('zoneId')
                        );
                    }
                );
            }

            /*
            |--------------------------------------------------------------------------
            | Employee filter
            |--------------------------------------------------------------------------
            */
            if ($request->filled('employeeId')) {
                $query->whereHas(
                    'zoneLines.children',
                    function ($employeeQuery) use ($request) {
                        $employeeQuery->where(
                            'employee_id',
                            $request->input('employeeId')
                        );
                    }
                );
            }

            /*
            |--------------------------------------------------------------------------
            | Pagination
            |--------------------------------------------------------------------------
            */

            $plans = $query
                ->orderByDesc('id')
                ->paginate($limit);

            return response()->json([
                'success' => true,
                'message' => 'Sales target plans loaded successfully.',
                'data' => SalesTargetPlanResource::collection(
                    $plans->getCollection()
                ),
                'meta' => [
                    'current_page' => $plans->currentPage(),
                    'last_page' => $plans->lastPage(),
                    'per_page' => $plans->perPage(),
                    'total' => $plans->total(),
                ],
            ]);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load sales target plans.',
                $e
            );
        }
    }

    //

    public function achievementReport(
        Request $request
    ): JsonResponse {
        try {
            /*
            |--------------------------------------------------------------------------
            | Validate request
            |--------------------------------------------------------------------------
            */
            $validated = $request->validate([
                'targetPlanId' => [
                    'required',
                    'integer',
                    'exists:sales_target_plans,id',
                ],
                'zoneId' => [
                    'nullable',
                    'integer',
                ],
                'employeeId' => [
                    'nullable',
                    'integer',
                ],
            ]);

            $targetPlanId = (int) $validated['targetPlanId'];
            $zoneId = $request->input('zoneId');
            $employeeId = $request->input('employeeId');

            /*
            |--------------------------------------------------------------------------
            | Load selected Target Plan
            |--------------------------------------------------------------------------
            */
            $plan = SalesTargetPlan::query()
                ->with([
                    'zoneLines' => function ($query) use ($zoneId) {
                        $query
                            ->when(
                                filled($zoneId),
                                fn($subQuery) => $subQuery->where(
                                    'zone_id',
                                    $zoneId
                                )
                            )
                            ->orderBy('sort_order')
                            ->orderBy('id');
                    },

                    'zoneLines.children' => function (
                        $query
                    ) use ($employeeId) {
                        $query
                            ->where('target_level', 'employee')
                            ->when(
                                filled($employeeId),
                                fn($subQuery) => $subQuery->where(
                                    'employee_id',
                                    $employeeId
                                )
                            )
                            ->orderBy('sort_order')
                            ->orderBy('id');
                    },
                ])
                ->findOrFail($targetPlanId);

            $fromDate = $plan->from_date?->format('Y-m-d');
            $toDate = $plan->to_date?->format('Y-m-d');

            /*
            |--------------------------------------------------------------------------
            | Get Target Employee and Zone IDs
            |--------------------------------------------------------------------------
            */
            $employeeIds = $plan->zoneLines
                ->flatMap(
                    fn($zoneLine) => $zoneLine->children
                )
                ->pluck('employee_id')
                ->filter()
                ->map(fn($id) => (int) $id)
                ->unique()
                ->values();

            $zoneIds = $plan->zoneLines
                ->pluck('zone_id')
                ->filter()
                ->map(fn($id) => (int) $id)
                ->unique()
                ->values();

            /*
            |--------------------------------------------------------------------------
            | Load Employee information
            |--------------------------------------------------------------------------
            */
            $employees = SalesEmployeeFlat::query()
                ->whereIn('employeeId', $employeeIds)
                ->get([
                    'id',
                    'employeeId',
                    'employeeName',
                    'designationName',
                    'companyName',
                    'zoneId',
                ])
                ->keyBy(
                    fn($employee) => (string) $employee->employeeId
                );

            /*
            |--------------------------------------------------------------------------
            | Load Zone information
            |--------------------------------------------------------------------------
            */
            $zones = Zone::query()
                ->whereIn('id', $zoneIds)
                ->get([
                    'id',
                    'zoneName',
                ])
                ->keyBy(
                    fn($zone) => (string) $zone->id
                );

            /*
            |--------------------------------------------------------------------------
            | Load Company
            |--------------------------------------------------------------------------
            */
            $company = $plan->company_id
                ? Company::query()->find($plan->company_id)
                : null;

            /*
            |--------------------------------------------------------------------------
            | PostgreSQL-safe numeric expressions
            |
            | These work whether the database column is VARCHAR or NUMERIC.
            |--------------------------------------------------------------------------
            */
            $saleQtyNumeric = "
                CAST(
                    NULLIF(
                        BTRIM(CAST(fod.qty AS TEXT)),
                        ''
                    )
                    AS NUMERIC
                )
            ";

            $productWeightNumeric = "
                CAST(
                    NULLIF(
                        BTRIM(CAST(p.\"sizeOrWeight\" AS TEXT)),
                        ''
                    )
                    AS NUMERIC
                )
            ";

            $returnQtyNumeric = "
                CAST(
                    NULLIF(
                        BTRIM(CAST(fsrd.\"rQty\" AS TEXT)),
                        ''
                    )
                    AS NUMERIC
                )
            ";

            /*
            |--------------------------------------------------------------------------
            | Approved Feed Sales
            |--------------------------------------------------------------------------
            */
            $sales = collect();

            if ($employeeIds->isNotEmpty()) {
                $salesQuery = DB::table('feed_orders as fo')
                    ->join(
                        'feed_order_details as fod',
                        'fod.feedId',
                        '=',
                        'fo.id'
                    )
                    ->leftJoin(
                        'products as p',
                        'p.id',
                        '=',
                        'fod.productId'
                    )
                    ->where('fo.saleCategoryId', 5)
                    ->where('fo.status', 'approved')
                    ->whereNull('fo.deleted_at')
                    ->where('fo.companyId', $plan->company_id)
                    ->whereIn('fo.salesPerson', $employeeIds)
                    ->when(
                        filled($fromDate),
                        fn($query) => $query->whereDate(
                            'fo.invoiceDate',
                            '>=',
                            $fromDate
                        )
                    )
                    ->when(
                        filled($toDate),
                        fn($query) => $query->whereDate(
                            'fo.invoiceDate',
                            '<=',
                            $toDate
                        )
                    )
                    ->when(
                        filled($employeeId),
                        fn($query) => $query->where(
                            'fo.salesPerson',
                            $employeeId
                        )
                    );

                $sales = $salesQuery
                    ->select('fo.salesPerson')
                    ->selectRaw("
                        COALESCE(
                            SUM(
                                COALESCE(
                                    {$saleQtyNumeric},
                                    0
                                )
                            ),
                            0
                        ) AS sold_kg
                    ")
                    ->selectRaw("
                        COALESCE(
                            SUM(
                                CASE
                                    WHEN COALESCE(
                                        {$productWeightNumeric},
                                        0
                                    ) > 0
                                    THEN
                                        COALESCE(
                                            {$saleQtyNumeric},
                                            0
                                        )
                                        /
                                        {$productWeightNumeric}
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS sold_bag_qty
                    ")
                    ->groupBy('fo.salesPerson')
                    ->get()
                    ->keyBy(
                        fn($sale) => (string) $sale->salesPerson
                    );
            }

            /*
            |--------------------------------------------------------------------------
            | Approved Feed Sales Returns
            |--------------------------------------------------------------------------
            */
            $returns = collect();

            if ($employeeIds->isNotEmpty()) {
                $returnsQuery = DB::table(
                    'feed_sales_returns as fsr'
                )
                    ->join(
                        'feed_orders as fo',
                        'fo.id',
                        '=',
                        'fsr.saleId'
                    )
                    ->join(
                        'feed_sales_return_details as fsrd',
                        'fsrd.saleReturnId',
                        '=',
                        'fsr.id'
                    )
                    ->leftJoin(
                        'products as p',
                        'p.id',
                        '=',
                        'fsrd.productId'
                    )
                    ->where('fsr.status', 'approved')
                    ->where('fo.saleCategoryId', 5)
                    ->where('fo.status', 'approved')
                    ->whereNull('fo.deleted_at')
                    ->where('fo.companyId', $plan->company_id)
                    ->whereIn('fo.salesPerson', $employeeIds)
                    ->when(
                        filled($fromDate),
                        fn($query) => $query->whereDate(
                            'fo.invoiceDate',
                            '>=',
                            $fromDate
                        )
                    )
                    ->when(
                        filled($toDate),
                        fn($query) => $query->whereDate(
                            'fo.invoiceDate',
                            '<=',
                            $toDate
                        )
                    )
                    ->when(
                        filled($employeeId),
                        fn($query) => $query->where(
                            'fo.salesPerson',
                            $employeeId
                        )
                    );

                $returns = $returnsQuery
                    ->select('fo.salesPerson')
                    ->selectRaw("
                        COALESCE(
                            SUM(
                                COALESCE(
                                    {$returnQtyNumeric},
                                    0
                                )
                            ),
                            0
                        ) AS return_kg
                    ")
                    ->selectRaw("
                        COALESCE(
                            SUM(
                                CASE
                                    WHEN COALESCE(
                                        {$productWeightNumeric},
                                        0
                                    ) > 0
                                    THEN
                                        COALESCE(
                                            {$returnQtyNumeric},
                                            0
                                        )
                                        /
                                        {$productWeightNumeric}
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS return_bag_qty
                    ")
                    ->groupBy('fo.salesPerson')
                    ->get()
                    ->keyBy(
                        fn($return) => (string) $return->salesPerson
                    );
            }

            /*
            |--------------------------------------------------------------------------
            | Empty Total Structure
            |--------------------------------------------------------------------------
            */
            $emptyTotal = fn() => [
                'targetKg' => 0,
                'targetTon' => 0,

                'soldKg' => 0,
                'returnKg' => 0,
                'achievementKg' => 0,

                'soldBagQty' => 0,
                'returnBagQty' => 0,
                'achievementBagQty' => 0,

                'achievementTon' => 0,
                'achievementPercent' => 0,

                'targetAmount' => 0,
                'achievementAmount' => 0,
                'honorarium' => 0,
            ];

            $zoneReports = [];
            $grandTotal = $emptyTotal();

            /*
            |--------------------------------------------------------------------------
            | Prepare Zone-wise report
            |--------------------------------------------------------------------------
            */
            foreach ($plan->zoneLines as $zoneLine) {
                $currentZoneId = (int) $zoneLine->zone_id;

                $zoneInfo = $zones->get(
                    (string) $currentZoneId
                );

                $employeeRows = [];
                $zoneTotal = $emptyTotal();

                foreach ($zoneLine->children as $employeeLine) {
                    $currentEmployeeId = (int) (
                        $employeeLine->employee_id ?? 0
                    );

                    if (!$currentEmployeeId) {
                        continue;
                    }

                    $employeeInfo = $employees->get(
                        (string) $currentEmployeeId
                    );

                    $sale = $sales->get(
                        (string) $currentEmployeeId
                    );

                    $return = $returns->get(
                        (string) $currentEmployeeId
                    );

                    /*
                    |--------------------------------------------------------------------------
                    | Employee Target
                    |--------------------------------------------------------------------------
                    */
                    $targetKg = (float) (
                        $employeeLine->target_weight_kg ?? 0
                    );

                    $targetTon = $targetKg / 1000;

                    $targetAmount = (float) (
                        $employeeLine->target_amount ?? 0
                    );

                    /*
                    |--------------------------------------------------------------------------
                    | Employee Sales
                    |--------------------------------------------------------------------------
                    */
                    $soldKg = (float) (
                        $sale->sold_kg ?? 0
                    );

                    $soldBagQty = (float) (
                        $sale->sold_bag_qty ?? 0
                    );

                    /*
                    |--------------------------------------------------------------------------
                    | Employee Approved Return
                    |--------------------------------------------------------------------------
                    */
                    $returnKg = (float) (
                        $return->return_kg ?? 0
                    );

                    $returnBagQty = (float) (
                        $return->return_bag_qty ?? 0
                    );

                    /*
                    |--------------------------------------------------------------------------
                    | Net Achievement
                    |--------------------------------------------------------------------------
                    */
                    $achievementKg = max(
                        0,
                        $soldKg - $returnKg
                    );

                    $achievementBagQty = max(
                        0,
                        $soldBagQty - $returnBagQty
                    );

                    $achievementTon = $achievementKg / 1000;

                    $achievementPercent = $targetTon > 0
                        ? (
                            $achievementTon /
                            $targetTon
                        ) * 100
                        : 0;

                    /*
                     * Honorarium formula পরে এখানে বসবে।
                     */
                    $honorarium = 0;

                    $employeeRows[] = [
                        'targetLineId' => $employeeLine->id,

                        'employeeId' => $currentEmployeeId,

                        'employeeName' =>
                        $employeeInfo?->employeeName ??
                            "Employee #{$currentEmployeeId}",

                        'designationName' =>
                        $employeeInfo?->designationName,

                        'companyName' =>
                        $employeeInfo?->companyName ??
                            $company?->nameEn,

                        'zoneId' => $currentZoneId,

                        'zoneName' =>
                        $zoneInfo?->zoneName ??
                            "Zone #{$currentZoneId}",

                        'targetQty' => round(
                            (float) (
                                $employeeLine->target_qty ?? 0
                            ),
                            4
                        ),

                        'targetBagQty' => round(
                            (float) (
                                $employeeLine->target_bag_qty ?? 0
                            ),
                            4
                        ),

                        'targetKg' => round($targetKg, 4),
                        'targetTon' => round($targetTon, 4),

                        'targetAmount' => round(
                            $targetAmount,
                            2
                        ),

                        'soldKg' => round($soldKg, 4),
                        'returnKg' => round($returnKg, 4),

                        'achievementKg' => round(
                            $achievementKg,
                            4
                        ),

                        'soldBagQty' => round(
                            $soldBagQty,
                            4
                        ),

                        'returnBagQty' => round(
                            $returnBagQty,
                            4
                        ),

                        'achievementBagQty' => round(
                            $achievementBagQty,
                            4
                        ),

                        'achievementTon' => round(
                            $achievementTon,
                            4
                        ),

                        'achievementPercent' => round(
                            $achievementPercent,
                            2
                        ),

                        'honorarium' => round(
                            $honorarium,
                            2
                        ),
                    ];

                    /*
                    |--------------------------------------------------------------------------
                    | Add Employee values to Zone total
                    |--------------------------------------------------------------------------
                    */
                    $zoneTotal['targetKg'] += $targetKg;
                    $zoneTotal['targetTon'] += $targetTon;
                    $zoneTotal['targetAmount'] += $targetAmount;

                    $zoneTotal['soldKg'] += $soldKg;
                    $zoneTotal['returnKg'] += $returnKg;
                    $zoneTotal['achievementKg'] +=
                        $achievementKg;

                    $zoneTotal['soldBagQty'] +=
                        $soldBagQty;

                    $zoneTotal['returnBagQty'] +=
                        $returnBagQty;

                    $zoneTotal['achievementBagQty'] +=
                        $achievementBagQty;

                    $zoneTotal['achievementTon'] +=
                        $achievementTon;

                    $zoneTotal['honorarium'] += $honorarium;
                }

                /*
                |--------------------------------------------------------------------------
                | Zone Achievement Percentage
                |--------------------------------------------------------------------------
                */
                $zoneTotal['achievementPercent'] =
                    $zoneTotal['targetTon'] > 0
                    ? (
                        $zoneTotal['achievementTon'] /
                        $zoneTotal['targetTon']
                    ) * 100
                    : 0;

                /*
                |--------------------------------------------------------------------------
                | Round Zone totals
                |--------------------------------------------------------------------------
                */
                foreach ($zoneTotal as $key => $value) {
                    $zoneTotal[$key] = round(
                        (float) $value,
                        in_array(
                            $key,
                            [
                                'achievementPercent',
                                'targetAmount',
                                'achievementAmount',
                                'honorarium',
                            ],
                            true
                        ) ? 2 : 4
                    );
                }

                $savedZoneTargetKg = (float) (
                    $zoneLine->target_weight_kg ?? 0
                );

                $zoneReports[] = [
                    'zoneLineId' => $zoneLine->id,
                    'zoneId' => $currentZoneId,

                    'zoneName' =>
                    $zoneInfo?->zoneName ??
                        "Zone #{$currentZoneId}",

                    'savedZoneTargetQty' => round(
                        (float) (
                            $zoneLine->target_qty ?? 0
                        ),
                        4
                    ),

                    'savedZoneTargetBagQty' => round(
                        (float) (
                            $zoneLine->target_bag_qty ?? 0
                        ),
                        4
                    ),

                    'savedZoneTargetKg' => round(
                        $savedZoneTargetKg,
                        4
                    ),

                    'savedZoneTargetTon' => round(
                        $savedZoneTargetKg / 1000,
                        4
                    ),

                    'savedZoneTargetAmount' => round(
                        (float) (
                            $zoneLine->target_amount ?? 0
                        ),
                        2
                    ),

                    'employees' => $employeeRows,
                    'totals' => $zoneTotal,
                ];

                /*
                |--------------------------------------------------------------------------
                | Add Zone values to Grand Total
                |--------------------------------------------------------------------------
                */
                foreach ($grandTotal as $key => $value) {
                    if ($key !== 'achievementPercent') {
                        $grandTotal[$key] += (float) (
                            $zoneTotal[$key] ?? 0
                        );
                    }
                }
            }

            /*
            |--------------------------------------------------------------------------
            | Grand Achievement Percentage
            |--------------------------------------------------------------------------
            */
            $grandTotal['achievementPercent'] =
                $grandTotal['targetTon'] > 0
                ? (
                    $grandTotal['achievementTon'] /
                    $grandTotal['targetTon']
                ) * 100
                : 0;

            /*
            |--------------------------------------------------------------------------
            | Round Grand Totals
            |--------------------------------------------------------------------------
            */
            foreach ($grandTotal as $key => $value) {
                $grandTotal[$key] = round(
                    (float) $value,
                    in_array(
                        $key,
                        [
                            'achievementPercent',
                            'targetAmount',
                            'achievementAmount',
                            'honorarium',
                        ],
                        true
                    ) ? 2 : 4
                );
            }

            return response()->json([
                'success' => true,

                'message' =>
                'Zone-wise target achievement report loaded successfully.',

                'data' => [
                    'plan' => [
                        'id' => $plan->id,

                        'companyId' =>
                        $plan->company_id,

                        'companyName' =>
                        $company?->nameEn,

                        'targetCode' =>
                        $plan->target_code,

                        'targetName' =>
                        $plan->target_name,

                        'periodType' =>
                        $plan->period_type,

                        'year' => $plan->year,
                        'month' => $plan->month,

                        'fromDate' => $fromDate,
                        'toDate' => $toDate,

                        'status' => $plan->status,
                    ],

                    'filters' => [
                        'targetPlanId' => $targetPlanId,

                        'zoneId' => filled($zoneId)
                            ? (int) $zoneId
                            : null,

                        'employeeId' => filled($employeeId)
                            ? (int) $employeeId
                            : null,
                    ],

                    'zones' => $zoneReports,
                    'grandTotal' => $grandTotal,
                ],
            ]);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load zone-wise target achievement report.',
                $e
            );
        }
    }

    //

    public function store(
        SalesTargetPlanRequest $request
    ): JsonResponse {
        DB::beginTransaction();

        try {
            $plan = SalesTargetPlan::query()->create(
                $this->makePlanData($request, true)
            );

            $this->insertTargetHierarchy(
                $plan->id,
                $request->input('zones', [])
            );

            DB::commit();

            return $this->show($plan->id);
        } catch (Throwable $e) {
            DB::rollBack();

            return $this->errorResponse(
                'Failed to create sales target plan.',
                $e
            );
        }
    }


    public function show(int $id): JsonResponse
    {
        try {
            $plan = SalesTargetPlan::query()
                ->with([
                    'zoneLines.children.children',
                ])
                ->findOrFail($id);

            return response()->json([
                'success' => true,
                'message' => 'Sales target plan loaded successfully.',
                'data' => new SalesTargetPlanResource($plan),
            ]);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load sales target plan.',
                $e,
                404
            );
        }
    }

    public function update(
        SalesTargetPlanRequest $request,
        int $id
    ): JsonResponse {
        DB::beginTransaction();

        try {
            $exists = DB::table('sales_target_plans')
                ->where('id', $id)
                ->exists();

            if (!$exists) {
                DB::rollBack();

                return response()->json([
                    'success' => false,
                    'message' => 'Sales target plan not found.',
                    'data' => [],
                ], 404);
            }

            DB::table('sales_target_plans')
                ->where('id', $id)
                ->update(
                    $this->makePlanData($request, false)
                );


            DB::table('sales_target_lines')
                ->where('sales_target_plan_id', $id)
                ->delete();

            $this->insertTargetHierarchy(
                $id,
                $request->input('zones', [])
            );

            DB::commit();

            return $this->show($id);
        } catch (Throwable $e) {
            DB::rollBack();

            return $this->errorResponse(
                'Failed to update sales target plan.',
                $e
            );
        }
    }



    public function updateStatus(
        SalesTargetStatusRequest $request,
        int $id
    ): JsonResponse {
        try {
            $status = $request->input('status');

            $data = [
                'status' => $status,
                'updated_at' => now(),
            ];

            if ($status === 'approved') {
                $data['approved_by'] = Auth::id();
                $data['approved_at'] = now();
            } elseif (
                in_array(
                    $status,
                    ['draft', 'pending', 'cancelled'],
                    true
                )
            ) {
                $data['approved_by'] = null;
                $data['approved_at'] = null;
            }

            $updated = DB::table('sales_target_plans')
                ->where('id', $id)
                ->update($data);

            if (!$updated) {
                $exists = DB::table('sales_target_plans')
                    ->where('id', $id)
                    ->exists();

                if (!$exists) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Sales target plan not found.',
                        'data' => [],
                    ], 404);
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Status updated successfully.',
                'data' => [
                    'id' => $id,
                    'status' => $status,
                    'approvedBy' => $data['approved_by'] ?? null,
                    'approvedAt' => isset($data['approved_at'])
                        ? $data['approved_at']->format(
                            'Y-m-d H:i:s'
                        )
                        : null,
                ],
            ]);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to update status.',
                $e
            );
        }
    }


    public function destroy(int $id): JsonResponse
    {
        try {
            $deleted = DB::table('sales_target_plans')
                ->where('id', $id)
                ->delete();

            return response()->json([
                'success' => (bool) $deleted,
                'message' => $deleted
                    ? 'Sales target plan deleted successfully.'
                    : 'Sales target plan not found.',
                'data' => [],
            ], $deleted ? 200 : 404);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to delete sales target plan.',
                $e
            );
        }
    }



    private function makePlanData(
        SalesTargetPlanRequest $request,
        bool $isStore
    ): array {
        $data = [
            'company_id' => $request->input('companyId'),
            'target_name' => $request->input('targetName'),
            'period_type' => $request->input(
                'periodType',
                'monthly'
            ),
            'year' => $request->input('year'),
            'month' => $request->input('month'),
            'from_date' => $request->input('fromDate'),
            'to_date' => $request->input('toDate'),
            'status' => $request->input('status', 'draft'),
            'remarks' => $request->input('remarks'),
            'updated_at' => now(),
        ];

        if ($isStore) {
            $data['created_by'] = Auth::id();
            $data['created_at'] = now();
        } else {
            unset($data['target_code']);
        }

        return $data;
    }

    private function insertTargetHierarchy(
        int $planId,
        array $zones
    ): void {
        $now = now();

        foreach ($zones as $zoneIndex => $zone) {
            $zoneLineId = DB::table('sales_target_lines')
                ->insertGetId([
                    'sales_target_plan_id' => $planId,
                    'kpi_type' => $zone['kpiType'] ?? 'sales',
                    'target_level' => 'zone',

                    'zone_id' => $zone['zoneId'] ?? null,
                    'territory_id' => null,
                    'employee_id' => null,

                    'category_id' => null,
                    'sub_category_id' => null,
                    'product_id' => null,
                    'customer_id' => null,
                    'unit_id' => $zone['unitId'] ?? null,

                    'target_qty' => $zone['targetQty'] ?? 0,
                    'target_bag_qty' =>
                    $zone['targetBagQty'] ?? 0,
                    'target_weight_kg' =>
                    $zone['targetWeightKg'] ?? 0,
                    'target_amount' =>
                    $zone['targetAmount'] ?? 0,

                    'parent_line_id' => null,
                    'is_summary' => true,
                    'weight_percent' =>
                    $zone['weightPercent'] ?? 0,
                    'sort_order' =>
                    $zone['sortOrder'] ?? $zoneIndex,

                    'remarks' => $zone['remarks'] ?? null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

            foreach (
                $zone['employees'] ?? [] as
                $employeeIndex => $employee
            ) {
                $employeeLineId = DB::table(
                    'sales_target_lines'
                )->insertGetId([
                    'sales_target_plan_id' => $planId,
                    'kpi_type' =>
                    $employee['kpiType'] ??
                        $zone['kpiType'] ??
                        'sales',

                    'target_level' => 'employee',
                    'zone_id' => $zone['zoneId'] ?? null,
                    'territory_id' =>
                    $employee['territoryId'] ?? null,
                    'employee_id' =>
                    $employee['employeeId'] ?? null,

                    'category_id' => null,
                    'sub_category_id' => null,
                    'product_id' => null,
                    'customer_id' => null,
                    'unit_id' =>
                    $employee['unitId'] ?? null,

                    'target_qty' =>
                    $employee['targetQty'] ?? 0,
                    'target_bag_qty' =>
                    $employee['targetBagQty'] ?? 0,
                    'target_weight_kg' =>
                    $employee['targetWeightKg'] ?? 0,
                    'target_amount' =>
                    $employee['targetAmount'] ?? 0,

                    'parent_line_id' => $zoneLineId,
                    'is_summary' => true,
                    'weight_percent' =>
                    $employee['weightPercent'] ?? 0,
                    'sort_order' =>
                    $employee['sortOrder'] ??
                        $employeeIndex,

                    'remarks' =>
                    $employee['remarks'] ?? null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                $productRows = [];

                foreach (
                    $employee['products'] ?? [] as
                    $productIndex => $product
                ) {
                    $productRows[] = [
                        'sales_target_plan_id' => $planId,
                        'kpi_type' =>
                        $product['kpiType'] ??
                            $employee['kpiType'] ??
                            $zone['kpiType'] ??
                            'sales',

                        'target_level' => 'product',
                        'zone_id' => $zone['zoneId'] ?? null,
                        'territory_id' =>
                        $employee['territoryId'] ?? null,
                        'employee_id' =>
                        $employee['employeeId'] ?? null,

                        'category_id' =>
                        $product['categoryId'] ?? null,
                        'sub_category_id' =>
                        $product['subCategoryId'] ?? null,
                        'product_id' =>
                        $product['productId'] ?? null,
                        'customer_id' =>
                        $product['customerId'] ?? null,
                        'unit_id' =>
                        $product['unitId'] ?? null,

                        'target_qty' =>
                        $product['targetQty'] ?? 0,
                        'target_bag_qty' =>
                        $product['targetBagQty'] ?? 0,
                        'target_weight_kg' =>
                        $product['targetWeightKg'] ?? 0,
                        'target_amount' =>
                        $product['targetAmount'] ?? 0,

                        'parent_line_id' => $employeeLineId,
                        'is_summary' => false,
                        'weight_percent' =>
                        $product['weightPercent'] ?? 0,
                        'sort_order' =>
                        $product['sortOrder'] ??
                            $productIndex,

                        'remarks' =>
                        $product['remarks'] ?? null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }

                if (!empty($productRows)) {
                    DB::table('sales_target_lines')
                        ->insert($productRows);
                }
            }
        }
    }

    private function errorResponse(
        string $message,
        Throwable $e,
        int $statusCode = 500
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => [],
            'error' => config('app.debug')
                ? $e->getMessage()
                : null,
        ], $statusCode);
    }
}
