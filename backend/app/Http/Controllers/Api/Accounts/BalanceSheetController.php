<?php

namespace App\Http\Controllers\Api\Accounts;

use App\Http\Controllers\Controller;
use App\Http\Requests\Accounts\BalanceSheetRequest;
use App\Services\Accounts\BalanceSheetService;
use Illuminate\Http\JsonResponse;
use Throwable;

class BalanceSheetController extends Controller
{
    public function __construct(
        private readonly BalanceSheetService $balanceSheetService
    ) {
    }

    public function index(
        BalanceSheetRequest $request
    ): JsonResponse {
        try {
            $result = $this->balanceSheetService
                ->generate(
                    $request->validated()
                );

            return response()->json([
                'success' => true,

                'message' =>
                    'Balance sheet generated successfully.',

                'data' => $result,
            ]);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to generate balance sheet.', 500);
        }
    }
}