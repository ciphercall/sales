<?php

namespace App\Http\Controllers\Api\DashboardReports;

use App\Http\Controllers\Controller;
use App\Services\DashboardReports\EggSalesDashboardReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EggSalesDashboardReportController extends Controller
{
    public function index(Request $request, EggSalesDashboardReportService $service)
    {
        $validator = Validator::make($request->all(), [
            'start_date'      => ['nullable', 'date'],
            'end_date'        => ['nullable', 'date', 'after_or_equal:start_date'],

            'sectorId'        => ['nullable'],
            'sectorIds'       => ['nullable'],

            'salesPointId'    => ['nullable'],
            'salesPointIds'   => ['nullable'],

            'dealerId'        => ['nullable'],
            'dealerIds'       => ['nullable'],

            'productId'       => ['nullable'],
            'productIds'      => ['nullable'],

            'companyId'       => ['nullable'],
            'companyIds'      => ['nullable'],

            'saleCategoryId'  => ['nullable'],
            'saleCategoryIds' => ['nullable'],

            'invoiceType'     => ['nullable'],
            'paymentFor'      => ['nullable'],

            'groupBy'         => ['nullable', 'string'],
            'withBreakdowns'  => ['nullable'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'status'  => 'error',
                'message' => 'Validation failed',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $service->index($validator->validated());

        return response()->json([
            'success' => true,
            'status'  => 'success',
            'message' => 'Egg Sales Dashboard Report loaded successfully',
            'data'    => [
                $data
            ],
        ]);
    }
}
