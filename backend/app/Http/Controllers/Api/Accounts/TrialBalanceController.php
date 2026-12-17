<?php

namespace App\Http\Controllers\Api\Accounts;

use App\Http\Controllers\Controller;
use App\Http\Requests\Accounts\TrialBalanceRequest;
use App\Services\Accounts\TrialBalanceService;
use Illuminate\Http\JsonResponse;
use Throwable;

class TrialBalanceController extends Controller
{
    public function __construct(
        private readonly TrialBalanceService $trialBalanceService
    ) {
    }

    public function index(
        TrialBalanceRequest $request
    ): JsonResponse {
        try {
            $result = $this->trialBalanceService
                ->generate($request->validated());

            return response()->json([
                'success' => true,
                'message' =>
                    'Trial balance generated successfully.',
                'data' => $result,
            ]);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to generate trial balance.', 500);
        }
    }
}
