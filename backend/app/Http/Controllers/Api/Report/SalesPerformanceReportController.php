<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Http\Requests\Report\SalesPerformanceRequest;
use App\Services\Reports\SalesPerformanceReportService;
use Illuminate\Http\JsonResponse;

class SalesPerformanceReportController extends Controller
{
    public function __construct(
        protected SalesPerformanceReportService $reportService
    ) {}

    public function summary00(SalesPerformanceRequest $request): JsonResponse
    {
        $filters = $request->filters();
        $data = $this->reportService->build($filters);

        return response()->json([
            'status' => true,
            'message' => 'Sales performance report generated.',
            'data' => $data,
        ]);
    }

    public function summary(SalesPerformanceRequest $request): JsonResponse
    {
        try {
            $filters = $request->filters(); // start,end,types,categoryId/categoryIds,group_by
            $data = $this->reportService->build($filters);

            return response()->json([
                'status' => true,
                'message' => 'Sales performance report generated.',
                'data' => $data,
            ], 200);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to generate report.', 500);
        }
    }

    //  API - Egg only
    public function egg(SalesPerformanceRequest $request): JsonResponse
    {
        $filters = $request->filters();
        $filters['types'] = ['egg'];

        return response()->json([
            'status' => true,
            'message' => 'Egg report generated.',
            'data' => $this->reportService->build($filters),
        ]);
    }

    //  API - Feed only
    public function feed(SalesPerformanceRequest $request): JsonResponse
    {
        $filters = $request->filters();
        $filters['types'] = ['feed'];

        return response()->json([
            'status' => true,
            'message' => 'Feed report generated.',
            'data' => $this->reportService->build($filters),
        ]);
    }

    //  API - Chicks only
    public function chicks(SalesPerformanceRequest $request): JsonResponse
    {
        $filters = $request->filters();
        $filters['types'] = ['chicks'];

        return response()->json([
            'status' => true,
            'message' => 'Chicks report generated.',
            'data' => $this->reportService->build($filters),
        ]);
    }
}