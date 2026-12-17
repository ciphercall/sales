<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Services\Reports\OfficerWiseFeedSalesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class OfficerWiseFeedSalesController extends Controller
{
    // public function index00000000000000000000(
    //     Request $request,
    //     OfficerWiseFeedSalesService $service
    // ): JsonResponse {

    //     $input = $request->validate([
    //         'year' => ['required', 'integer', 'between:2020,2100'],
    //         'companyId' => ['nullable', 'integer', 'min:1'],
    //         'zoneId' => ['nullable', 'integer', 'min:1'],
    //         'employeeId' => ['nullable', 'integer', 'min:1'],
    //         'throughMonth' => ['nullable', 'integer', 'between:1,12'],
    //     ]);

    //     return response()->json([
    //         'success' => true,
    //         'data' => $service->generate(
    //             (int) $input['year'],
    //             (int) ($input['companyId'] ?? 2),
    //             isset($input['zoneId'])
    //                 ? (int) $input['zoneId'] : null,
    //             isset($input['employeeId'])
    //                 ? (int) $input['employeeId'] : null,
    //             (int) ($input['throughMonth'] ?? 12)
    //         ),
    //     ]);
    // }

    public function index(Request $request, OfficerWiseFeedSalesService $service): JsonResponse
    {
        $input = $request->validate([
            'year' => ['required', 'integer', 'between:2020,2100'],
            'companyId' => ['nullable', 'integer', 'min:1'],
            'zoneId' => ['nullable', 'integer', 'min:1'],
            'employeeId' => ['nullable', 'integer', 'min:1'],
            'fromMonth' => ['nullable', 'integer', 'between:1,12'],
            'throughMonth' => ['nullable', 'integer', 'between:1,12'],
        ]);

        $fromMonth = (int) ($input['fromMonth'] ?? 1);
        $throughMonth = (int) ($input['throughMonth'] ?? 12);
        if ($fromMonth > $throughMonth) {
            throw ValidationException::withMessages([
                'fromMonth' => ['From Month must not exceed To Month.'],
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => $service->generate(
                (int) $input['year'],
                (int) ($input['companyId'] ?? 2),
                isset($input['zoneId']) ? (int) $input['zoneId'] : null,
                isset($input['employeeId']) ? (int) $input['employeeId'] : null,
                $throughMonth,
                $fromMonth
            ),
        ]);
    }
}
