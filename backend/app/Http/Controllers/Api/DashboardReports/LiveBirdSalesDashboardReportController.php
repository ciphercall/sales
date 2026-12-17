<?php

namespace App\Http\Controllers\Api\DashboardReports;

use App\Http\Controllers\Controller;
use App\Services\DashboardReports\LiveBirdSalesDashboardReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class LiveBirdSalesDashboardReportController extends Controller
{
    public function index(Request $request, LiveBirdSalesDashboardReportService $service)
    {
        $validator = Validator::make($request->all(), [
            'start_date'       => ['nullable', 'date'],
            'end_date'         => ['nullable', 'date', 'after_or_equal:start_date'],

            'startDate'        => ['nullable', 'date'],
            'endDate'          => ['nullable', 'date'],

            'sectorId'         => ['nullable'],
            'sectorIds'        => ['nullable'],

            'salesPointId'     => ['nullable'],
            'salesPointIds'    => ['nullable'],

            'dealerId'         => ['nullable'],
            'dealerIds'        => ['nullable'],

            'productId'        => ['nullable'],
            'productIds'       => ['nullable'],

            'companyId'        => ['nullable'],
            'companyIds'       => ['nullable'],

            'saleCategoryId'   => ['nullable'],
            'saleCategoryIds'  => ['nullable'],

            'categoryId'       => ['nullable'],
            'categoryIds'      => ['nullable'],

            'subCategoryId'    => ['nullable'],
            'subCategoryIds'   => ['nullable'],

            'childCategoryId'  => ['nullable'],
            'childCategoryIds' => ['nullable'],

            'invoiceType'      => ['nullable'],
            'invoice_type'     => ['nullable'],

            'paymentFor'       => ['nullable'],
            'payment_for'      => ['nullable'],
            'filterPaymentFor' => ['nullable'],

            'groupBy'          => ['nullable', 'string'],
            'withBreakdowns'   => ['nullable'],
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
            'message' => 'Live Bird Sales Dashboard Report loaded successfully',
            'data'    => [
                $data
            ],
        ]);
    }
}
