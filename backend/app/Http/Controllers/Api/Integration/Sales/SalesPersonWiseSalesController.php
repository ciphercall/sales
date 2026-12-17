<?php

namespace App\Http\Controllers\Api\Integration\Sales;

use App\Http\Controllers\Controller;
use App\Http\Requests\Integration\Sales\SalesPersonWiseSalesRequest;
use App\Services\Integration\Sales\SalesPersonWiseSalesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Throwable;

class SalesPersonWiseSalesController extends Controller
{
    public function __construct(
        private readonly SalesPersonWiseSalesService $service
    ) {
    }

    public function show(
        SalesPersonWiseSalesRequest $request,
        int $salesPersonId
    ): JsonResponse {
        try {
            $data = $this->service->getSalesPersonData(
                salesPersonId: $salesPersonId,
                filters: $request->validated()
            );

            return response()->json([
                // Kept first for the mobile-app response format.
                'data' => $data,
                'success' => true,
                'message' => 'Sales person wise sales data loaded successfully.',
            ]);
        } catch (ValidationException $exception) {
            return response()->json([
                'data' => null,
                'success' => false,
                'message' => 'Invalid sales person or filter data.',
                'errors' => $exception->errors(),
            ], 422);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Sales person wise sales data failed.', 500);
        }
    }

    public function store(
        SalesPersonWiseSalesRequest $request
    ): JsonResponse {
        try {
            $validated = $request->validated();

            $data = $this->service->storeSalesPersonOrder(
                salesPersonId: (int) $validated['salesPersonId'],
                module: $validated['module'],
                payload: $validated
            );

            return response()->json([
                'data' => $data,
                'success' => true,
                'message' =>
                    'Sales person order created successfully.',
            ], 201);

        } catch (ValidationException $exception) {
            return response()->json([
                'data' => null,
                'success' => false,
                'message' =>
                    'Invalid sales order information.',
                'errors' => $exception->errors(),
            ], 422);

        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Sales person order creation failed.', 500);
        }
    }
}
