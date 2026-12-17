<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Services\Feed\PublicFeedPosService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PublicFeedPosController extends Controller
{
    public function __construct(private PublicFeedPosService $service)
    {
    }

    public function sectors(): JsonResponse
    {
        return response()->json([
            'message' => 'Feed sales points retrieved successfully.',
            'data' => $this->service->sectors(),
        ]);
    }

    public function categories(): JsonResponse
    {
        return response()->json([
            'message' => 'Feed categories retrieved successfully.',
            'data' => $this->service->categories(),
        ]);
    }

    public function orders(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'sector' => ['nullable', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:150'],
            'categoryId' => ['nullable', 'integer'],
            'subCategoryId' => ['nullable', 'integer'],
            'childCategoryId' => ['nullable', 'integer'],
            'startDate' => ['nullable', 'date'],
            'endDate' => ['nullable', 'date'],
            'page' => ['nullable', 'integer', 'min:1'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $validator->after(function ($validator) use ($request) {
            $start = $request->query('startDate');
            $end = $request->query('endDate');

            if ($start && $end && strtotime((string) $end) < strtotime((string) $start)) {
                $validator->errors()->add('endDate', 'The end date must be after or equal to the start date.');
            }
        });

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $result = $this->service->orders($validator->validated());

        return response()->json([
            'message' => 'Approved feed orders retrieved successfully.',
            'data' => $result['data'],
            'meta' => $result['meta'],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $order = $this->service->order($id);

        if (! $order) {
            return response()->json([
                'message' => 'Approved feed order not found.',
            ], 404);
        }

        return response()->json([
            'message' => 'Approved feed order retrieved successfully.',
            'data' => $order,
        ]);
    }
}
