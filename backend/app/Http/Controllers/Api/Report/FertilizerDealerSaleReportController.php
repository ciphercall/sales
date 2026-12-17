<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Services\Reports\FertilizerDealerSaleReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Models\AccountLedgerName;
use App\Models\Dealer;
use Illuminate\Support\Facades\DB;
class FertilizerDealerSaleReportController extends Controller
{
    public function index(Request $request, FertilizerDealerSaleReportService $service)
    {
        $startDate = $this->normalizeDate($request->query('startDate'));
        $endDate   = $this->normalizeDate($request->query('endDate'));

        $dealerRaw = $request->query('dealerId', $request->query('dealerIds'));
        $depotRaw  = $request->query('depotId', $request->query('depotIds'));
        $zoneRaw = $request->query('zoneId', $request->query('zoneIds'));

        $dealerIds = $this->normalizeIdArray($dealerRaw);
        $depotIds  = $this->normalizeIdArray($depotRaw);
        $zoneIds = $this->normalizeIdArray($zoneRaw);
        $requestedDealerIds = $dealerIds;
        $queryDealerIds = $dealerIds;

        $input = [
            'startDate' => $startDate,
            'endDate'   => $endDate,
            'dealerIds' => $dealerIds,
            'depotIds'  => $depotIds,
            'zoneIds' => $zoneIds,
        ];

        $validator = Validator::make($input, [
            'startDate'   => ['nullable', 'date'],
            'endDate'     => ['nullable', 'date', 'after_or_equal:startDate'],
            'dealerIds'   => ['array'],
            'dealerIds.*' => ['integer', 'min:1'],
            'depotIds'    => ['array'],
            'depotIds.*'  => ['integer', 'min:1'],
            'zoneIds'   => ['array'],
            'zoneIds.*' => ['integer', 'min:1'],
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
                ->map(fn ($id) => (int) $id)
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
            $depotIds
        );

        return response()->json([
            'message' => 'Fertilizer dealer sale report fetched successfully',
            'filters' => [
                'startDate' => $startDate,
                'endDate'   => $endDate,
                //'dealerId'  => !empty($dealerIds) ? $dealerIds : 'all',
                'dealerId' => !empty($requestedDealerIds)
                ? $requestedDealerIds
               : 'all',
                'depotId'   => !empty($depotIds) ? $depotIds : 'all',
                'zoneId' => !empty($zoneIds) ? $zoneIds : 'all',
            ],
            'totals' => $result['totals'] ?? [],
            'data'   => $result['rows'] ?? [],
        ], 200);
    }

    private function normalizeDate($value): ?string
    {
        if ($value === null) return null;
        $s = trim((string) $value);
        return $s === '' ? null : $s;
    }

    private function normalizeIdArray($value): array
    {
        if ($value === null) return [];

        $items = is_array($value) ? $value : explode(',', (string) $value);

        $flat = [];
        array_walk_recursive($items, function ($v) use (&$flat) {
            $flat[] = $v;
        });

        $ids = [];
        foreach ($flat as $raw) {
            $s = strtolower(trim((string) $raw));
            if ($s === '' || $s === 'all' || $s === 'null' || $s === 'undefined' || $s === '0') {
                continue;
            }

            if (filter_var($s, FILTER_VALIDATE_INT) === false) {
                continue;
            }

            $n = (int) $s;
            if ($n > 0) $ids[] = $n;
        }

        return array_values(array_unique($ids));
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

    if ($data['endDate'] !== now()->toDateString()) {
        return response()->json([
            'message' => 'Sync করার জন্য End Date আজকের date হতে হবে.',
        ], 422);
    }

    $updated = 0;

    DB::transaction(function () use ($data, &$updated) {
        foreach ($data['items'] as $item) {
            $updated += AccountLedgerName::query()
                ->where('id', $item['chartOfHeadId'])
                ->where('partyType', 'D')
                ->update([
                    'current_balance' => round(
                        (float) $item['ledgerRunningBalance'],
                        2
                    ),
                ]);
        }
    });

    return response()->json([
        'message' => "{$updated} fertilizer dealer balance synced successfully.",
        'updated' => $updated,
    ]);
   }

}