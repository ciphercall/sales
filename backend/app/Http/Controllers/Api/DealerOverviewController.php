<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Dealer\DealerOverviewService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class DealerOverviewController extends Controller
{
    public function __construct(
        private DealerOverviewService $dealerOverviewService
    ) {
    }

    public function show(
        Request $request,
        int $dealerId
    ): JsonResponse {
        /*
        |--------------------------------------------------------------------------
        | Alias Support
        |--------------------------------------------------------------------------
        | fromDate / toDate
        | from_date / to_date
        |--------------------------------------------------------------------------
        */
        $request->merge([
            'fromDate' => $request->input(
                'fromDate',
                $request->input('from_date')
            ),

            'toDate' => $request->input(
                'toDate',
                $request->input('to_date')
            ),

            'type' => strtolower(
                trim(
                    (string) $request->input(
                        'type',
                        ''
                    )
                )
            ) ?: null,
        ]);

        $validated = $request->validate([
            'fromDate' => [
                'nullable',
                'date_format:Y-m-d',
            ],

            'toDate' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:fromDate',
            ],

            'type' => [
                'nullable',
                'in:feed,chicks,egg,fertilizer,live_bird,cull_bird,all',
            ],
        ]);

        try {
            $data = $this
                ->dealerOverviewService
                ->getOverview(
                    dealerId: $dealerId,

                    fromDate:
                        $validated['fromDate']
                        ?? null,

                    toDate:
                        $validated['toDate']
                        ?? null,

                    requestedType:
                        $validated['type']
                        ?? null
                );

            return response()->json([
                'success' => true,

                'message' =>
                    'Dealer overview retrieved successfully.',

                'data' => $data,
            ], 200);

        } catch (ValidationException $e) {
            throw $e;

        } catch (ModelNotFoundException $e) {
            return response()->json([
                'success' => false,

                'message' =>
                    'Dealer or dealer ledger not found.',

                'data' => null,
            ], 404);

        } catch (Throwable $e) {
            Log::error(
                'Dealer overview loading failed',
                [
                    'dealer_id' => $dealerId,

                    'from_date' =>
                        $validated['fromDate']
                        ?? null,

                    'to_date' =>
                        $validated['toDate']
                        ?? null,

                    'type' =>
                        $validated['type']
                        ?? null,

                    'error' =>
                        $e->getMessage(),

                    'file' =>
                        $e->getFile(),

                    'line' =>
                        $e->getLine(),
                ]
            );

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Unable to load dealer overview.', 500);
        }
    }
}