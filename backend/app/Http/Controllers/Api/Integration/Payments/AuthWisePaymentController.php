<?php

namespace App\Http\Controllers\Api\Integration\Payments;

use App\Http\Controllers\Controller;
use App\Http\Requests\Integration\Payments\AuthWisePaymentRequest;
use App\Models\BankList;
use App\Models\Dealer;
use App\Models\PaymentType;
use App\Models\Zone;
use App\Services\Integration\Payments\AuthWisePaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;
use Illuminate\Support\Facades\Validator;

class AuthWisePaymentController extends Controller
{
    public function __construct(
        private readonly AuthWisePaymentService $service
    ) {}

    public function show(
        AuthWisePaymentRequest $request,
        int $employeeId
    ): JsonResponse {
        try {
            $data = $this->service->getPaymentData(
                employeeId: $employeeId,
                filters: $request->validated()
            );

            return response()->json([
                'data' => $data,
                'success' => true,
                'message' => 'Employee-wise payment receive data loaded successfully.',
            ]);
        } catch (Throwable $exception) {
            report($exception);

            $statusCode = $exception instanceof ValidationException
                ? 422
                : 500;

            return response()->json([
                'data' => null,
                'success' => false,
                'message' => 'Employee-wise payment receive data failed.',
                'error' => config('app.debug')
                    ? $exception->getMessage()
                    : null,
            ], $statusCode);
        }
    }

