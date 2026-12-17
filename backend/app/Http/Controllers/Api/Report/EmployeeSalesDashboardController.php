<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use App\Services\Reports\EmployeeSalesDashboardService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmployeeSalesDashboardController extends Controller
{
    public function __construct(
        private readonly EmployeeSalesDashboardService $service
    ) {
    }

    public function index(Request $request)
    {
        /*
         |--------------------------------------------------------------------------
         | Multi-select query parameter normalization
         |--------------------------------------------------------------------------
         */

        $this->normalizeMultiFields($request, [
            'employeeIds',
            'zoneIds',
            'dealerIds',
            'dealerTypes',
        ]);

        $request->merge([
            'fromDate' => $request->input(
                'fromDate',
                Carbon::now()->startOfYear()->format('Y-m-d')
            ),

            'toDate' => $request->input(
                'toDate',
                Carbon::now()->format('Y-m-d')
            ),
        ]);

        $validated = $request->validate([

            'employeeIds' => [
                'nullable',
                'array',
            ],

            'employeeIds.*' => [
                'integer',
                'min:1',
            ],

            'zoneIds' => [
                'nullable',
                'array',
            ],

            'zoneIds.*' => [
                'integer',
                'min:1',
            ],

            'dealerIds' => [
                'nullable',
                'array',
            ],

            'dealerIds.*' => [
                'integer',
                'min:1',
            ],

            'dealerTypes' => [
                'nullable',
                'array',
            ],

            'dealerTypes.*' => [
                'string',
                Rule::in([
                    'feed',
                    'chicks',
                    'egg',
                    'fertilizer',
                    'live_bird',
                    'cull_bird',
                ]),
            ],

            'fromDate' => [
                'required',
                'date_format:Y-m-d',
            ],

            'toDate' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:fromDate',
            ],

            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],

            'perPage' => [
                'nullable',
                'integer',
                'min:1',
                'max:100',
            ],
        ]);

        $validated['page'] = (int) (
            $validated['page'] ?? 1
        );

        $validated['perPage'] = (int) (
            $validated['perPage'] ?? 25
        );

        return response()->json([
            'success' => true,

            'data' => $this->service->getDashboard(
                $validated
            ),
        ]);
    }

    private function normalizeMultiFields(
        Request $request,
        array $fields
    ): void {
        $normalized = [];

        foreach ($fields as $field) {
            $value = $request->input($field);

            if (
                $value === null ||
                $value === ''
            ) {
                $normalized[$field] = [];
                continue;
            }

            /*
             * Comma-separated value:
             *
             * employeeIds=27,19
             */
            if (is_string($value)) {
                $value = explode(',', $value);
            }

            if (!is_array($value)) {
                $value = [$value];
            }

            $value = array_map(
                function ($item) {
                    return is_string($item)
                        ? trim($item)
                        : $item;
                },
                $value
            );

            $value = array_filter(
                $value,
                function ($item) {
                    return $item !== null
                        && $item !== ''
                        && strtoupper(
                            (string) $item
                        ) !== 'ALL';
                }
            );

            $normalized[$field] = array_values(
                $value
            );
        }

        $request->merge($normalized);
    }
}