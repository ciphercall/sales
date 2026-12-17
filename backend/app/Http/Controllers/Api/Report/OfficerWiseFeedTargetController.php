<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Services\Reports\OfficerWiseFeedTargetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OfficerWiseFeedTargetController extends Controller
{
    public function index(Request $request, OfficerWiseFeedTargetService $service): JsonResponse
    {
        $input = $request->validate([
            'year' => ['required', 'integer', 'between:2020,2100'],
            'companyId' => ['nullable', 'integer', 'min:1'],
            'zoneId' => ['nullable', 'integer', 'min:1'],
            'employeeId' => ['nullable', 'integer', 'min:1'],
            'throughMonth' => ['nullable', 'integer', 'between:1,12'],
        ]);

        return response()->json([
            'success' => true,
            'data' => $service->generate(
                (int) $input['year'],
                (int) ($input['companyId'] ?? 2),
                isset($input['zoneId']) ? (int) $input['zoneId'] : null,
                isset($input['employeeId']) ? (int) $input['employeeId'] : null,
                (int) ($input['throughMonth'] ?? 12),
            ),
        ]);
    }
}
