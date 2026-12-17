<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Services\Reports\FeedDealerCommissionSummaryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Collection;
use App\Models\AccountLedgerName;
use Illuminate\Support\Facades\DB;
use App\Models\Dealer;
use App\Models\CompanyAndDealerBasedTransactionView;

class FeedDealerCommissionSummaryController extends Controller
{

    public function index00(Request $request, FeedDealerCommissionSummaryService $service)
    {
        $startDate = $this->normalizeDate($request->query('startDate'));
        $endDate   = $this->normalizeDate($request->query('endDate'));


        // support both dealerId / dealerIds and depotId / depotIds
        $dealerRaw = $request->query('dealerId', $request->query('dealerIds'));
        $depotRaw  = $request->query('depotId', $request->query('depotIds'));
        $zoneRaw = $request->query('zoneId', $request->query('zoneIds'));

        $dealerIds = $this->normalizeIdArray($dealerRaw);
        $depotIds  = $this->normalizeIdArray($depotRaw);
        $zoneIds = $this->normalizeIdArray($zoneRaw);
        $requestedDealerIds = $dealerIds;
        $queryDealerIds = $dealerIds;

        $categoryId = $this->normalizeCategory($request->query('categoryId', 5));

        $input = [
            'startDate'  => $startDate,
            'endDate'    => $endDate,
            'dealerIds'  => $dealerIds,
            'depotIds'   => $depotIds,
            'zoneIds' => $zoneIds,
            'categoryId' => $categoryId,
        ];

        $validator = Validator::make($input, [
            'startDate'  => ['nullable', 'date'],
            'endDate'    => ['nullable', 'date', 'after_or_equal:startDate'],
            'dealerIds'  => ['array'],
            'dealerIds.*' => ['integer', 'min:1'],
            'depotIds'   => ['array'],
            'depotIds.*' => ['integer', 'min:1'],
            'zoneIds'   => ['array'],
            'zoneIds.*' => ['integer', 'min:1'],
            'categoryId' => ['required', 'integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors'  => $validator->errors(),
            ], 422);
        }

        /*
        |--------------------------------------------------------------------------
        | Zone wise Dealer filter
        |--------------------------------------------------------------------------
        */
        if (!empty($zoneIds)) {
            $zoneDealerIds = Dealer::query()
                ->whereIn('zoneId', $zoneIds)
                ->pluck('id')
                ->map(fn($id) => (int) $id)
                ->all();

            $queryDealerIds = !empty($requestedDealerIds)
                ? array_values(
                    array_intersect($requestedDealerIds, $zoneDealerIds)
                )
                : $zoneDealerIds;

            if (empty($queryDealerIds)) {
                $queryDealerIds = [-1];
            }
        }

        $result = $service->getSummary(
            $startDate,
            $endDate,
            //$dealerIds,
            $queryDealerIds,
            $depotIds,
            $categoryId
        );

        //  Only companyId = 2
        $rows = $result['rows'] ?? [];
        if ($rows instanceof Collection) {
            $rows = $rows->toArray();
        }

        $onlyCompanyId = 2;
        $rows = $this->onlyCompanyWiseReceived($rows, $onlyCompanyId);
        $result['rows'] = $rows;

        if (!isset($result['totals']) || !is_array($result['totals'])) {
            $result['totals'] = [];
        }

        $result['totals']['companyWiseReceivedTotal'] = array_reduce($rows, function ($sum, $r) {
            $rArr = is_array($r) ? $r : (is_object($r) ? (array)$r : []);
            return $sum + (float)($rArr['companyWiseReceivedTotal'] ?? 0);
        }, 0);

        //

        return response()->json([
            'message' => 'Feed dealer commission summary fetched successfully',
            'filters' => [
                'startDate'  => $startDate,
                'endDate'    => $endDate,
                //'dealerId'   => !empty($dealerIds) ? $dealerIds : 'all',
                'dealerId' => !empty($requestedDealerIds)
                    ? $requestedDealerIds
                    : 'all',
                'depotId'    => !empty($depotIds) ? $depotIds : 'all',
                'zoneId' => !empty($zoneIds) ? $zoneIds : 'all',
                'categoryId' => $categoryId,
            ],
            'totals' => $result['totals'] ?? [],
            'data'   => $result['rows'] ?? [],
        ], 200);
    }

