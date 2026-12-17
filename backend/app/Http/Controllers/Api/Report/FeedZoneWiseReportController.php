<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Services\Reports\FeedZoneWiseReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class FeedZoneWiseReportController extends Controller
{
    public function index(Request $request, FeedZoneWiseReportService $service): JsonResponse
    {
        $input = [
            'startDate' => $request->query('startDate'),
            'endDate' => $request->query('endDate'),
            'zoneId' => $this->singleId($request->query('zoneId', 'all')),
            'dealerId' => $this->singleId($request->query('dealerId', 'all')),
        ];

        $validator = Validator::make($input, [
            'startDate' => ['required', 'date_format:Y-m-d'],
            'endDate' => ['required', 'date_format:Y-m-d', 'after_or_equal:startDate'],
            'zoneId' => ['nullable', 'integer', 'min:1'],
            'dealerId' => ['nullable', 'integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation failed', 'errors' => $validator->errors()], 422);
        }

        return response()->json([
            'message' => 'Zone wise feed report fetched successfully',
            ...$service->getReport($input['startDate'], $input['endDate'], $input['zoneId'], $input['dealerId']),
        ]);
    }

    private function singleId(mixed $value): ?int
    {
        if ($value === null || $value === '' || strtolower((string) $value) === 'all') {
            return null;
        }
        // Let the validator reject malformed IDs rather than silently widening the report to All.
        return filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: -1;
    }
}