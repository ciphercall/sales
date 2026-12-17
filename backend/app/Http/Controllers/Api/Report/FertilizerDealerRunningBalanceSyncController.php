<?php

namespace App\Http\Controllers\Api\Report;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use App\Services\Reports\FertilizerDealerRunningBalanceSyncService;

class FertilizerDealerRunningBalanceSyncController extends Controller
{
    public function sync(Request $request, FertilizerDealerRunningBalanceSyncService $service)
    {
        $startDate = $this->normalizeDate($request->input('startDate'));
        $endDate   = $this->normalizeDate($request->input('endDate'));

        $dealerRaw = $request->input('dealerId', $request->input('dealerIds'));
        $depotRaw  = $request->input('depotId', $request->input('depotIds'));

        $dealerIds = $this->normalizeIdArray($dealerRaw);
        $depotIds  = $this->normalizeIdArray($depotRaw);

        $input = [
            'startDate' => $startDate,
            'endDate'   => $endDate,
            'dealerIds' => $dealerIds,
            'depotIds'  => $depotIds,
        ];

        $validator = Validator::make($input, [
            'startDate'   => ['nullable', 'date'],
            'endDate'     => ['nullable', 'date', 'after_or_equal:startDate'],
            'dealerIds'   => ['array'],
            'dealerIds.*' => ['integer', 'min:1'],
            'depotIds'    => ['array'],
            'depotIds.*'  => ['integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $result = $service->sync(
            $startDate,
            $endDate,
            $dealerIds,
            $depotIds
        );

        return response()->json([
            'message' => 'Fertilizer dealer running balance synced successfully',
            'filters' => [
                'startDate' => $startDate,
                'endDate'   => $endDate,
                'dealerId'  => !empty($dealerIds) ? $dealerIds : 'all',
                'depotId'   => !empty($depotIds) ? $depotIds : 'all',
            ],
            'summary' => [
                'totalRows'    => $result['totalRows'],
                'eligibleRows' => $result['eligibleRows'],
                'changeCount'  => $result['changeCount'],
                'updatedCount' => $result['updatedCount'],
                'sameCount'    => $result['sameCount'],
                'skippedCount' => $result['skippedCount'],
            ],
            'data' => $result['updatedRows'],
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
            if ($n > 0) {
                $ids[] = $n;
            }
        }

        return array_values(array_unique($ids));
    }
}