    public function index(
        Request $request,
        FeedDealerCommissionSummaryService $service
    ) {
        $startDate = $this->normalizeDate(
            $request->query('startDate')
        );

        $endDate = $this->normalizeDate(
            $request->query('endDate')
        );

        // support both dealerId / dealerIds and depotId / depotIds
        $dealerRaw = $request->query(
            'dealerId',
            $request->query('dealerIds')
        );

        $depotRaw = $request->query(
            'depotId',
            $request->query('depotIds')
        );

        $zoneRaw = $request->query(
            'zoneId',
            $request->query('zoneIds')
        );

        $dealerIds = $this->normalizeIdArray($dealerRaw);
        $depotIds = $this->normalizeIdArray($depotRaw);
        $zoneIds = $this->normalizeIdArray($zoneRaw);

        $requestedDealerIds = $dealerIds;
        $queryDealerIds = $dealerIds;

        $categoryId = $this->normalizeCategory(
            $request->query('categoryId', 5)
        );

        $input = [
            'startDate' => $startDate,
            'endDate' => $endDate,
            'dealerIds' => $dealerIds,
            'depotIds' => $depotIds,
            'zoneIds' => $zoneIds,
            'categoryId' => $categoryId,
        ];

        $validator = Validator::make($input, [
            'startDate' => ['nullable', 'date'],
            'endDate' => [
                'nullable',
                'date',
                'after_or_equal:startDate',
            ],

            'dealerIds' => ['array'],
            'dealerIds.*' => ['integer', 'min:1'],

            'depotIds' => ['array'],
            'depotIds.*' => ['integer', 'min:1'],

            'zoneIds' => ['array'],
            'zoneIds.*' => ['integer', 'min:1'],

            'categoryId' => [
                'required',
                'integer',
                'min:1',
            ],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        /*
        |--------------------------------------------------------------------------
        | Zone wise Dealer filter
        |--------------------------------------------------------------------------
        */

        if (!empty($zoneIds)) {

            $zoneDealerIds = Dealer::query()
                ->whereIn('zoneId', $zoneIds)
                ->pluck('id')
                ->map(fn($id) => (int) $id)
                ->all();

            $queryDealerIds = !empty($requestedDealerIds)
                ? array_values(
                    array_intersect(
                        $requestedDealerIds,
                        $zoneDealerIds
                    )
                )
                : $zoneDealerIds;

            if (empty($queryDealerIds)) {
                $queryDealerIds = [-1];
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Existing Summary
        |--------------------------------------------------------------------------
        */

        $result = $service->getSummary(
            $startDate,
            $endDate,
            $queryDealerIds,
            $depotIds,
            $categoryId
        );

        /*
        |--------------------------------------------------------------------------
        | Only companyId = 2 received
        |--------------------------------------------------------------------------
        */

        $rows = $result['rows'] ?? [];

        if ($rows instanceof Collection) {
            $rows = $rows->toArray();
        }

        $onlyCompanyId = 2;

        $rows = $this->onlyCompanyWiseReceived(
            $rows,
            $onlyCompanyId
        );

        /*
        |--------------------------------------------------------------------------
        | Date Range Due Amount
        |--------------------------------------------------------------------------
        |
        | Due Amount = Sale Amount - PR Total
        |
        | Sale Amount = selected invoiceDate range
        | PR Total    = selected recDate range + companyId = 2
        |
        */

        $rows = array_map(function ($r) {

            $row = is_array($r)
                ? $r
                : (array) $r;

            $saleAmount = (float) (
                $row['totalSaleAmount'] ?? 0
            );

            $prTotal = (float) (
                $row['companyWiseReceivedTotal'] ?? 0
            );

            $row['dueAmount'] =
                $saleAmount - $prTotal;

            return $row;
        }, $rows);

        /*
        |--------------------------------------------------------------------------
        | Dealer Ledger Same Commission Logic
        |--------------------------------------------------------------------------
        |
        | FeedSaleCommission             = Commission Credit
        | FeedSaleCommissionReturnAdjust = Commission Debit
        |
        | Final Commission = Credit - Debit
        |
        */

        $chartOfHeadIds = collect($rows)
            ->map(function ($r) {
                $row = is_array($r)
                    ? $r
                    : (array) $r;

                return (int) (
                    $row['chartOfHeadId'] ?? 0
                );
            })
            ->filter()
            ->unique()
            ->values();

        $commissionMap = collect();

        if ($chartOfHeadIds->isNotEmpty()) {

            $commissionQuery =
                CompanyAndDealerBasedTransactionView::query()
                ->whereIn(
                    'chartOfHeadId',
                    $chartOfHeadIds->all()
                )
                ->whereIn(
                    'voucherType',
                    [
                        'FeedSaleCommission',
                        'FeedSaleCommissionReturnAdjust',
                    ]
                );

            /*
            |--------------------------------------------------------------------------
            | Same selected Date Range
            |--------------------------------------------------------------------------
            */

            if ($startDate && $endDate) {

                $commissionQuery->whereBetween(
                    'voucherDate',
                    [
                        $startDate,
                        $endDate,
                    ]
                );
            } elseif ($startDate) {

                $commissionQuery->where(
                    'voucherDate',
                    '>=',
                    $startDate
                );
            } elseif ($endDate) {

                $commissionQuery->where(
                    'voucherDate',
                    '<=',
                    $endDate
                );
            }

            /*
            |--------------------------------------------------------------------------
            | Feed company same as Dealer Ledger
            |--------------------------------------------------------------------------
            */

            $commissionQuery->where(function ($q) {
                $q->where('companyId', 2)
                    ->orWhereNull('companyId');
            });

            $commissionRows = $commissionQuery
                ->selectRaw(
                    '
                    "chartOfHeadId",

                    COALESCE(
                        SUM(
                            CASE
                                WHEN "voucherType" = ?
                                THEN debit
                                ELSE 0
                            END
                        ),
                        0
                    ) AS "commissionDebit",

                    COALESCE(
                        SUM(
                            CASE
                                WHEN "voucherType" = ?
                                THEN credit
                                ELSE 0
                            END
                        ),
                        0
                    ) AS "commissionCredit"
                    ',
                    [
                        'FeedSaleCommissionReturnAdjust',
                        'FeedSaleCommission',
                    ]
                )
                ->groupBy('chartOfHeadId')
                ->get()
                ->keyBy(function ($item) {
                    return (string) $item->chartOfHeadId;
                });

            $commissionMap = $commissionRows;
        }

        /*
        |--------------------------------------------------------------------------
        | Add Commission into each Dealer Row
        |--------------------------------------------------------------------------
        */

        $rows = array_map(
            function ($r) use ($commissionMap) {

                $row = is_array($r)
                    ? $r
                    : (array) $r;

                $chartOfHeadId = (int) (
                    $row['chartOfHeadId'] ?? 0
                );

                $commission = $commissionMap->get(
                    (string) $chartOfHeadId
                );

                $commissionDebit = (float) (
                    $commission->commissionDebit ?? 0
                );

                $commissionCredit = (float) (
                    $commission->commissionCredit ?? 0
                );

                /*
                |--------------------------------------------------------------------------
                | Dealer Ledger same net commission
                |--------------------------------------------------------------------------
                */

                $commissionTotal =
                    $commissionCredit
                    - $commissionDebit;

                $row['commissionDebit'] =
                    $commissionDebit;

                $row['commissionCredit'] =
                    $commissionCredit;

                $row['commissionTotal'] =
                    $commissionTotal;

                return $row;
            },
            $rows
        );

        $result['rows'] = $rows;

        /*
        |--------------------------------------------------------------------------
        | Existing Totals
        |--------------------------------------------------------------------------
        */

        if (
            !isset($result['totals'])
            || !is_array($result['totals'])
        ) {
            $result['totals'] = [];
        }

        $result['totals']['companyWiseReceivedTotal'] =
            array_reduce(
                $rows,
                function ($sum, $r) {

                    $rArr = is_array($r)
                        ? $r
                        : (array) $r;

                    return $sum
                        + (float) (
                            $rArr['companyWiseReceivedTotal'] ?? 0
                        );
                },
                0
            );

        /*
        |--------------------------------------------------------------------------
        | Total Date Range Due Amount
        |--------------------------------------------------------------------------
        */

        $result['totals']['dueAmount'] =
            array_reduce(
                $rows,
                function ($sum, $r) {

                    $row = is_array($r)
                        ? $r
                        : (array) $r;

                    return $sum
                        + (float) (
                            $row['dueAmount'] ?? 0
                        );
                },
                0
            );

        /*
        |--------------------------------------------------------------------------
        | Total Commission
        |--------------------------------------------------------------------------
        */

        $result['totals']['commissionTotal'] =
            array_reduce(
                $rows,
                function ($sum, $r) {

                    $rArr = is_array($r)
                        ? $r
                        : (array) $r;

                    return $sum
                        + (float) (
                            $rArr['commissionTotal'] ?? 0
                        );
                },
                0
            );

        return response()->json([
            'message' =>
            'Feed dealer commission summary fetched successfully',

            'filters' => [
                'startDate' => $startDate,
                'endDate' => $endDate,

                'dealerId' =>
                !empty($requestedDealerIds)
                    ? $requestedDealerIds
                    : 'all',

                'depotId' =>
                !empty($depotIds)
                    ? $depotIds
                    : 'all',

                'zoneId' =>
                !empty($zoneIds)
                    ? $zoneIds
                    : 'all',

                'categoryId' => $categoryId,
            ],

            'totals' => $result['totals'] ?? [],

            'data' => $result['rows'] ?? [],
        ], 200);
    }

    private function onlyCompanyWiseReceived($rows, int $companyId = 2): array
    {
        if ($rows instanceof Collection) $rows = $rows->toArray();
        if (!is_array($rows)) return [];

        $out = [];

        foreach ($rows as $r) {
            $row = is_array($r) ? $r : (is_object($r) ? (array)$r : []);

            $list = $row['companyWiseReceived'] ?? [];
            if ($list instanceof Collection) $list = $list->toArray();
            if (!is_array($list)) $list = [];

            // filter only companyId=2
            $filtered = array_values(array_filter($list, function ($c) use ($companyId) {
                $cArr = is_array($c) ? $c : (is_object($c) ? (array)$c : []);
                $cid  = (int)($cArr['companyId'] ?? $cArr['company_id'] ?? 0);
                return $cid === $companyId;
            }));

            // ensure entries are arrays
            $filtered = array_map(function ($c) {
                return is_array($c) ? $c : (is_object($c) ? (array)$c : []);
            }, $filtered);

            $row['companyWiseReceived'] = $filtered;

            $row['companyWiseReceivedTotal'] = array_reduce($filtered, function ($sum, $c) {
                $cArr = is_array($c) ? $c : (is_object($c) ? (array)$c : []);
                return $sum + (float)($cArr['amount'] ?? 0);
            }, 0);

            $out[] = $row;
        }

        return $out;
    }
    private function normalizeDate($value): ?string
    {
        if ($value === null) return null;
        $s = trim((string)$value);
        return $s === '' ? null : $s;
    }

    private function normalizeCategory($value): int
    {
        if ($value === null) return 5;

        $s = strtolower(trim((string)$value));
        if ($s === '' || $s === 'all' || $s === 'null' || $s === '0') {
            return 5;
        }

        return (int)$value;
    }

    private function normalizeIdArray($value): array
    {
        if ($value === null) return [];

        // scalar => "1,2,3" or "all"
        $items = is_array($value) ? $value : explode(',', (string)$value);

        $flat = [];
        array_walk_recursive($items, function ($v) use (&$flat) {
            $flat[] = $v;
        });

        $ids = [];
        foreach ($flat as $raw) {
            $s = strtolower(trim((string)$raw));
            if ($s === '' || $s === 'all' || $s === 'null' || $s === 'undefined' || $s === '0') {
                continue;
            }

            if (filter_var($s, FILTER_VALIDATE_INT) === false) {
                continue; // invalid string ignore
            }

            $n = (int)$s;
            if ($n > 0) $ids[] = $n;
        }

        return array_values(array_unique($ids));
    }

    public function commissionDetails(Request $request, FeedDealerCommissionSummaryService $service)
    {
        $startDate = $this->normalizeDate($request->query('startDate'));
        $endDate   = $this->normalizeDate($request->query('endDate'));

        $dealerIdRaw = $request->query('dealerId');
        $dealerId    = (int)$dealerIdRaw;

        $depotRaw  = $request->query('depotId', $request->query('depotIds'));
        $depotIds  = $this->normalizeIdArray($depotRaw);

        $categoryId = $this->normalizeCategory($request->query('categoryId', 5));

        $validator = Validator::make([
            'dealerId'   => $dealerId,
            'startDate'  => $startDate,
            'endDate'    => $endDate,
            'depotIds'   => $depotIds,
            'categoryId' => $categoryId,
        ], [
            'dealerId'   => ['required', 'integer', 'min:1'],
            'startDate'  => ['nullable', 'date'],
            'endDate'    => ['nullable', 'date', 'after_or_equal:startDate'],
            'depotIds'   => ['array'],
            'depotIds.*' => ['integer', 'min:1'],
            'categoryId' => ['required', 'integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $result = $service->getCommissionDetailsForDealer(
            $startDate,
            $endDate,
            $dealerId,
            $depotIds,
            $categoryId
        );

        return response()->json([
            'message' => 'Commission details fetched successfully',
            'filters' => [
                'dealerId'   => $dealerId,
                'startDate'  => $startDate,
                'endDate'    => $endDate,
                'depotId'    => !empty($depotIds) ? $depotIds : 'all',
                'categoryId' => $categoryId,
            ],
            'totals' => $result['totals'] ?? [],
            'data'   => $result['items'] ?? [],
        ], 200);
    }

    //
    public function syncBalances(Request $request)
    {
        $data = $request->validate([
            'endDate'                      => ['required', 'date'],
            'items'                        => ['required', 'array', 'min:1'],
            'items.*.chartOfHeadId'        => ['required', 'integer', 'min:1'],
            'items.*.ledgerRunningBalance' => ['required', 'numeric'],
        ]);

        /*
    |--------------------------------------------------------------------------
    | Start Date পুরোনো হতে পারবে, কিন্তু End Date আজকের date হতে হবে
    |--------------------------------------------------------------------------
    */
        if ($data['endDate'] !== now()->toDateString()) {
            return response()->json([
                'message' => 'Sync করার জন্য End Date আজকের date হতে হবে.',
            ], 422);
        }

        $updated = 0;

        DB::transaction(function () use ($data, &$updated) {
            foreach ($data['items'] as $item) {
                $balance = round(
                    (float) $item['ledgerRunningBalance'],
                    2
                );

                $updated += AccountLedgerName::query()
                    ->where('id', $item['chartOfHeadId'])
                    ->where('partyType', 'D')
                    ->update([
                        'current_balance' => $balance,
                    ]);
            }
        });

        return response()->json([
            'message' => "{$updated} dealer balance synced successfully.",
            'updated' => $updated,
        ]);
    }

    ////
    public function productWiseSaleDetails(
        Request $request,
        FeedDealerCommissionSummaryService $service
    ) {
        $validator = Validator::make($request->all(), [
            'dealerId' => ['required', 'integer', 'min:1'],
            'startDate' => ['nullable', 'date_format:Y-m-d'],
            'endDate' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:startDate',
            ],
            'categoryId' => ['nullable', 'integer', 'min:1'],
            'depotId' => ['nullable'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $startDate = $request->query('startDate');
        $endDate = $request->query('endDate');
        $dealerId = (int) $request->query('dealerId');
        $categoryId = (int) $request->query('categoryId', 5);

        $rawDepots = $request->query('depotId', []);

        $depotIds = collect(
            is_array($rawDepots)
                ? $rawDepots
                : explode(',', (string) $rawDepots)
        )
            ->flatMap(fn($v) => explode(',', (string) $v))
            ->map(fn($v) => trim($v))
            ->filter(fn($v) => ctype_digit($v) && (int) $v > 0)
            ->map(fn($v) => (int) $v)
            ->unique()
            ->values()
            ->all();

        $result = $service->getProductWiseSalesDetails(
            $startDate,
            $endDate,
            $dealerId,
            $depotIds,
            $categoryId
        );

        return response()->json([
            'message' => 'Product-wise sale details fetched successfully',
            'filters' => [
                'dealerId' => $dealerId,
                'startDate' => $startDate,
                'endDate' => $endDate,
                'categoryId' => $categoryId,
                'depotId' => $depotIds,
            ],
            'totals' => $result['totals'],
            'data' => $result['rows'],
        ], 200);
    }
    ////
}
