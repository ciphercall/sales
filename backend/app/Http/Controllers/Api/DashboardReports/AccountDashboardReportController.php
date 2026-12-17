<?php

namespace App\Http\Controllers\Api\DashboardReports;

use App\Http\Controllers\Controller;
use App\Services\DashboardReports\AccountDashboardReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountDashboardReportController extends Controller
{
    public function index(Request $request, AccountDashboardReportService $service): JsonResponse
    {
        try {
            $data = $service->index($request->all());

            return response()->json([
                'success' => true,
                'status'  => 'success',
                'message' => 'Account dashboard report loaded successfully',
                'data'    => [$data],
            ]);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }
}