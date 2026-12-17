<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Models\AccountLedgerName;
use App\Models\Dealer;
use App\Services\Reports\CullBirdDealerSaleReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CullBirdDealerSaleReportController extends Controller
{
    public function index(Request $request, CullBirdDealerSaleReportService $service)
    {
        $startDate = $this->normalizeDate($request->query('startDate'));
        $endDate = $this->normalizeDate($request->query('endDate'));

        $dealerRaw = $request->query('dealerId', $request->query('dealerIds'));
        $depotRaw = $request->query('depotId', $request->query('depotIds'));
        $zoneRaw = $request->query('zoneId', $request->query('zoneIds'));

        $dealerIds = $this->normalizeIdArray($dealerRaw);
        $depotIds = $this->normalizeIdArray($depotRaw);
        $zoneIds = $this->normalizeIdArray($zoneRaw);

        $requestedDealerIds = $dealerIds;
        $queryDealerIds = $dealerIds;

        $input = [
            'startDate' => $startDate,
            'endDate' => $endDate,
            'dealerIds' => $dealerIds,
            'depotIds' => $depotIds,
            'zoneIds' => $zoneIds,
        ];

        $validator = Validator::make($input, [
            'startDate' => ['nullable', 'date'],
            'endDate' => ['nullable', 'date', 'after_or_equal:startDate'],
            'dealerIds' => ['array'],
            'dealerIds.*' => ['integer', 'min:1'],
            'depotIds' => ['array'],
            'depotIds.*' => ['integer', 'min:1'],
            'zoneIds' => ['array'],
            'zoneIds.*' => ['integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        if (!empty($zoneIds)) {
            $zoneDealerIds = Dealer::query()
                ->whereIn('zoneId', $zoneIds)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            $queryDealerIds = !empty($requestedDealerIds)
                ? array_values(array_intersect($requestedDealerIds, $zoneDealerIds))
                : $zoneDealerIds;

            if (empty($queryDealerIds)) {
                $queryDealerIds = [-1];
            }
        }

        $result = $service->getSummary(
            $startDate,
            $endDate,
            $queryDealerIds,
            $depotIds
        );

        return response()->json([
            'message' => 'Cull Bird dealer sale report fetched successfully',
            'filters' => [
                'startDate' => $startDate,
                'endDate' => $endDate,
                'dealerId' => !empty($requestedDealerIds) ? $requestedDealerIds : 'all',
                'depotId' => !empty($depotIds) ? $depotIds : 'all',
                'zoneId' => !empty($zoneIds) ? $zoneIds : 'all',
                'categoryId' => 3,
                'companyId' => [3, 7],
            ],
            'totals' => $result['totals'] ?? [],
            'data' => $result['rows'] ?? [],
        ], 200);
    }

    public function syncBalances(Request $request)
    {
        $data = $request->validate([
            'endDate' => ['required', 'date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.chartOfHeadId' => ['required', 'integer', 'min:1'],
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
                        'current_balance' => round((float) $item['ledgerRunningBalance'], 2),
                    ]);
            }
        });

        return response()->json([
            'message' => "{$updated} cull bird dealer balance synced successfully.",
            'updated' => $updated,
        ]);
    }

    private function normalizeDate($value): ?string
    {
        if ($value === null) return null;
        $value = trim((string) $value);
        return $value === '' ? null : $value;
    }

    private function normalizeIdArray($value): array
    {
        if ($value === null) return [];

        $items = is_array($value) ? $value : explode(',', (string) $value);
        $flat = [];

        array_walk_recursive($items, function ($item) use (&$flat) {
            $flat[] = $item;
        });

        $ids = [];

        foreach ($flat as $raw) {
            $value = strtolower(trim((string) $raw));

            if (
                $value === '' ||
                $value === 'all' ||
                $value === 'null' ||
                $value === 'undefined' ||
                $value === '0'
            ) {
                continue;
            }

            if (filter_var($value, FILTER_VALIDATE_INT) === false) {
                continue;
            }

            $id = (int) $value;
            if ($id > 0) $ids[] = $id;
        }

        return array_values(array_unique($ids));
    }
}
