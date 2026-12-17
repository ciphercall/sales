<?php

namespace App\Services\Integration\Payments;

use App\Models\PaymentReceiveInfo;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Models\TrImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class AuthWisePaymentService
{
    /**
     * App response modules.
     */
    private const MODULES = [
        'egg',
        'feed',
        'fertilizer',
        'chicks',
        'liveBird',
        'cullBird',
    ];

    /**
     * Optional exact paymentFor ID mapping.
     */
    private const PAYMENT_FOR_ID_MAP = [
        1 => 'feed',
        2 => 'chicks',
        3 => 'liveBird',
        4 => 'cullBird',
        5 => 'egg',
        7 => 'fertilizer',
    ];

    /**
     * Get payment_receive_infos data by authBy and date range.
     */
    public function getPaymentData(
        int $employeeId,
        array $filters
    ): array {

        // Employee only from sales_employees_flat
        $employee = $this->findEmployeeByEmployeeId(
            $employeeId
        );

        // authBy = sales_employees_flat.employeeId
        $sourceRows = $this->fetchPaymentRows(
            employeeId: (int) $employee->employeeId,
            filters: $filters
        );

        $normalizedRows = $this->normalizeRows(
            $sourceRows
        );

        $queryDuplicateGroups = $normalizedRows
            ->groupBy('id')
            ->filter(
                fn(Collection $group) =>
                $group->count() > 1
            );

        $uniqueRows = $normalizedRows
            ->unique('id')
            ->values()
            ->map(function (array $row) {

                $row['module'] =
                    $this->resolveModule($row);

                return $row;
            })
            ->values();

        /*
         * Attach latest Payment Receive image
         */
        $uniqueRows = $this->attachPaymentImages(
            $uniqueRows
        );

        $possibleBusinessDuplicates = $this
            ->findPossibleBusinessDuplicates(
                $uniqueRows
            );

        $moduleData = [];

        foreach (self::MODULES as $module) {
            $moduleData[$module] =
                $this->makeModuleData(
                    module: $module,
                    rows: $uniqueRows
                        ->where('module', $module)
                        ->values()
                );
        }

        $unclassified =
            $this->makeModuleData(
                module: 'unclassified',
                rows: $uniqueRows
                    ->where(
                        'module',
                        'unclassified'
                    )
                    ->values()
            );

        return [
            'employee' => [
                'id' =>
                (int) $employee->id,

                'employeeId' =>
                (int) $employee->employeeId,

                'employeeName' =>
                $employee->employeeName,
            ],

            'filters' => [
                'from_date' =>
                $filters['from_date'],

                'to_date' =>
                $filters['to_date'],

                'status_filter_applied' =>
                false,

                'status_scope' =>
                'all',
            ],

            'overall' =>
            $this->makeOverallSummary(
                rows: $uniqueRows,
                moduleData: $moduleData,
                unclassified: $unclassified
            ),

            'egg' =>
            $moduleData['egg'],

            'feed' =>
            $moduleData['feed'],

            'fertilizer' =>
            $moduleData['fertilizer'],

            'chicks' =>
            $moduleData['chicks'],

            'liveBird' =>
            $moduleData['liveBird'],

            'cullBird' =>
            $moduleData['cullBird'],

            'unclassified' =>
            $unclassified,

            'integrity' => [

                'source_row_count' =>
                $normalizedRows->count(),

                'unique_payment_count' =>
                $uniqueRows->count(),

                'query_duplicate_count' =>
                $normalizedRows->count()
                    - $uniqueRows->count(),

                'has_query_duplicates' =>
                $queryDuplicateGroups
                    ->isNotEmpty(),

                'query_duplicate_payment_ids' =>
                $queryDuplicateGroups
                    ->keys()
                    ->map(
                        fn($id) => (int) $id
                    )
                    ->values()
                    ->all(),

                'possible_business_duplicate_count' =>
                $possibleBusinessDuplicates
                    ->count(),

                'has_possible_business_duplicates' =>
                $possibleBusinessDuplicates
                    ->isNotEmpty(),

                'possible_business_duplicates' =>
                $possibleBusinessDuplicates
                    ->take(100)
                    ->values()
                    ->all(),

                'unclassified_payment_count' =>
                $unclassified['summary']['total_payments'],

                'unclassified_amount' =>
                $unclassified['summary']['total_amount'],
            ],
        ];
    }

    /**
     * Find employee only from sales_employees_flat.
     */
    private function findEmployeeByEmployeeId(
        int $employeeId
    ): object {

        if ($employeeId <= 0) {
            throw ValidationException::withMessages([
                'employeeId' =>
                'A valid employeeId is required.',
            ]);
        }

        $employee =
            DB::table('sales_employees_flat')
            ->select([
                'id',
                'employeeId',
                'employeeName',
            ])
            ->where(
                'employeeId',
                $employeeId
            )
            ->first();

        if (!$employee) {
            throw ValidationException::withMessages([
                'employeeId' =>
                'Sales employee was not found.',
            ]);
        }

        return $employee;
    }

    /**
     * Direct payment_receive_infos query.
     *
     * authBy stores sales_employees_flat.employeeId.
     */
    private function fetchPaymentRows(
        int $employeeId,
        array $filters
    ): Collection {

        return DB::table(
            'payment_receive_infos as pri'
        )

            ->leftJoin(
                'companies as company',
                'company.id',
                '=',
                'pri.companyId'
            )

            ->leftJoin(
                'dealers as dealer',
                'dealer.id',
                '=',
                'pri.chartOfHeadId'
            )

            ->leftJoin(
                'payment_types as payment_for',
                'payment_for.id',
                '=',
                'pri.paymentFor'
            )

            ->leftJoin(
                'bank_lists as bank',
                'bank.id',
                '=',
                'pri.paymentType'
            )

            /*
             * Existing createdBy logic same
             */
            ->leftJoin(
                'users as created_user',
                'created_user.id',
                '=',
                'pri.createdBy'
            )

            /*
             * Existing approvedBy logic same
             */
            ->leftJoin(
                'users as approved_user',
                'approved_user.id',
                '=',
                'pri.appBy'
            )

            /*
             * authBy is employeeId,
             * so get employee name from sales_employees_flat
             */
            ->leftJoin(
                'sales_employees_flat as authorized_employee',
                'authorized_employee.employeeId',
                '=',
                'pri.authBy'
            )

            ->selectRaw(
                'pri.id AS id'
            )

            ->selectRaw(
                'pri."voucherNo" AS voucher_no'
            )

            ->selectRaw(
                'pri."companyId" AS company_id'
            )

            ->selectRaw(
                'company."nameEn" AS company_name'
            )

            ->selectRaw(
                'pri."recType" AS receive_type'
            )

            ->selectRaw(
                'pri."chartOfHeadId" AS dealer_id'
            )

            ->selectRaw(
                'dealer."tradeName" AS dealer_name'
            )

            ->selectRaw(
                'COALESCE(
                    pri.amount,
                    0
                )::double precision AS amount'
            )

            ->selectRaw(
                'pri."recDate" AS receive_date'
            )

            ->selectRaw(
                'pri."paymentType" AS payment_type_id'
            )

            ->selectRaw(
                'bank."bankName" AS bank_name'
            )

            ->selectRaw(
                'bank."shortName" AS bank_short_name'
            )

            ->selectRaw(
                'bank."accountNo" AS bank_account_no'
            )

            ->selectRaw(
                'pri."paymentMode" AS payment_mode'
            )

            ->selectRaw(
                'pri."paymentFor" AS payment_for_id'
            )

            ->selectRaw(
                'payment_for.name AS payment_for_name'
            )

            ->selectRaw(
                'pri."invoiceType" AS invoice_type'
            )

            ->selectRaw(
                'pri."checkNo" AS check_no'
            )

            ->selectRaw(
                'pri."checkDate" AS check_date'
            )

            ->selectRaw(
                'pri."trxId" AS transaction_id'
            )

            ->selectRaw(
                'pri.ref AS reference'
            )

            ->selectRaw(
                'pri.status AS status'
            )

            ->selectRaw(
                'pri."createdBy" AS created_by'
            )

            ->selectRaw(
                'created_user.name AS created_by_name'
            )

            ->selectRaw(
                'pri."appBy" AS approved_by'
            )

            ->selectRaw(
                'approved_user.name AS approved_by_name'
            )

            ->selectRaw(
                'pri."authBy" AS auth_by'
            )

            ->selectRaw(
                'authorized_employee."employeeName"
                 AS auth_by_name'
            )

            ->selectRaw(
                'pri.note AS note'
            )

            ->selectRaw(
                'pri.created_at AS created_at'
            )

            ->selectRaw(
                'pri.updated_at AS updated_at'
            )

            /*
             * Direct employeeId match
             */
            ->where(
                'pri.authBy',
                $employeeId
            )

            ->whereDate(
                'pri.recDate',
                '>=',
                $filters['from_date']
            )

            ->whereDate(
                'pri.recDate',
                '<=',
                $filters['to_date']
            )

            ->whereNull(
                'pri.deleted_at'
            )

            ->orderByDesc(
                'pri.recDate'
            )

            ->orderByDesc(
                'pri.id'
            )

            ->get();
    }

    /**
     * Convert database rows to app-friendly structure.
     */
    private function normalizeRows(
        Collection $rows
    ): Collection {

        return $rows
            ->map(function ($row) {

                return [
                    'id' =>
                    (int) $row->id,

                    'voucher_no' =>
                    $row->voucher_no,

                    'receive_date' =>
                    $row->receive_date,

                    'receive_type' =>
                    $row->receive_type,

                    'amount' =>
                    $this->roundMoney(
                        $row->amount
                    ),

                    'status' =>
                    $row->status,

                    'company_id' =>
                    $row->company_id !== null
                        ? (int) $row->company_id
                        : null,

                    'company_name' =>
                    $row->company_name,

                    'dealer_id' =>
                    $row->dealer_id !== null
                        ? (int) $row->dealer_id
                        : null,

                    'dealer_name' =>
                    $row->dealer_name,

                    'payment_for_id' =>
                    $row->payment_for_id !== null
                        ? (int) $row->payment_for_id
                        : null,

                    'payment_for_name' =>
                    $row->payment_for_name,

                    'invoice_type' =>
                    $row->invoice_type,

                    'payment_mode' =>
                    $row->payment_mode,

                    'payment_type_id' =>
                    $row->payment_type_id !== null
                        ? (int) $row->payment_type_id
                        : null,

                    'bank_name' =>
                    $row->bank_name,

                    'bank_short_name' =>
                    $row->bank_short_name,

                    'bank_account_no' =>
                    $row->bank_account_no,

                    'check_no' =>
                    $row->check_no,

                    'check_date' =>
                    $row->check_date,

                    'transaction_id' =>
                    $row->transaction_id,

                    'reference' =>
                    $row->reference,

                    'created_by' =>
                    $row->created_by !== null
                        ? (int) $row->created_by
                        : null,

                    'created_by_name' =>
                    $row->created_by_name,

                    'approved_by' =>
                    $row->approved_by !== null
                        ? (int) $row->approved_by
                        : null,

                    'approved_by_name' =>
                    $row->approved_by_name,

                    'auth_by' =>
                    $row->auth_by !== null
                        ? (int) $row->auth_by
                        : null,

                    'auth_by_name' =>
                    $row->auth_by_name,

                    'note' =>
                    $row->note,

                    'created_at' =>
                    $row->created_at,

                    'updated_at' =>
                    $row->updated_at,
                ];
            })
            ->values();
    }

    /**
     * Resolve app module.
     */
    private function resolveModule(
        array $row
    ): string {

        $paymentForId =
            $row['payment_for_id'];

        if (
            $paymentForId !== null
            && isset(
                self::PAYMENT_FOR_ID_MAP[$paymentForId]
            )
        ) {
            return self::PAYMENT_FOR_ID_MAP[$paymentForId];
        }

        $paymentForName =
            strtolower(
                trim(
                    (string) (
                        $row['payment_for_name']
                        ?? ''
                    )
                )
            );

        $invoiceType =
            strtoupper(
                trim(
                    (string) (
                        $row['invoice_type']
                        ?? ''
                    )
                )
            );

        $searchText =
            strtolower(
                trim(
                    $paymentForName .
                        ' ' .
                        $invoiceType
                )
            );

        if ($this->containsAny(
            $searchText,
            [
                'cull bird',
                'cullbird',
                'cull-bird',
            ]
        )) {
            return 'cullBird';
        }

        if ($this->containsAny(
            $searchText,
            [
                'live bird',
                'livebird',
                'live-bird',
            ]
        )) {
            return 'liveBird';
        }

        if ($this->containsAny(
            $searchText,
            [
                'fertilizer',
                'fertiliser',
                'fertiliz',
            ]
        )) {
            return 'fertilizer';
        }

        if ($this->containsAny(
            $searchText,
            [
                'chicks',
                'chick',
                'day old chick',
                'doc',
            ]
        )) {
            return 'chicks';
        }

        if (
            $this->containsAny(
                $searchText,
                ['egg']
            )
        ) {
            return 'egg';
        }

        if (
            $this->containsAny(
                $searchText,
                ['feed']
            )
        ) {
            return 'feed';
        }

        if (
            str_starts_with(
                $invoiceType,
                'ESO'
            )
        ) {
            return 'egg';
        }

        if (
            str_starts_with(
                $invoiceType,
                'CFO'
            )
        ) {
            return 'feed';
        }

        if (
            str_starts_with(
                $invoiceType,
                'FSO'
            )
            ||
            str_starts_with(
                $invoiceType,
                'FFO'
            )
        ) {
            return 'fertilizer';
        }

        if (
            str_starts_with(
                $invoiceType,
                'CSO'
            )
        ) {
            return 'chicks';
        }

        if (
            str_starts_with(
                $invoiceType,
                'LFO'
            )
        ) {
            return 'liveBird';
        }

        if (
            str_starts_with(
                $invoiceType,
                'CLO'
            )
        ) {
            return 'cullBird';
        }

        return 'unclassified';
    }

    private function makeModuleData(
        string $module,
        Collection $rows
    ): array {

        $rows = $rows
            ->sortByDesc(
                function (array $row) {
                    return sprintf(
                        '%s-%010d',
                        $row['receive_date']
                            ?? '',
                        $row['id']
                            ?? 0
                    );
                }
            )
            ->values();

        return [
            'data' =>
            $rows->all(),

            'summary' => [
                'total_payments' =>
                $rows->count(),

                'total_amount' =>
                $this->roundMoney(
                    $rows->sum('amount')
                ),

                'total_dealers' =>
                $rows
                    ->pluck('dealer_id')
                    ->filter(
                        fn($id) =>
                        $id !== null
                    )
                    ->unique()
                    ->count(),

                'total_companies' =>
                $rows
                    ->pluck('company_id')
                    ->filter(
                        fn($id) =>
                        $id !== null
                    )
                    ->unique()
                    ->count(),

                'total_payment_modes' =>
                $rows
                    ->pluck('payment_mode')
                    ->filter(
                        fn($value) =>
                        $value !== null
                            &&
                            $value !== ''
                    )
                    ->unique()
                    ->count(),
            ],

            'dealers' =>
            $this->groupByDimension(
                rows: $rows,
                idField: 'dealer_id',
                nameField: 'dealer_name'
            ),

            'companies' =>
            $this->groupByDimension(
                rows: $rows,
                idField: 'company_id',
                nameField: 'company_name'
            ),

            'payment_for' =>
            $this->groupByDimension(
                rows: $rows,
                idField: 'payment_for_id',
                nameField: 'payment_for_name'
            ),

            'payment_methods' =>
            $this->groupPaymentMethods(
                $rows
            ),

            'statuses' =>
            $this->makeStatusSummary(
                $rows
            ),

            'integrity' => [
                'module' =>
                $module,

                'status_filter_applied' =>
                false,

                'source_row_count' =>
                $rows->count(),

                'unique_payment_count' =>
                $rows
                    ->pluck('id')
                    ->unique()
                    ->count(),

                'has_duplicate_ids' =>
                $rows->count()
                    !==
                    $rows
                    ->pluck('id')
                    ->unique()
                    ->count(),
            ],
        ];
    }

    private function groupByDimension(
        Collection $rows,
        string $idField,
        string $nameField
    ): array {

        return $rows
            ->filter(
                fn(array $row) =>
                $row[$idField] !== null
            )
            ->groupBy(
                fn(array $row) =>
                (string) $row[$idField]
            )
            ->map(
                function (
                    Collection $group
                ) use (
                    $idField,
                    $nameField
                ) {

                    $first =
                        $group->first();

                    return [
                        'id' =>
                        $first[$idField],

                        'name' =>
                        $first[$nameField],

                        'total_payments' =>
                        $group->count(),

                        'total_amount' =>
                        $this->roundMoney(
                            $group
                                ->sum('amount')
                        ),
                    ];
                }
            )
            ->sortByDesc(
                'total_amount'
            )
            ->values()
            ->all();
    }

    private function groupPaymentMethods(
        Collection $rows
    ): array {

        return $rows
            ->groupBy(
                function (array $row) {

                    return implode(
                        '|',
                        [
                            $row['payment_mode'] ?? 'unknown',

                            $row['payment_type_id'] ?? 'null',

                            $row['bank_name'] ?? 'none',

                            $row['bank_account_no'] ?? 'none',
                        ]
                    );
                }
            )
            ->map(
                function (
                    Collection $group
                ) {

                    $first =
                        $group->first();

                    return [
                        'payment_mode' =>
                        $first['payment_mode'],

                        'payment_type_id' =>
                        $first['payment_type_id'],

                        'bank_name' =>
                        $first['bank_name'],

                        'bank_short_name' =>
                        $first['bank_short_name'],

                        'bank_account_no' =>
                        $first['bank_account_no'],

                        'total_payments' =>
                        $group->count(),

                        'total_amount' =>
                        $this->roundMoney(
                            $group
                                ->sum('amount')
                        ),
                    ];
                }
            )
            ->sortByDesc(
                'total_amount'
            )
            ->values()
            ->all();
    }

    private function makeStatusSummary(
        Collection $rows
    ): array {

        return $rows
            ->groupBy(
                function (array $row) {

                    $status =
                        trim(
                            (string) (
                                $row['status']
                                ?? ''
                            )
                        );

                    return $status !== ''
                        ? strtolower($status)
                        : 'unknown';
                }
            )
            ->map(
                function (
                    Collection $group,
                    string $status
                ) {

                    return [
                        'status' =>
                        $status,

                        'total_payments' =>
                        $group->count(),

                        'total_amount' =>
                        $this->roundMoney(
                            $group
                                ->sum('amount')
                        ),
                    ];
                }
            )
            ->sortByDesc(
                'total_amount'
            )
            ->values()
            ->all();
    }

    private function makeOverallSummary(
        Collection $rows,
        array $moduleData,
        array $unclassified
    ): array {

        $moduleTotals = [];

        foreach (
            self::MODULES
            as $module
        ) {

            $moduleTotals[$module] = [
                'total_payments' =>
                $moduleData[$module]['summary']['total_payments'],

                'total_amount' =>
                $moduleData[$module]['summary']['total_amount'],
            ];
        }

        $moduleTotals['unclassified'] = [
            'total_payments' =>
            $unclassified['summary']['total_payments'],

            'total_amount' =>
            $unclassified['summary']['total_amount'],
        ];

        $classifiedRows =
            $rows->whereIn(
                'module',
                self::MODULES
            );

        $unclassifiedRows =
            $rows->where(
                'module',
                'unclassified'
            );

        return [
            'total_payments' =>
            $rows->count(),

            'classified_payments' =>
            $classifiedRows->count(),

            'unclassified_payments' =>
            $unclassifiedRows->count(),

            'total_amount' =>
            $this->roundMoney(
                $rows->sum('amount')
            ),

            'classified_amount' =>
            $this->roundMoney(
                $classifiedRows
                    ->sum('amount')
            ),

            'unclassified_amount' =>
            $this->roundMoney(
                $unclassifiedRows
                    ->sum('amount')
            ),

            'total_dealers' =>
            $rows
                ->pluck('dealer_id')
                ->filter(
                    fn($id) =>
                    $id !== null
                )
                ->unique()
                ->count(),

            'total_companies' =>
            $rows
                ->pluck('company_id')
                ->filter(
                    fn($id) =>
                    $id !== null
                )
                ->unique()
                ->count(),

            'total_payment_modes' =>
            $rows
                ->pluck('payment_mode')
                ->filter(
                    fn($value) =>
                    $value !== null
                        &&
                        $value !== ''
                )
                ->unique()
                ->count(),

            'statuses' =>
            $this->makeStatusSummary(
                $rows
            ),

            'module_totals' =>
            $moduleTotals,
        ];
    }

    private function findPossibleBusinessDuplicates(
        Collection $rows
    ): Collection {

        return $rows
            ->groupBy(
                function (array $row) {

                    return implode(
                        '|',
                        [
                            trim(
                                (string) (
                                    $row['voucher_no'] ?? ''
                                )
                            ),

                            $row['receive_date'] ?? '',

                            $row['dealer_id'] ?? 'null',

                            $row['payment_for_id'] ?? 'null',

                            number_format(
                                (float) (
                                    $row['amount'] ?? 0
                                ),
                                2,
                                '.',
                                ''
                            ),

                            trim(
                                (string) (
                                    $row['transaction_id'] ?? ''
                                )
                            ),

                            trim(
                                (string) (
                                    $row['check_no'] ?? ''
                                )
                            ),
                        ]
                    );
                }
            )
            ->filter(
                fn(Collection $group) =>
                $group->count() > 1
            )
            ->map(
                function (
                    Collection $group,
                    string $key
                ) {

                    $first =
                        $group->first();

                    return [
                        'duplicate_key' =>
                        $key,

                        'count' =>
                        $group->count(),

                        'payment_ids' =>
                        $group
                            ->pluck('id')
                            ->map(
                                fn($id) =>
                                (int) $id
                            )
                            ->values()
                            ->all(),

                        'voucher_no' =>
                        $first['voucher_no'],

                        'receive_date' =>
                        $first['receive_date'],

                        'dealer_id' =>
                        $first['dealer_id'],

                        'dealer_name' =>
                        $first['dealer_name'],

                        'payment_for_id' =>
                        $first['payment_for_id'],

                        'payment_for_name' =>
                        $first['payment_for_name'],

                        'amount' =>
                        $first['amount'],
                    ];
                }
            )
            ->values();
    }

    private function containsAny(
        string $text,
        array $keywords
    ): bool {

        foreach (
            $keywords
            as $keyword
        ) {

            if (
                str_contains(
                    $text,
                    strtolower($keyword)
                )
            ) {
                return true;
            }
        }

        return false;
    }

    private function roundMoney(
        mixed $value
    ): float {

        return round(
            (float) (
                $value ?? 0
            ),
            2
        );
    }

    /**
     * Store Auth-wise Payment
     *
     * No users table match required.
     */
    public function storePaymentData(
        int $employeeId,
        array $payments
    ): array {

        // Only sales_employees_flat
        $employee =
            $this->findEmployeeByEmployeeId(
                $employeeId
            );

        $storedImagePaths = [];

        try {

            return DB::transaction(
                function () use (
                    $employee,
                    $payments,
                    &$storedImagePaths
                ) {

                    $createdPayments = [];

                    foreach (
                        $payments
                        as $singlePayment
                    ) {

                        $paymentReceive =
                            new PaymentReceiveInfo();

                        $paymentReceive->companyId =
                            $singlePayment['companyId'];

                        $paymentReceive->recType =
                            $singlePayment['recType'];

                        $paymentReceive->chartOfHeadId =
                            $singlePayment['receiverId'];

                        $paymentReceive->amount =
                            $singlePayment['amount'];

                        $paymentReceive->recDate =
                            $singlePayment['recDate'];

                        $paymentReceive->paymentType =
                            $singlePayment['paymentType'];

                        $paymentReceive->paymentMode =
                            $singlePayment['paymentMode'];

                        $paymentReceive->paymentFor =
                            $singlePayment['paymentFor'];

                        $paymentReceive->invoiceType =
                            $singlePayment['invoiceType'];

                        $paymentReceive->note =
                            $singlePayment['note'] ?? null;

                        $paymentReceive->checkNo =
                            $singlePayment['checkNo'] ?? null;

                        $paymentReceive->checkDate =
                            $singlePayment['checkDate'] ?? null;

                        $paymentReceive->trxId =
                            $singlePayment['trxId'] ?? null;

                        $paymentReceive->ref =
                            $singlePayment['ref'] ?? null;

                        /*
                         * No users table dependency.
                         *
                         * authBy and createdBy
                         * use employeeId.
                         */
                        $paymentReceive->appCrBy =
                            (int) $employee->employeeId;

                        $paymentReceive->paymentConcern =
                            (int) $employee->employeeId;


                        $paymentReceive->createdBy = null;
                        $paymentReceive->authBy = null;

                        $paymentReceive->save();

                        // ================================
                        // PAYMENT IMAGE
                        // ================================

                        $paymentImageData =
                            null;

                        $uploadedImage =
                            $singlePayment['image'] ?? null;

                        if (
                            $uploadedImage
                            instanceof UploadedFile
                        ) {

                            $paymentImageData =
                                $this
                                ->storePaymentReceiveImage(
                                    uploadedFile: $uploadedImage,

                                    trId: (int)
                                    $paymentReceive->id,

                                    trfId: (string) (
                                        $paymentReceive
                                        ->voucherNo
                                        ?? ''
                                    ),

                                    date: $paymentReceive
                                        ->recDate,

                                    crBy: (int)
                                    $employee
                                        ->employeeId,

                                    status: $paymentReceive
                                        ->status
                                        ?: 'pending'
                                );

                            if (
                                !empty($paymentImageData['imagePath'])
                            ) {

                                $storedImagePaths[] =
                                    $paymentImageData['imagePath'];
                            }
                        }

                        $createdPayments[] = [

                            'id' =>
                            (int)
                            $paymentReceive->id,

                            'voucherNo' =>
                            $paymentReceive
                                ->voucherNo,

                            'companyId' =>
                            (int)
                            $paymentReceive
                                ->companyId,

                            'receiverId' =>
                            (int)
                            $paymentReceive
                                ->chartOfHeadId,

                            'amount' =>
                            (float)
                            $paymentReceive
                                ->amount,

                            'recDate' =>
                            $paymentReceive
                                ->recDate,

                            'paymentType' =>
                            (int)
                            $paymentReceive
                                ->paymentType,

                            'paymentMode' =>
                            (int)
                            $paymentReceive
                                ->paymentMode,

                            'paymentFor' =>
                            (int)
                            $paymentReceive
                                ->paymentFor,

                            'invoiceType' =>
                            (int)
                            $paymentReceive
                                ->invoiceType,

                            'appCrBy' =>
                            (int) $paymentReceive->appCrBy,

                            'appCrByName' =>
                            $employee->employeeName,

                            'paymentConcern' =>
                            (int) $paymentReceive->paymentConcern,

                            'paymentConcernName' =>
                            $employee->employeeName,

                            'status' =>
                            $paymentReceive
                                ->status,

                            'image' =>
                            $paymentImageData,
                        ];
                    }

                    return [
                        'employee' => [

                            'id' =>
                            (int)
                            $employee->id,

                            'employeeId' =>
                            (int)
                            $employee
                                ->employeeId,

                            'employeeName' =>
                            $employee
                                ->employeeName,
                        ],

                        'createdPaymentCount' =>
                        count(
                            $createdPayments
                        ),

                        'payments' =>
                        $createdPayments,
                    ];
                }
            );
        } catch (
            Throwable $exception
        ) {

            foreach (
                $storedImagePaths
                as $path
            ) {

                if (
                    $path
                    &&
                    Storage::disk(
                        'public'
                    )->exists(
                        $path
                    )
                ) {

                    Storage::disk(
                        'public'
                    )->delete(
                        $path
                    );
                }
            }

            throw $exception;
        }
    }

    /**
     * Attach latest Payment Receive image.
     */
    private function attachPaymentImages(
        Collection $rows
    ): Collection {

        if (
            $rows->isEmpty()
        ) {
            return $rows;
        }

        $paymentIds =
            $rows
            ->pluck('id')
            ->filter()
            ->map(
                fn($id) =>
                (int) $id
            )
            ->unique()
            ->values()
            ->all();

        if (
            empty($paymentIds)
        ) {
            return $rows;
        }

        $images =
            TrImage::query()

            ->where(
                'trType',
                'Payment Receive'
            )

            ->whereIn(
                'trId',
                $paymentIds
            )

            ->orderByDesc(
                'id'
            )

            ->get([
                'id',
                'trType',
                'trId',
                'trfId',
                'image',
                'imageId',
                'imagePath',
                'date',
                'crBy',
                'appBy',
                'status',
                'created_at',
                'updated_at',
            ]);

        $imageMap =
            $images

            ->groupBy(
                fn($image) =>
                (int)
                $image->trId
            )

            ->map(
                fn(Collection $group) =>
                $group->first()
            );

        return $rows
            ->map(
                function (
                    array $row
                ) use (
                    $imageMap
                ) {

                    $image =
                        $imageMap->get(
                            (int)
                            $row['id']
                        );

                    if (!$image) {

                        $row['image'] = null;

                        return $row;
                    }

                    $row['image'] = [

                        'id' =>
                        (int)
                        $image->id,

                        'trType' =>
                        $image->trType,

                        'trId' =>
                        (int)
                        $image->trId,

                        'trfId' =>
                        $image->trfId,

                        'image' =>
                        $image->image,

                        'imageId' =>
                        $image->imageId,

                        'imagePath' =>
                        $image->imagePath,

                        'imageUrl' =>
                        $image->imagePath

                            ? asset(
                                'storage/' .
                                    ltrim(
                                        $image
                                            ->imagePath,
                                        '/'
                                    )
                            )

                            : null,

                        'date' =>
                        $image->date

                            ? $image->date
                            ->format(
                                'Y-m-d'
                            )

                            : null,

                        'status' =>
                        $image->status,
                    ];

                    return $row;
                }
            )
            ->values();
    }

    private function storePaymentReceiveImage(
        UploadedFile $uploadedFile,
        int $trId,
        string $trfId,
        mixed $date,
        int $crBy,
        string $status = 'pending'
    ): array {

        $imageId =
            (string) Str::uuid();

        $storedImage =
            $this
            ->compressAndStoreImage(
                $uploadedFile,
                $imageId,
                75
            );

        $extension =
            pathinfo(
                $storedImage['fileName'],
                PATHINFO_EXTENSION
            );

        $imageName =
            $this
            ->makeTransactionImageName(
                $trId,
                $trfId,
                $extension
            );

        try {

            $trImage =
                TrImage::create([

                    'trType' =>
                    'Payment Receive',

                    'trId' =>
                    $trId,

                    'trfId' =>
                    $trfId !== ''
                        ? $trfId
                        : null,

                    'image' =>
                    $imageName,

                    'imageId' =>
                    $imageId,

                    'imagePath' =>
                    $storedImage['imagePath'],

                    'date' =>
                    $date
                        ?: now()
                        ->toDateString(),

                    'crBy' =>
                    $crBy,

                    'appBy' =>
                    null,

                    'status' =>
                    $status
                        ?: 'pending',
                ]);
        } catch (
            Throwable $exception
        ) {

            Storage::disk(
                'public'
            )->delete(
                $storedImage['imagePath']
            );

            throw $exception;
        }

        return [

            'id' =>
            (int)
            $trImage->id,

            'trType' =>
            $trImage->trType,

            'trId' =>
            (int)
            $trImage->trId,

            'trfId' =>
            $trImage->trfId,

            'image' =>
            $trImage->image,

            'imageId' =>
            $trImage->imageId,

            'imagePath' =>
            $trImage->imagePath,

            'imageUrl' =>
            asset(
                'storage/' .
                    $trImage->imagePath
            ),

            'date' =>
            $trImage->date

                ? $trImage->date
                ->format(
                    'Y-m-d'
                )

                : null,

            'status' =>
            $trImage->status,
        ];
    }

    private function makeTransactionImageName(
        int $trId,
        ?string $trfId,
        string $extension = 'webp'
    ): string {

        $fileName =
            (string) $trId;

        if (
            $trfId !== null
            &&
            trim(
                $trfId
            ) !== ''
        ) {

            $safeTrfId =
                preg_replace(
                    '/[^A-Za-z0-9\_-]/',
                    '-',
                    trim(
                        $trfId
                    )
                );

            $fileName .=
                '-' .
                $safeTrfId;
        }

        return
            $fileName
            . '.'
            . strtolower(
                $extension
            );
    }

    private function compressAndStoreImage(
        UploadedFile $uploadedFile,
        string $imageId,
        int $quality = 75
    ): array {

        if (
            !extension_loaded(
                'gd'
            )
        ) {

            throw new RuntimeException(
                'PHP GD extension is not enabled.'
            );
        }

        $sourcePath =
            $uploadedFile
            ->getRealPath();

        if (
            !$sourcePath
            ||
            !is_file(
                $sourcePath
            )
        ) {

            throw new RuntimeException(
                'Uploaded image temporary file was not found.'
            );
        }

        $imageInfo =
            @getimagesize(
                $sourcePath
            );

        if (
            !$imageInfo
            ||
            empty($imageInfo['mime'])
        ) {

            throw new RuntimeException(
                'Invalid image file.'
            );
        }

        $mime =
            strtolower(
                $imageInfo['mime']
            );

        switch ($mime) {

            case 'image/jpeg':

                $sourceImage =
                    @imagecreatefromjpeg(
                        $sourcePath
                    );

                break;

            case 'image/png':

                $sourceImage =
                    @imagecreatefrompng(
                        $sourcePath
                    );

                break;

            case 'image/webp':

                if (
                    !function_exists(
                        'imagecreatefromwebp'
                    )
                ) {

                    throw new RuntimeException(
                        'This PHP GD build cannot read WebP images.'
                    );
                }

                $sourceImage =
                    @imagecreatefromwebp(
                        $sourcePath
                    );

                break;

            default:

                throw new RuntimeException(
                    'Only JPG, JPEG, PNG and WEBP images are allowed.'
                );
        }

        if (
            !$sourceImage
        ) {

            throw new RuntimeException(
                'Unable to read uploaded image.'
            );
        }

        $originalWidth =
            imagesx(
                $sourceImage
            );

        $originalHeight =
            imagesy(
                $sourceImage
            );

        $maxWidth =
            1920;

        $maxHeight =
            1920;

        $ratio =
            min(
                1,
                $maxWidth
                    /
                    $originalWidth,
                $maxHeight
                    /
                    $originalHeight
            );

        $newWidth =
            max(
                1,
                (int)
                round(
                    $originalWidth
                        *
                        $ratio
                )
            );

        $newHeight =
            max(
                1,
                (int)
                round(
                    $originalHeight
                        *
                        $ratio
                )
            );

        $newImage =
            imagecreatetruecolor(
                $newWidth,
                $newHeight
            );

        if (
            !$newImage
        ) {

            imagedestroy(
                $sourceImage
            );

            throw new RuntimeException(
                'Unable to create resized image.'
            );
        }

        if (
            in_array(
                $mime,
                [
                    'image/png',
                    'image/webp',
                ],
                true
            )
        ) {

            imagealphablending(
                $newImage,
                false
            );

            imagesavealpha(
                $newImage,
                true
            );

            $transparent =
                imagecolorallocatealpha(
                    $newImage,
                    0,
                    0,
                    0,
                    127
                );

            imagefilledrectangle(
                $newImage,
                0,
                0,
                $newWidth,
                $newHeight,
                $transparent
            );
        }

        $resampled =
            imagecopyresampled(
                $newImage,
                $sourceImage,
                0,
                0,
                0,
                0,
                $newWidth,
                $newHeight,
                $originalWidth,
                $originalHeight
            );

        if (
            !$resampled
        ) {

            imagedestroy(
                $sourceImage
            );

            imagedestroy(
                $newImage
            );

            throw new RuntimeException(
                'Unable to resize uploaded image.'
            );
        }

        ob_start();

        if (
            function_exists(
                'imagewebp'
            )
        ) {

            $extension =
                'webp';

            $success =
                imagewebp(
                    $newImage,
                    null,
                    max(
                        0,
                        min(
                            $quality,
                            100
                        )
                    )
                );
        } elseif (
            $mime ===
            'image/jpeg'
        ) {

            $extension =
                'jpg';

            $success =
                imagejpeg(
                    $newImage,
                    null,
                    max(
                        0,
                        min(
                            $quality,
                            100
                        )
                    )
                );
        } else {

            $extension =
                'png';

            $success =
                imagepng(
                    $newImage,
                    null,
                    6
                );
        }

        $binaryImage =
            ob_get_clean();

        imagedestroy(
            $sourceImage
        );

        imagedestroy(
            $newImage
        );

        if (
            !$success
            ||
            $binaryImage ===
            false
            ||
            $binaryImage ===
            ''
        ) {

            throw new RuntimeException(
                'Image compression failed.'
            );
        }

        $fileName =
            $imageId
            . '.'
            . $extension;

        $folder =
            'tr-images/'
            .
            now()
            ->format(
                'Y/m'
            );

        $imagePath =
            $folder
            . '/'
            . $fileName;

        $saved =
            Storage::disk(
                'public'
            )->put(
                $imagePath,
                $binaryImage
            );

        if (
            !$saved
        ) {

            throw new RuntimeException(
                'Unable to store compressed image.'
            );
        }

        return [
            'fileName' =>
            $fileName,

            'imagePath' =>
            $imagePath,
        ];
    }
}