    //store
    public function store(
        AuthWisePaymentRequest $request
    ): JsonResponse {
        try {
            $validated = $request->validated();

       // Only current date allowed (Bangladesh Time)
        $today = now('Asia/Dhaka')->toDateString();

        $validator = Validator::make($validated, [
            'payments.*.recDate' => [
                'required',
                'date_format:Y-m-d',
                'in:' . $today,
            ],
        ], [
            'payments.*.recDate.required' =>
                'Payment date is required.',
            'payments.*.recDate.date_format' =>
                'Payment date must be in YYYY-MM-DD format.',
            'payments.*.recDate.in' =>
                'Only current date is allowed. Backdate and future date are not allowed.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Payment date validation failed.',
                'errors' => $validator->errors(),
                'data' => null,
            ], 422);
        }
         // Existing logic unchanged
            $data = $this->service->storePaymentData(
                employeeId: (int) $validated['employeeId'],
                payments: $validated['payments']
            );

            return response()->json([
                'success' => true,
                'message' => 'Auth-wise payment created successfully.',
                'data' => $data,
            ], 201);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'Auth-wise payment creation failed.',
                'data' => null,
                'error' => config('app.debug')
                    ? $exception->getMessage()
                    : null,
            ], $exception instanceof ValidationException ? 422 : 500);
        }
    }


    // Bank with company,Employee,PaymentsType
    public function getPaymentSetupData(Request $request): JsonResponse
    {
        try {
            /*
        |--------------------------------------------------------------------------
        | 1. Active Company Bank List
        |--------------------------------------------------------------------------
        */

            $bankList = BankList::query()
                ->with([
                    'company:id,nameEn',
                ])
                ->where('status', 'active')
                ->select([
                    'id',
                    'bankName',
                    'shortName',
                    'companyId',
                ])
                ->orderBy('bankName')
                ->get()
                ->map(function ($bank) {
                    return [
                        'id' => $bank->id,
                        'bankName' => $bank->bankName,
                        'shortName' => $bank->shortName,

                        'company' => [
                            'id' => $bank->company?->id,
                            'nameEn' => $bank->company?->nameEn,
                        ],
                    ];
                })
                ->values();

            /*
        |--------------------------------------------------------------------------
        | 2. Employee List with Ledger Information
        |--------------------------------------------------------------------------
        */

            $employeeQuery = DB::table('sales_employees_flat as sef')
                ->leftJoin(
                    'account_ledger_name as aln',
                    function ($join) {
                        $join
                            ->on(
                                'aln.partyId',
                                '=',
                                'sef.employeeId'
                            )
                            ->where(
                                'aln.partyType',
                                '=',
                                'E'
                            )
                            ->whereNull(
                                'aln.deleted_at'
                            );
                    }
                )
                ->select([
                    'sef.id',
                    'sef.employeeId',
                    'sef.employeeName',
                    'sef.phone_number',
                    'sef.companyName',
                    'sef.sectorName',
                    'sef.departmentName',
                    'sef.designationName',
                    'sef.status',

                    DB::raw(
                        'COALESCE(
                        aln.current_balance,
                        0
                    ) AS current_balance'
                    ),

                    DB::raw(
                        'aln.id AS ledger_id'
                    ),

                    DB::raw(
                        'aln.name AS ledger_name'
                    ),

                    DB::raw(
                        'CASE
                        WHEN aln.id IS NOT NULL
                        THEN true
                        ELSE false
                    END AS has_ledger'
                    ),
                ]);


            ////
            // $employeeQuery = DB::table('users as u')
            //     ->leftJoin(
            //         'account_ledger_name as aln',
            //         function ($join) {
            //             $join
            //                 ->on(
            //                     'aln.partyId',
            //                     '=',
            //                     'u.employeeId'
            //                 )
            //                 ->where(
            //                     'aln.partyType',
            //                     '=',
            //                     'E'
            //                 )
            //                 ->whereNull(
            //                     'aln.deleted_at'
            //                 );
            //         }
            //     )

            //     // Only users having employeeId
            //     ->whereNotNull('u.employeeId')

            //     ->select([
            //         'u.id',
            //         'u.employeeId',

            //         DB::raw(
            //             'u.name AS "employeeName"'
            //         ),

            //         DB::raw(
            //             'COALESCE(
            //     aln.current_balance,
            //     0
            // ) AS current_balance'
            //         ),

            //         DB::raw(
            //             'aln.id AS ledger_id'
            //         ),

            //         DB::raw(
            //             'aln.name AS ledger_name'
            //         ),

            //         DB::raw(
            //             'CASE
            //     WHEN aln.id IS NOT NULL
            //     THEN true
            //     ELSE false
            // END AS has_ledger'
            //         ),
            //     ]);

            ////

            /*
        |--------------------------------------------------------------------------
        | Optional Employee Filter
        |--------------------------------------------------------------------------
        */

            if ($request->filled('employeeId')) {
                $employeeQuery->where(
                    'sef.employeeId',
                    (int) $request->employeeId
                );
            }

            $employeeList = $employeeQuery
                ->orderBy('sef.employeeName')
                ->get();


            ////
            // if ($request->filled('employeeId')) {
            //     $employeeQuery->where(
            //         'u.employeeId',
            //         (int) $request->employeeId
            //     );
            // }


            // $employeeList = $employeeQuery
            //     ->orderBy('u.name')
            //     ->get();
            ////



            /*
        |--------------------------------------------------------------------------
        | 3. Payment Type List
        |--------------------------------------------------------------------------
        */

            $paymentTypeList = PaymentType::query()
                ->select([
                    'id',
                    'name',
                ])
                ->orderBy('name')
                ->get();

            /*
        |--------------------------------------------------------------------------
        | Combined Response
        |--------------------------------------------------------------------------
        */

            return response()->json([
                'success' => true,

                'message' =>
                'Payment setup data loaded successfully.',

                'data' => [
                    'bankList' => $bankList,

                    'employeeList' => $employeeList,

                    'paymentTypeList' => $paymentTypeList,
                ],

                'meta' => [
                    'totalBanks' => $bankList->count(),

                    'totalEmployees' => $employeeList->count(),

                    'totalPaymentTypes' =>
                    $paymentTypeList->count(),
                ],
            ], 200);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load payment setup data.', 500);
        }
    }

    //All dealer list
    public function getAllDealerLists(Request $request): JsonResponse
    {
        try {

            /*
        |--------------------------------------------------------------------------
        | Zone List
        |--------------------------------------------------------------------------
        */

            $zoneList = Zone::select('id', 'zoneName')
                ->latest()
                ->get();

            /*
        |--------------------------------------------------------------------------
        | Egg Dealer List
        |--------------------------------------------------------------------------
        */

            $eggDealList = Dealer::where('status', 'active')
                ->where('dealerGroup', 'Egg')
                ->with('zone:id,zoneName')
                ->select(
                    'id',
                    'tradeName',
                    'dealerCode',
                    'contactPerson',
                    'phone',
                    'alterPhone',
                    'address',
                    'zoneId'
                )
                ->get();

            $eggDealList->transform(function ($dealer) {
                $dealer->zoneName = $dealer->zone->zoneName ?? null;
                unset($dealer->zoneId);

                return $dealer;
            });

            /*
        |--------------------------------------------------------------------------
        | Feed and Chicks Dealer List
        |--------------------------------------------------------------------------
        */

            $feedDealList = Dealer::where('status', 'active')
                ->whereIn(
                    'dealerGroup',
                    [
                        'Feed',
                        'Feed And Chicks',
                        'Chicks',
                    ]
                )
                ->with('zone:id,zoneName')
                ->select(
                    'id',
                    'tradeName',
                    'dealerCode',
                    'contactPerson',
                    'phone',
                    'alterPhone',
                    'address',
                    'addressBn',
                    'shippingAddress',
                    'zoneId'
                )
                ->get();

            $feedDealList->transform(function ($dealer) {
                $dealer->zoneName = $dealer->zone->zoneName ?? null;
                unset($dealer->zoneId);

                return $dealer;
            });

            /*
        |--------------------------------------------------------------------------
        | Fertilizer Dealer List
        |--------------------------------------------------------------------------
        */

            $fertilizerDealList = Dealer::where('status', 'active')
                ->whereIn(
                    'dealerGroup',
                    [
                        'Fertilizer',
                    ]
                )
                ->with('zone:id,zoneName')
                ->select(
                    'id',
                    'tradeName',
                    'dealerCode',
                    'contactPerson',
                    'phone',
                    'alterPhone',
                    'address',
                    'addressBn',
                    'shippingAddress',
                    'zoneId'
                )
                ->get();

            $fertilizerDealList->transform(function ($dealer) {
                $dealer->zoneName = $dealer->zone->zoneName ?? null;
                unset($dealer->zoneId);

                return $dealer;
            });

            /*
        |--------------------------------------------------------------------------
        | Live Bird / Cull Bird Dealer List
        |--------------------------------------------------------------------------
        */

            $categoryId = (int) (
                $request->categoryId
                ?? $request->saleCategoryId
                ?? 0
            );

            if ($categoryId === 2) {
                $dealerGroups = [
                    'Live Bird',
                ];
            } elseif ($categoryId === 3) {
                $dealerGroups = [
                    'Cull Bird',
                ];
            } else {
                $dealerGroups = [
                    'Live Bird',
                    'Cull Bird',
                ];
            }

            $liveBirdDealList = Dealer::where('status', 'active')
                ->whereIn(
                    'dealerGroup',
                    $dealerGroups
                )
                ->with('zone:id,zoneName')
                ->select(
                    'id',
                    'tradeName',
                    'dealerCode',
                    'contactPerson',
                    'phone',
                    'alterPhone',
                    'address',
                    'addressBn',
                    'shippingAddress',
                    'zoneId'
                )
                ->get();

            $liveBirdDealList->transform(function ($dealer) {
                $dealer->zoneName = $dealer->zone->zoneName ?? null;
                unset($dealer->zoneId);

                return $dealer;
            });

            /*
        |--------------------------------------------------------------------------
        | Wastage Dealer List
        |--------------------------------------------------------------------------
        */

            $wastageDealList = Dealer::where('status', 'active')
                ->whereIn(
                    'dealerGroup',
                    [
                        'Wastage',
                    ]
                )
                ->with('zone:id,zoneName')
                ->select(
                    'id',
                    'tradeName',
                    'dealerCode',
                    'contactPerson',
                    'phone',
                    'alterPhone',
                    'address',
                    'addressBn',
                    'shippingAddress',
                    'zoneId'
                )
                ->get();

            $wastageDealList->transform(function ($dealer) {
                $dealer->zoneName = $dealer->zone->zoneName ?? null;
                unset($dealer->zoneId);

                return $dealer;
            });

            /*
        |--------------------------------------------------------------------------
        | Combined Response
        |--------------------------------------------------------------------------
        */

            return response()->json([
                'success' => true,
                'message' => 'All dealer lists loaded successfully.',

                'data' => [
                    'zoneList' => $zoneList,
                    'eggDealList' => $eggDealList,
                    'feedDealList' => $feedDealList,
                    'fertilizerDealList' => $fertilizerDealList,
                    'liveBirdDealList' => $liveBirdDealList,
                    'wastageDealList' => $wastageDealList,
                ],

                'meta' => [
                    'totalZones' => $zoneList->count(),
                    'totalEggDealers' => $eggDealList->count(),
                    'totalFeedDealers' => $feedDealList->count(),
                    'totalFertilizerDealers' =>
                    $fertilizerDealList->count(),
                    'totalLiveBirdDealers' =>
                    $liveBirdDealList->count(),
                    'totalWastageDealers' =>
                    $wastageDealList->count(),

                    'liveBirdCategoryFilter' => $categoryId ?: null,
                ],
            ], 200);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load dealer lists.', 500);
        }
    }
}