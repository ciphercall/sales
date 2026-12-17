<?php

namespace App\Http\Controllers\Api\SCM;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\AccountLedgerName;
use App\Models\Company;
use App\Models\Transaction;
use App\Models\AllChartOfHeadTransactionView;
use App\Models\CompanyAndDealerBasedTransactionView;
use App\Models\BankTransaction;
use App\Models\PaymentPayableInfo;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class SalesToScmReportController extends Controller
{
    //
    public function vendorLedgerReport(
        Request $request,
        $id
    ) {
        $validated = $request->validate([
            'companyId' => [
                'nullable',
                'integer',
                'exists:companies,id',
            ],

            'fromDate' => [
                'required',
                'date',
            ],

            'toDate' => [
                'required',
                'date',
                'after_or_equal:fromDate',
            ],

            'vendorType' => [
                'nullable',
                'string',
                'in:local,fixed,foreign',
            ],
        ]);

        try {

            //Filters

            $companyId = isset($validated['companyId'])
                ? (int) $validated['companyId']
                : null;

            $fromDate = Carbon::parse(
                $validated['fromDate']
            )->toDateString();

            $toDate = Carbon::parse(
                $validated['toDate']
            )->toDateString();

            $vendorType = strtolower(
                trim((string) (
                    $validated['vendorType'] ?? ''
                ))
            );

            // Vendor Ledger

            $ledger = AccountLedgerName::query()
                ->select([
                    'id',
                    'name',
                    'code',
                    'company_id',
                    'classId',
                    'groupId',
                    'subGroupId',
                    'nature',
                    'opening_balance',
                    'current_balance',
                    'partyId',
                    'partyType',
                    'is_active',
                    'is_posting_allowed',
                ])
                ->where('id', $id)
                ->where('partyType', 'V')
                ->where('is_active', true)
                ->first();


            if (!$ledger) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Vendor payable ledger not found.',
                    'data' => null,
                ], 404);
            }

            $selectedCompany = null;

            if ($companyId !== null) {
                $selectedCompany = Company::query()
                    ->select([
                        'id',
                        'nameEn',
                    ])
                    ->find($companyId);
            }

            $companyName =
                $selectedCompany?->nameEn
                ?? 'All Companies';


            //SCM Vendor Information

            $vendor = [];

            try {
                $vendorResponse = Http::acceptJson()
                    ->timeout(30)
                    ->get(
                        rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
                    );

                if ($vendorResponse->successful()) {

                    $vendorData = $vendorResponse->json(
                        'data',
                        []
                    );

                    if (!is_array($vendorData)) {
                        $vendorData = [];
                    }

                    $matchedVendor = collect(
                        $vendorData
                    )->first(
                        function ($item) use ($ledger) {
                            return (int) (
                                $item['id'] ?? 0
                            ) === (int) $ledger->partyId;
                        }
                    );

                    if (is_array($matchedVendor)) {
                        $vendor = $matchedVendor;
                    }
                }
            } catch (\Throwable $e) {

                $vendor = [];
            }

            //Vendor Type

            $actualVendorType = strtolower(
                trim((string) (
                    $vendor['vendor_category']
                    ?? 'local'
                ))
            );


            if (
                $vendorType !== ''
                &&
                $vendorType !== $actualVendorType
            ) {
                return response()->json([
                    'status' => 'error',

                    'message' =>
                    'The selected Vendor does not belong to the selected Vendor Type.',

                    'data' => [
                        'selectedVendorType' =>
                        $vendorType,

                        'actualVendorType' =>
                        $actualVendorType,
                    ],
                ], 422);
            }

            //Vendor Common Info

            $vendorName =
                $vendor['legal_name']
                ?? $ledger->name;

            $vendorCode =
                $vendor['vendor_code']
                ?? $ledger->code;

            $vendorPhone =
                $vendor['phone']
                ?? null;


            //Opening Balance

            $openingBalance = (float) (
                $ledger->opening_balance ?? 0
            );

            // Previous APPROVED Transactions

            $previousTransactionQuery = Transaction::query()
                ->where(
                    'chartOfHeadId',
                    $ledger->id
                )
                ->whereDate(
                    'voucherDate',
                    '<',
                    $fromDate
                );


            if ($companyId !== null) {
                $previousTransactionQuery->where(
                    'companyId',
                    $companyId
                );
            }


            $previousTransaction =
                $previousTransactionQuery
                ->selectRaw(
                    '
                        COALESCE(SUM(debit), 0) AS total_debit,
                        COALESCE(SUM(credit), 0) AS total_credit
                        '
                )
                ->first();


            $previousDebit = (float) (
                $previousTransaction->total_debit ?? 0
            );

            $previousCredit = (float) (
                $previousTransaction->total_credit ?? 0
            );


            /*
            |--------------------------------------------------------------------------
            | Previous Approved Balance
            |--------------------------------------------------------------------------
            |
            | Payable Nature = Credit
            |
            | Opening + Credit - Debit
            |--------------------------------------------------------------------------
            */
            $previousBalance =
                $openingBalance
                + $previousCredit
                - $previousDebit;


            //Approved Transactions

            $transactionQuery = Transaction::query()
                ->select([
                    'id',
                    'chartOfHeadId',
                    'companyId',
                    'voucherNo',
                    'voucherType',
                    'voucherDate',
                    'note',
                    'debit',
                    'credit',
                    'status',
                    'createdBy',
                    'created_at',
                ])
                ->where(
                    'chartOfHeadId',
                    $ledger->id
                )
                ->whereBetween(
                    'voucherDate',
                    [
                        $fromDate,
                        $toDate,
                    ]
                );


            if ($companyId !== null) {
                $transactionQuery->where(
                    'companyId',
                    $companyId
                );
            }


            $transactions = $transactionQuery
                ->orderBy(
                    'voucherDate',
                    'asc'
                )
                ->orderBy(
                    'id',
                    'asc'
                )
                ->get();

            $pendingQuery = PaymentPayableInfo::query()
                ->select([
                    'id',
                    'companyId',
                    'voucherNo',
                    'paidType',
                    'chartOfHeadId',
                    'amount',
                    'paidDate',
                    'paymentType',
                    'paymentMode',
                    'paymentFor',
                    'note',
                    'status',
                    'created_at',
                ])
                ->where(
                    'paidType',
                    3
                )
                ->where(
                    'chartOfHeadId',
                    $ledger->partyId
                )
                ->whereIn(
                    'status',
                    [
                        0, // Pending
                        3, // Authorized
                    ]
                )
                ->whereBetween(
                    'paidDate',
                    [
                        $fromDate,
                        $toDate,
                    ]
                );


            /*
            |--------------------------------------------------------------------------
            | Optional Company Filter For Pending Data
            |--------------------------------------------------------------------------
            */
            if ($companyId !== null) {
                $pendingQuery->where(
                    'companyId',
                    $companyId
                );
            }


            $pendingPayables = $pendingQuery
                ->orderBy(
                    'paidDate',
                    'asc'
                )
                ->orderBy(
                    'id',
                    'asc'
                )
                ->get();

            $allCompanyIds = $transactions
                ->pluck('companyId')
                ->merge(
                    $pendingPayables->pluck(
                        'companyId'
                    )
                )
                ->filter()
                ->map(
                    fn($value) => (int) $value
                )
                ->unique()
                ->values();


            $companyNames = Company::query()
                ->whereIn(
                    'id',
                    $allCompanyIds
                )
                ->pluck(
                    'nameEn',
                    'id'
                );


            /*
            |--------------------------------------------------------------------------
            | Approved Running Balance
            |--------------------------------------------------------------------------
            */
            $runningBalance =
                $previousBalance;


            /*
            |--------------------------------------------------------------------------
            | Approved Report Data
            |--------------------------------------------------------------------------
            */
            $reportData = $transactions
                ->map(
                    function ($transaction) use (
                        &$runningBalance,
                        $ledger,
                        $companyNames,
                        $vendorName,
                        $vendorCode,
                        $vendorPhone
                    ) {

                        $debit = (float) (
                            $transaction->debit ?? 0
                        );

                        $credit = (float) (
                            $transaction->credit ?? 0
                        );


                        /*
                         * Payable:
                         * Credit increases
                         * Debit decreases
                         */
                        $runningBalance +=
                            $credit - $debit;


                        return [
                            'id' =>
                            (int) $transaction->id,

                            'chartOfHeadId' =>
                            (int) $transaction->chartOfHeadId,

                            'companyId' =>
                            (int) $transaction->companyId,

                            'companyName' =>
                            $companyNames->get(
                                (int) $transaction->companyId
                            )
                                ?? 'N/A',

                            'vendorName' =>
                            $vendorName,

                            'vendorCode' =>
                            $vendorCode,

                            'vendorPhone' =>
                            $vendorPhone,

                            'ledgerName' =>
                            $ledger->name,

                            'ledgerCode' =>
                            $ledger->code,

                            'voucherNo' =>
                            $transaction->voucherNo,

                            'voucherType' =>
                            $transaction->voucherType,

                            'voucherDate' =>
                            $transaction->voucherDate,

                            'note' =>
                            $transaction->note,

                            'debit' =>
                            $debit,

                            'credit' =>
                            $credit,

                            'runningBalance' =>
                            $runningBalance,

                            'status' =>
                            $transaction->status,

                            'statusName' =>
                            'Approved',
                        ];
                    }
                )
                ->values();


            /*
            |--------------------------------------------------------------------------
            | Approved Period Total
            |--------------------------------------------------------------------------
            */
            $periodDebit = (float) $transactions
                ->sum('debit');

            $periodCredit = (float) $transactions
                ->sum('credit');


            /*
            |--------------------------------------------------------------------------
            | Approved Closing Balance
            |--------------------------------------------------------------------------
            */
            $closingBalance =
                $previousBalance
                + $periodCredit
                - $periodDebit;

            $pendingRunningBalance = 0;


            // Pending Report Data

            $pendingData = $pendingPayables
                ->map(
                    function ($payment) use (
                        &$pendingRunningBalance,
                        $companyNames,
                        $vendorName,
                        $vendorCode,
                        $vendorPhone
                    ) {


                        $debit = (float) (
                            $payment->amount ?? 0
                        );

                        $credit = 0;

                        $pendingRunningBalance +=
                            $credit - $debit;


                        $statusName = match ((int) $payment->status) {
                            0 => 'Pending',
                            3 => 'Authorized',
                            default => 'Pending',
                        };


                        return [
                            'id' =>
                            (int) $payment->id,

                            'companyId' =>
                            (int) $payment->companyId,

                            'companyName' =>
                            $companyNames->get(
                                (int) $payment->companyId
                            )
                                ?? 'N/A',

                            'vendorName' =>
                            $vendorName,

                            'vendorCode' =>
                            $vendorCode,

                            'vendorPhone' =>
                            $vendorPhone,

                            'voucherNo' =>
                            $payment->voucherNo,

                            'voucherType' =>
                            'PaymentPayable',

                            'voucherDate' =>
                            $payment->paidDate,

                            'debit' =>
                            $debit,

                            'credit' =>
                            $credit,

                            'runningBalance' =>
                            $pendingRunningBalance,

                            'status' =>
                            (int) $payment->status,

                            'statusName' =>
                            $statusName,

                            'note' =>
                            'Payment Payable '
                                . strtolower($statusName)
                                . ' debit entry',

                            'originalNote' =>
                            $payment->note,
                        ];
                    }
                )
                ->values();

            $pendingDebit = (float) $pendingPayables
                ->sum('amount');

            $pendingCredit = 0;


            /*
            |--------------------------------------------------------------------------
            | Pending Net
            |--------------------------------------------------------------------------
            |
            | Payable Nature = Credit - Debit
            |--------------------------------------------------------------------------
            */
            $pendingNet =
                $pendingCredit
                - $pendingDebit;


            /*
            |--------------------------------------------------------------------------
            | Final Balance
            |--------------------------------------------------------------------------
            |
            | Approved Closing + Pending Net
            |--------------------------------------------------------------------------
            */
            $finalBalance =
                $closingBalance
                + $pendingNet;


            /*
            |--------------------------------------------------------------------------
            | Response
            |--------------------------------------------------------------------------
            */
            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor ledger report loaded successfully.',

                'data' => [

                    /*
                    |--------------------------------------------------------------------------
                    | Filters
                    |--------------------------------------------------------------------------
                    */
                    'filters' => [
                        'ledgerId' =>
                        (int) $ledger->id,

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $companyName,

                        'vendorType' =>
                        $vendorType !== ''
                            ? $vendorType
                            : null,

                        'fromDate' =>
                        $fromDate,

                        'toDate' =>
                        $toDate,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Vendor
                    |--------------------------------------------------------------------------
                    */
                    'vendor' => [
                        'id' =>
                        (int) $ledger->partyId,

                        'ledgerId' =>
                        (int) $ledger->id,

                        'vendorCode' =>
                        $vendorCode,

                        'legalName' =>
                        $vendorName,

                        'displayName' =>
                        $vendor['display_name']
                            ?? $ledger->name,

                        'phone' =>
                        $vendorPhone,

                        'email' =>
                        $vendor['email']
                            ?? null,

                        'type' =>
                        $actualVendorType,

                        'vendorCategory' =>
                        $actualVendorType,

                        'vendorBusinessType' =>
                        $vendor['vendor_type']
                            ?? null,

                        'status' =>
                        $vendor['status']
                            ?? (
                                $ledger->is_active
                                ? 'active'
                                : 'inactive'
                            ),

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $companyName,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Ledger
                    |--------------------------------------------------------------------------
                    */
                    'ledger' => [
                        'id' =>
                        (int) $ledger->id,

                        'name' =>
                        $ledger->name,

                        'code' =>
                        $ledger->code,

                        'ledgerCompanyId' =>
                        $ledger->company_id
                            ? (int) $ledger->company_id
                            : null,

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $companyName,

                        'partyId' =>
                        (int) $ledger->partyId,

                        'partyType' =>
                        $ledger->partyType,

                        'classId' =>
                        (int) $ledger->classId,

                        'groupId' =>
                        (int) $ledger->groupId,

                        'subGroupId' =>
                        (int) $ledger->subGroupId,

                        'nature' =>
                        $ledger->nature,

                        'isActive' =>
                        (bool) $ledger->is_active,

                        'isPostingAllowed' =>
                        (bool) $ledger->is_posting_allowed,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Approved Summary
                    |--------------------------------------------------------------------------
                    */
                    'summary' => [
                        'openingBalance' =>
                        $openingBalance,

                        'previousDebit' =>
                        $previousDebit,

                        'previousCredit' =>
                        $previousCredit,

                        'previousBalance' =>
                        $previousBalance,

                        'periodDebit' =>
                        $periodDebit,

                        'periodCredit' =>
                        $periodCredit,

                        'closingBalance' =>
                        $closingBalance,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Approved Transactions
                    |--------------------------------------------------------------------------
                    */
                    'reportData' =>
                    $reportData,


                    /*
                    |--------------------------------------------------------------------------
                    | Pending Summary
                    |--------------------------------------------------------------------------
                    */
                    'pendingSummary' => [
                        'pendingDebit' =>
                        $pendingDebit,

                        'pendingCredit' =>
                        $pendingCredit,

                        'pendingNet' =>
                        $pendingNet,

                        'approvedEndBalance' =>
                        $closingBalance,

                        'finalBalance' =>
                        $finalBalance,

                        'totalPending' =>
                        $pendingData->count(),
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Pending / Authorized Data
                    |--------------------------------------------------------------------------
                    */
                    'pendingData' =>
                    $pendingData,
                ],

            ], 200);
        } catch (\Throwable $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Vendor ledger report.', 500);
        }
    }
    //
    public function vendorWorkflow($vendorId)
    {
        try {
            $vendorId = (int) $vendorId;

            if ($vendorId <= 0) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid Vendor ID.',
                    'data' => null,
                ], 422);
            }

            /*
        |--------------------------------------------------------------------------
        | Get Vendor Workflow From SCM
        |--------------------------------------------------------------------------
        */
            $response = Http::acceptJson()
                ->timeout(60)
                ->get(
                    rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendor-workflow'
                );

            if (!$response->successful()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Failed to load SCM Vendor Workflow.',
                    'data' => null,
                ], $response->status());
            }

            $workflowData = $response->json('data', []);

            if (!is_array($workflowData)) {
                $workflowData = [];
            }

            /*
        |--------------------------------------------------------------------------
        | Find Selected Vendor
        |--------------------------------------------------------------------------
        */
            $workflow = collect($workflowData)->first(function ($item) use ($vendorId) {
                return (int) data_get($item, 'vendor.id', 0) === $vendorId;
            });

            if (!$workflow) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No SCM workflow found for selected Vendor.',
                    'data' => null,
                ], 404);
            }

            /*
        |--------------------------------------------------------------------------
        | Compact PO Data
        |--------------------------------------------------------------------------
        */
            $poDetails = collect(
                $workflow['poDetails'] ?? []
            )->map(function ($po) {

                return [
                    'id' => (int) ($po['id'] ?? 0),

                    'poNo' => $po['poNo'] ?? null,

                    'companyId' => isset($po['companyId'])
                        ? (int) $po['companyId']
                        : null,

                    'companyName' =>
                    data_get($po, 'company.nameEn'),

                    'sectorId' => isset($po['sectorId'])
                        ? (int) $po['sectorId']
                        : null,

                    'sectorName' =>
                    data_get($po, 'sector.name'),

                    'poDate' => $po['poDate'] ?? null,

                    'expectedDeliveryDate' =>
                    $po['expectedDeliveryDate'] ?? null,

                    'grandTotal' => (float) (
                        $po['grandTotal'] ?? 0
                    ),

                    'currency' => $po['currency'] ?? 'BDT',

                    'status' => $po['status'] ?? null,

                    /*
                 * Important product information only
                 */
                    'items' => collect(
                        $po['items'] ?? []
                    )->map(function ($item) {

                        return [
                            'id' => (int) ($item['id'] ?? 0),

                            'productId' => isset($item['productId'])
                                ? (int) $item['productId']
                                : null,

                            'productCode' =>
                            data_get($item, 'product.productId'),

                            'productName' =>
                            data_get($item, 'product.productName'),

                            'unit' =>
                            data_get($item, 'unit.name'),

                            'quantity' => (float) (
                                $item['quantity'] ?? 0
                            ),

                            'receivedQty' => (float) (
                                $item['receivedQty'] ?? 0
                            ),

                            'pendingQty' => (float) (
                                $item['pendingQty'] ?? 0
                            ),

                            'unitPrice' => (float) (
                                $item['unitPrice'] ?? 0
                            ),

                            'totalAmount' => (float) (
                                $item['totalAmount'] ?? 0
                            ),

                            'status' =>
                            $item['status'] ?? null,
                        ];
                    })->values(),
                ];
            })->values();

            /*
        |--------------------------------------------------------------------------
        | Compact QC Data
        |--------------------------------------------------------------------------
        */
            $qcDetails = collect(
                $workflow['qcDetails'] ?? []
            )->map(function ($qc) {

                return [
                    'id' => (int) ($qc['id'] ?? 0),

                    'inspectionNo' =>
                    $qc['inspectionNo'] ?? null,

                    'poId' => isset($qc['poId'])
                        ? (int) $qc['poId']
                        : null,

                    'poNo' =>
                    data_get(
                        $qc,
                        'purchase_order.poNo'
                    ),

                    'productId' => isset($qc['productId'])
                        ? (int) $qc['productId']
                        : null,

                    'productCode' =>
                    data_get($qc, 'product.productId'),

                    'productName' =>
                    data_get($qc, 'product.productName'),

                    'unit' =>
                    data_get($qc, 'unit.name'),

                    'receivedQty' => (float) (
                        $qc['receivedQty'] ?? 0
                    ),

                    'passedQty' => (float) (
                        $qc['passedQty'] ?? 0
                    ),

                    'failedQty' => (float) (
                        $qc['failedQty'] ?? 0
                    ),

                    'pendingQty' => (float) (
                        $qc['pendingQty'] ?? 0
                    ),

                    'batchNo' =>
                    $qc['batchNo'] ?? null,

                    'lotNo' =>
                    $qc['lotNo'] ?? null,

                    'status' =>
                    $qc['status'] ?? null,

                    'result' =>
                    $qc['result'] ?? null,

                    'inspectedAt' =>
                    $qc['inspectedAt'] ?? null,
                ];
            })->values();

            /*
        |--------------------------------------------------------------------------
        | Compact GRN Data
        |--------------------------------------------------------------------------
        */

            // $grnDetails = collect(
            //     $workflow['grnDetails'] ?? []
            // )->map(function ($grn) {

            ////

            $grnDetails = collect(
                $workflow['grnDetails'] ?? []
            )->map(function ($grn) {

                $grnItems = collect($grn['items'] ?? []);

                $hasItemTotalAmount = $grnItems->contains(function ($item) {
                    return array_key_exists('totalAmount', $item)
                        && $item['totalAmount'] !== null
                        && $item['totalAmount'] !== '';
                });

                $itemTotalAmount = $grnItems->sum(function ($item) {
                    return (float) ($item['totalAmount'] ?? 0);
                });

                $grnAmount = $hasItemTotalAmount
                    ? $itemTotalAmount
                    : (float) data_get(
                        $grn,
                        'purchase_order.grandTotal',
                        0
                    );
                ////

                return [
                    'id' => (int) ($grn['id'] ?? 0),

                    'grnNo' =>
                    $grn['grnNo'] ?? null,

                    'poId' => isset($grn['poId'])
                        ? (int) $grn['poId']
                        : null,

                    'poNo' =>
                    data_get(
                        $grn,
                        'purchase_order.poNo'
                    ),

                    'companyId' => isset($grn['companyId'])
                        ? (int) $grn['companyId']
                        : null,

                    'companyName' =>
                    data_get($grn, 'company.nameEn'),

                    'sectorId' => isset($grn['sectorId'])
                        ? (int) $grn['sectorId']
                        : null,

                    'sectorName' =>
                    data_get($grn, 'sector.name'),

                    'amount' => $grnAmount,

                    'grnDate' =>
                    $grn['grnDate'] ?? null,

                    'totalItems' => (int) (
                        $grn['totalItems'] ?? 0
                    ),

                    'receivedQty' => (float) (
                        $grn['totalReceivedQty'] ?? 0
                    ),

                    'acceptedQty' => (float) (
                        $grn['totalAcceptedQty'] ?? 0
                    ),

                    'rejectedQty' => (float) (
                        $grn['totalRejectedQty'] ?? 0
                    ),

                    'pendingQcQty' => (float) (
                        $grn['totalPendingQcQty'] ?? 0
                    ),

                    'status' =>
                    $grn['status'] ?? null,

                    'requiresQc' => (bool) (
                        $grn['requiresQc'] ?? false
                    ),

                    'isInvoiced' => (bool) (
                        $grn['isInvoiced'] ?? false
                    ),

                    'invoiceId' =>
                    $grn['invoicedInvoiceId'] ?? null,

                    /*
                 * Important received product information
                 */
                    'items' => collect(
                        $grn['items'] ?? []
                    )->map(function ($item) {

                        return [
                            'productId' =>
                            $item['productId'] ?? null,

                            'productCode' =>
                            data_get(
                                $item,
                                'product.productId'
                            ),

                            'productName' =>
                            data_get(
                                $item,
                                'product.productName'
                            ),

                            'unit' =>
                            data_get(
                                $item,
                                'unit.name'
                            ),

                            'receivedQty' => (float) (
                                $item['receivedQty'] ?? 0
                            ),

                            'acceptedQty' => (float) (
                                $item['acceptedQty'] ?? 0
                            ),

                            'rejectedQty' => (float) (
                                $item['rejectedQty'] ?? 0
                            ),

                            'pendingQcQty' => (float) (
                                $item['pendingQcQty'] ?? 0
                            ),

                            'unitPrice' => (float) (
                                $item['unitPrice'] ?? 0
                            ),

                            'totalAmount' => (float) (
                                $item['totalAmount'] ?? 0
                            ),

                            'batchNo' =>
                            $item['batchNo'] ?? null,

                            'lotNo' =>
                            $item['lotNo'] ?? null,

                            'status' =>
                            $item['status'] ?? null,
                        ];
                    })->values(),
                ];
            })->values();

            /*
        |--------------------------------------------------------------------------
        | Response
        |--------------------------------------------------------------------------
        */
            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor workflow loaded successfully.',

                'data' => [

                    'vendor' => [
                        'id' => (int) data_get(
                            $workflow,
                            'vendor.id',
                            0
                        ),

                        'vendorCode' =>
                        data_get(
                            $workflow,
                            'vendor.vendorCode'
                        ),

                        'displayName' =>
                        data_get(
                            $workflow,
                            'vendor.displayName'
                        ),

                        'legalName' =>
                        data_get(
                            $workflow,
                            'vendor.legalName'
                        ),

                        'phone' =>
                        data_get(
                            $workflow,
                            'vendor.phone'
                        ),

                        'email' =>
                        data_get(
                            $workflow,
                            'vendor.email'
                        ),
                    ],

                    'summary' => [
                        'poCount' => (int) (
                            $workflow['poCount'] ?? 0
                        ),

                        'qcCount' => (int) (
                            $workflow['qcCount'] ?? 0
                        ),

                        'grnCount' => (int) (
                            $workflow['grnCount'] ?? 0
                        ),
                    ],

                    'poDetails' => $poDetails,

                    'qcDetails' => $qcDetails,

                    'grnDetails' => $grnDetails,
                ],
            ], 200);
        } catch (\Throwable $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Vendor workflow.', 500);
        }
    }
    //

    //
    public function vendorClosingBalanceReport(Request $request)
    {
        $validated = $request->validate([
            'companyId' => [
                'nullable',
                'integer',
                'exists:companies,id',
            ],

            'ledgerId' => [
                'nullable',
                'integer',
            ],

            'vendorId' => [
                'nullable',
                'integer',
            ],

            'vendorType' => [
                'nullable',
                'string',
                'in:local,fixed,foreign',
            ],

            'balanceType' => [
                'nullable',
                'string',
                'in:all,zero,plus,minus',
            ],
        ]);

        try {

            /*
            |--------------------------------------------------------------------------
            | Filters
            |--------------------------------------------------------------------------
            */
            $companyId = isset($validated['companyId'])
                ? (int) $validated['companyId']
                : null;

            $ledgerId = isset($validated['ledgerId'])
                ? (int) $validated['ledgerId']
                : null;

            $vendorId = isset($validated['vendorId'])
                ? (int) $validated['vendorId']
                : null;

            $vendorType = strtolower(
                trim((string) (
                    $validated['vendorType'] ?? ''
                ))
            );

            $balanceType = strtolower(
                trim((string) (
                    $validated['balanceType'] ?? 'all'
                ))
            );


            /*
            |--------------------------------------------------------------------------
            | Selected Company
            |--------------------------------------------------------------------------
            */
            $selectedCompany = null;

            if ($companyId !== null) {
                $selectedCompany = Company::query()
                    ->select([
                        'id',
                        'nameEn',
                    ])
                    ->find($companyId);
            }

            $selectedCompanyName =
                $selectedCompany?->nameEn
                ?? 'All Companies';


            /*
            |--------------------------------------------------------------------------
            | SCM Vendor Data
            |--------------------------------------------------------------------------
            */
            $externalVendors = collect();

            try {

                $vendorResponse = Http::acceptJson()
                    ->connectTimeout(3)
                    ->timeout(8)
                    ->get(
                        rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
                    );

                if ($vendorResponse->successful()) {

                    $externalVendorData =
                        $vendorResponse->json(
                            'data',
                            []
                        );

                    if (!is_array($externalVendorData)) {
                        $externalVendorData = [];
                    }

                    $externalVendors = collect(
                        $externalVendorData
                    )
                        ->filter(function ($vendor) {
                            return is_array($vendor)
                                && isset($vendor['id']);
                        })
                        ->keyBy(function ($vendor) {
                            return (string) $vendor['id'];
                        });
                }
            } catch (\Throwable $e) {

                $externalVendors = collect();
            }


            /*
            |--------------------------------------------------------------------------
            | Vendor Ledger Query
            |--------------------------------------------------------------------------
            */
            $ledgerQuery = AccountLedgerName::query()
                ->select([
                    'id',
                    'name',
                    'code',
                    'company_id',
                    'classId',
                    'groupId',
                    'subGroupId',
                    'nature',
                    'opening_balance',
                    'current_balance',
                    'partyId',
                    'partyType',
                    'is_active',
                    'is_posting_allowed',
                ])
                ->where(
                    'partyType',
                    'V'
                )
                ->where(
                    'is_active',
                    true
                );


            /*
            |--------------------------------------------------------------------------
            | Specific Ledger
            |--------------------------------------------------------------------------
            */
            if ($ledgerId !== null) {

                $ledgerQuery->where(
                    'id',
                    $ledgerId
                );
            }


            /*
            |--------------------------------------------------------------------------
            | Specific Vendor
            |--------------------------------------------------------------------------
            */
            if ($vendorId !== null) {

                $ledgerQuery->where(
                    'partyId',
                    $vendorId
                );
            }


            /*
            |--------------------------------------------------------------------------
            | Vendor Ledgers
            |--------------------------------------------------------------------------
            */
            $vendorLedgers = $ledgerQuery
                ->orderBy(
                    'name',
                    'asc'
                )
                ->get();


            /*
            |--------------------------------------------------------------------------
            | Ledger IDs
            |--------------------------------------------------------------------------
            */
            $ledgerIds = $vendorLedgers
                ->pluck('id')
                ->map(
                    fn($id) => (int) $id
                )
                ->values();

            $transactionSummaryQuery = Transaction::query()
                ->select([
                    'chartOfHeadId',
                ])
                ->selectRaw(
                    '
                    COALESCE(SUM(debit), 0) AS total_debit,
                    COALESCE(SUM(credit), 0) AS total_credit
                    '
                )
                ->whereIn(
                    'chartOfHeadId',
                    $ledgerIds
                )
                ->where(
                    'status',
                    1
                );


            /*
            |--------------------------------------------------------------------------
            | Optional Company Filter
            |--------------------------------------------------------------------------
            */
            if ($companyId !== null) {

                $transactionSummaryQuery->where(
                    'companyId',
                    $companyId
                );
            }


            /*
            |--------------------------------------------------------------------------
            | Group By Vendor Ledger
            |--------------------------------------------------------------------------
            */
            $transactionSummaries =
                $transactionSummaryQuery
                ->groupBy(
                    'chartOfHeadId'
                )
                ->get()
                ->keyBy(
                    'chartOfHeadId'
                );


            /*
            |--------------------------------------------------------------------------
            | Build Report
            |--------------------------------------------------------------------------
            */
            $report = $vendorLedgers
                ->map(
                    function ($ledger) use (
                        $externalVendors,
                        $vendorType,
                        $companyId,
                        $selectedCompanyName,
                        $transactionSummaries
                    ) {

                        /*
                        |--------------------------------------------------------------------------
                        | SCM Vendor Match
                        |--------------------------------------------------------------------------
                        */
                        $externalVendor =
                            $externalVendors->get(
                                (string) $ledger->partyId,
                                []
                            );

                        if (!is_array($externalVendor)) {
                            $externalVendor = [];
                        }


                        /*
                        |--------------------------------------------------------------------------
                        | Vendor Type
                        |--------------------------------------------------------------------------
                        */
                        $actualVendorType = strtolower(
                            trim((string) (
                                $externalVendor['vendor_category']
                                ?? 'local'
                            ))
                        );


                        /*
                        |--------------------------------------------------------------------------
                        | Vendor Type Filter
                        |--------------------------------------------------------------------------
                        */
                        if (
                            $vendorType !== ''
                            &&
                            $actualVendorType !== $vendorType
                        ) {
                            return null;
                        }


                        /*
                        |--------------------------------------------------------------------------
                        | Opening Balance
                        |--------------------------------------------------------------------------
                        */
                        $openingBalance = (float) (
                            $ledger->opening_balance ?? 0
                        );


                        /*
                        |--------------------------------------------------------------------------
                        | Approved Transaction Summary For This Ledger
                        |--------------------------------------------------------------------------
                        */
                        $transactionSummary =
                            $transactionSummaries->get(
                                (int) $ledger->id
                            );


                        /*
                        |--------------------------------------------------------------------------
                        | Debit
                        |--------------------------------------------------------------------------
                        */
                        $totalDebit = (float) (
                            $transactionSummary?->total_debit
                            ?? 0
                        );


                        /*
                        |--------------------------------------------------------------------------
                        | Credit
                        |--------------------------------------------------------------------------
                        */
                        $totalCredit = (float) (
                            $transactionSummary?->total_credit
                            ?? 0
                        );


                        /*
                        |--------------------------------------------------------------------------
                        | Vendor Payable Closing Balance
                        |--------------------------------------------------------------------------
                        |
                        | Credit nature:
                        |
                        | Opening + Credit - Debit
                        |--------------------------------------------------------------------------
                        */
                        $closingBalance =
                            $openingBalance
                            + $totalCredit
                            - $totalDebit;


                        /*
                        |--------------------------------------------------------------------------
                        | Return Row
                        |--------------------------------------------------------------------------
                        */
                        return [

                            'ledgerId' =>
                            (int) $ledger->id,


                            'vendorId' =>
                            (int) $ledger->partyId,


                            /*
                            |--------------------------------------------------------------------------
                            | Vendor
                            |--------------------------------------------------------------------------
                            */
                            'vendorName' =>
                            $externalVendor['legal_name']
                                ?? $externalVendor['display_name']
                                ?? $ledger->name,


                            'displayName' =>
                            $externalVendor['display_name']
                                ?? $externalVendor['legal_name']
                                ?? $ledger->name,


                            'vendorCode' =>
                            $externalVendor['vendor_code']
                                ?? $ledger->code,


                            'phone' =>
                            $externalVendor['phone']
                                ?? null,


                            'email' =>
                            $externalVendor['email']
                                ?? null,


                            /*
                            |--------------------------------------------------------------------------
                            | Vendor Type
                            |--------------------------------------------------------------------------
                            */
                            'vendorType' =>
                            $actualVendorType,


                            'vendorCategory' =>
                            $actualVendorType,


                            'vendorBusinessType' =>
                            $externalVendor['vendor_type']
                                ?? null,


                            'vendorStatus' =>
                            $externalVendor['status']
                                ?? (
                                    $ledger->is_active
                                    ? 'active'
                                    : 'inactive'
                                ),


                            /*
                            |--------------------------------------------------------------------------
                            | Company
                            |--------------------------------------------------------------------------
                            */
                            'companyId' =>
                            $companyId,


                            'companyName' =>
                            $selectedCompanyName,


                            /*
                            |--------------------------------------------------------------------------
                            | Ledger
                            |--------------------------------------------------------------------------
                            */
                            'ledgerName' =>
                            $ledger->name,


                            'ledgerCode' =>
                            $ledger->code,


                            'ledgerCompanyId' =>
                            $ledger->company_id
                                ? (int) $ledger->company_id
                                : null,


                            'nature' =>
                            $ledger->nature,


                            /*
                            |--------------------------------------------------------------------------
                            | Balance
                            |--------------------------------------------------------------------------
                            */
                            'openingBalance' =>
                            $openingBalance,



                            'totalDebit' =>
                            $totalDebit,



                            'totalCredit' =>
                            $totalCredit,



                            'storedCurrentBalance' =>
                            (float) (
                                $ledger->current_balance
                                ?? 0
                            ),



                            'currentBalance' =>
                            $closingBalance,


                            'closingBalance' =>
                            $closingBalance,
                        ];
                    }
                )
                ->filter()
                ->values();


            /*
            |--------------------------------------------------------------------------
            | Balance Type Filter
            |--------------------------------------------------------------------------
            */
            if ($balanceType === 'zero') {

                $report = $report
                    ->filter(
                        function ($item) {

                            return abs(
                                (float) $item['closingBalance']
                            ) < 0.00001;
                        }
                    )
                    ->values();
            } elseif ($balanceType === 'plus') {

                $report = $report
                    ->filter(
                        function ($item) {

                            return (float) (
                                $item['closingBalance']
                            ) > 0;
                        }
                    )
                    ->values();
            } elseif ($balanceType === 'minus') {

                $report = $report
                    ->filter(
                        function ($item) {

                            return (float) (
                                $item['closingBalance']
                            ) < 0;
                        }
                    )
                    ->values();
            }


            /*
            |--------------------------------------------------------------------------
            | Summary
            |--------------------------------------------------------------------------
            */
            $summary = [

                'totalVendors' =>
                $report->count(),


                'zeroBalanceVendors' =>
                $report
                    ->filter(
                        function ($item) {

                            return abs(
                                (float) $item['closingBalance']
                            ) < 0.00001;
                        }
                    )
                    ->count(),


                'plusBalanceVendors' =>
                $report
                    ->filter(
                        function ($item) {

                            return (float) (
                                $item['closingBalance']
                            ) > 0;
                        }
                    )
                    ->count(),


                'minusBalanceVendors' =>
                $report
                    ->filter(
                        function ($item) {

                            return (float) (
                                $item['closingBalance']
                            ) < 0;
                        }
                    )
                    ->count(),


                'totalOpeningBalance' =>
                (float) $report->sum(
                    'openingBalance'
                ),


                'totalDebit' =>
                (float) $report->sum(
                    'totalDebit'
                ),


                'totalCredit' =>
                (float) $report->sum(
                    'totalCredit'
                ),


                'totalClosingBalance' =>
                (float) $report->sum(
                    'closingBalance'
                ),
            ];


            /*
            |--------------------------------------------------------------------------
            | Response
            |--------------------------------------------------------------------------
            */
            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor closing balance report loaded successfully.',

                'data' => [

                    'filters' => [

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $selectedCompanyName,

                        'ledgerId' =>
                        $ledgerId,

                        'vendorId' =>
                        $vendorId,

                        'vendorType' =>
                        $vendorType !== ''
                            ? $vendorType
                            : null,

                        'balanceType' =>
                        $balanceType,
                    ],


                    'summary' =>
                    $summary,



                    'reportData' =>
                    $report,
                ],

            ], 200);
        } catch (\Throwable $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Vendor closing balance report.', 500);
        }
    }
    //

     //
    public function publicVendorLedgerReport(
        Request $request,
        $id
    ) {
        $validated = $request->validate([
            'companyId' => [
                'nullable',
                'integer',
                'exists:companies,id',
            ],

            'fromDate' => [
                'required',
                'date',
            ],

            'toDate' => [
                'required',
                'date',
                'after_or_equal:fromDate',
            ],

            'vendorType' => [
                'nullable',
                'string',
                'in:local,fixed,foreign',
            ],
        ]);

        try {

            //Filters

            $companyId = isset($validated['companyId'])
                ? (int) $validated['companyId']
                : null;

            $fromDate = Carbon::parse(
                $validated['fromDate']
            )->toDateString();

            $toDate = Carbon::parse(
                $validated['toDate']
            )->toDateString();

            $vendorType = strtolower(
                trim((string) (
                    $validated['vendorType'] ?? ''
                ))
            );

            // Vendor Ledger

            $ledger = AccountLedgerName::query()
                ->select([
                    'id',
                    'name',
                    'code',
                    'company_id',
                    'classId',
                    'groupId',
                    'subGroupId',
                    'nature',
                    'opening_balance',
                    'current_balance',
                    'partyId',
                    'partyType',
                    'is_active',
                    'is_posting_allowed',
                ])
                ->where('id', $id)
                ->where('partyType', 'V')
                ->where('is_active', true)
                ->first();


            if (!$ledger) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Vendor payable ledger not found.',
                    'data' => null,
                ], 404);
            }

            $selectedCompany = null;

            if ($companyId !== null) {
                $selectedCompany = Company::query()
                    ->select([
                        'id',
                        'nameEn',
                    ])
                    ->find($companyId);
            }

            $companyName =
                $selectedCompany?->nameEn
                ?? 'All Companies';


            //SCM Vendor Information

            $vendor = [];

            try {
                $vendorResponse = Http::acceptJson()
                    ->timeout(30)
                    ->get(
                        rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
                    );

                if ($vendorResponse->successful()) {

                    $vendorData = $vendorResponse->json(
                        'data',
                        []
                    );

                    if (!is_array($vendorData)) {
                        $vendorData = [];
                    }

                    $matchedVendor = collect(
                        $vendorData
                    )->first(
                        function ($item) use ($ledger) {
                            return (int) (
                                $item['id'] ?? 0
                            ) === (int) $ledger->partyId;
                        }
                    );

                    if (is_array($matchedVendor)) {
                        $vendor = $matchedVendor;
                    }
                }
            } catch (\Throwable $e) {

                $vendor = [];
            }

            //Vendor Type

            $actualVendorType = strtolower(
                trim((string) (
                    $vendor['vendor_category']
                    ?? 'local'
                ))
            );


            if (
                $vendorType !== ''
                &&
                $vendorType !== $actualVendorType
            ) {
                return response()->json([
                    'status' => 'error',

                    'message' =>
                    'The selected Vendor does not belong to the selected Vendor Type.',

                    'data' => [
                        'selectedVendorType' =>
                        $vendorType,

                        'actualVendorType' =>
                        $actualVendorType,
                    ],
                ], 422);
            }

            //Vendor Common Info

            $vendorName =
                $vendor['legal_name']
                ?? $ledger->name;

            $vendorCode =
                $vendor['vendor_code']
                ?? $ledger->code;

            $vendorPhone =
                $vendor['phone']
                ?? null;


            //Opening Balance

            $openingBalance = (float) (
                $ledger->opening_balance ?? 0
            );

            // Previous APPROVED Transactions

            $previousTransactionQuery = Transaction::query()
                ->where(
                    'chartOfHeadId',
                    $ledger->id
                )
                ->whereDate(
                    'voucherDate',
                    '<',
                    $fromDate
                );


            if ($companyId !== null) {
                $previousTransactionQuery->where(
                    'companyId',
                    $companyId
                );
            }


            $previousTransaction =
                $previousTransactionQuery
                ->selectRaw(
                    '
                        COALESCE(SUM(debit), 0) AS total_debit,
                        COALESCE(SUM(credit), 0) AS total_credit
                        '
                )
                ->first();


            $previousDebit = (float) (
                $previousTransaction->total_debit ?? 0
            );

            $previousCredit = (float) (
                $previousTransaction->total_credit ?? 0
            );


            /*
            |--------------------------------------------------------------------------
            | Previous Approved Balance
            |--------------------------------------------------------------------------
            |
            | Payable Nature = Credit
            |
            | Opening + Credit - Debit
            |--------------------------------------------------------------------------
            */
            $previousBalance =
                $openingBalance
                + $previousCredit
                - $previousDebit;


            //Approved Transactions

            $transactionQuery = Transaction::query()
                ->select([
                    'id',
                    'chartOfHeadId',
                    'companyId',
                    'voucherNo',
                    'voucherType',
                    'voucherDate',
                    'note',
                    'debit',
                    'credit',
                    'status',
                    'createdBy',
                    'created_at',
                ])
                ->where(
                    'chartOfHeadId',
                    $ledger->id
                )
                ->whereBetween(
                    'voucherDate',
                    [
                        $fromDate,
                        $toDate,
                    ]
                );


            if ($companyId !== null) {
                $transactionQuery->where(
                    'companyId',
                    $companyId
                );
            }


            $transactions = $transactionQuery
                ->orderBy(
                    'voucherDate',
                    'asc'
                )
                ->orderBy(
                    'id',
                    'asc'
                )
                ->get();

            $pendingQuery = PaymentPayableInfo::query()
                ->select([
                    'id',
                    'companyId',
                    'voucherNo',
                    'paidType',
                    'chartOfHeadId',
                    'amount',
                    'paidDate',
                    'paymentType',
                    'paymentMode',
                    'paymentFor',
                    'note',
                    'status',
                    'created_at',
                ])
                ->where(
                    'paidType',
                    3
                )
                ->where(
                    'chartOfHeadId',
                    $ledger->partyId
                )
                ->whereIn(
                    'status',
                    [
                        0, // Pending
                        3, // Authorized
                    ]
                )
                ->whereBetween(
                    'paidDate',
                    [
                        $fromDate,
                        $toDate,
                    ]
                );


            /*
            |--------------------------------------------------------------------------
            | Optional Company Filter For Pending Data
            |--------------------------------------------------------------------------
            */
            if ($companyId !== null) {
                $pendingQuery->where(
                    'companyId',
                    $companyId
                );
            }


            $pendingPayables = $pendingQuery
                ->orderBy(
                    'paidDate',
                    'asc'
                )
                ->orderBy(
                    'id',
                    'asc'
                )
                ->get();

            $allCompanyIds = $transactions
                ->pluck('companyId')
                ->merge(
                    $pendingPayables->pluck(
                        'companyId'
                    )
                )
                ->filter()
                ->map(
                    fn($value) => (int) $value
                )
                ->unique()
                ->values();


            $companyNames = Company::query()
                ->whereIn(
                    'id',
                    $allCompanyIds
                )
                ->pluck(
                    'nameEn',
                    'id'
                );


            /*
            |--------------------------------------------------------------------------
            | Approved Running Balance
            |--------------------------------------------------------------------------
            */
            $runningBalance =
                $previousBalance;


            /*
            |--------------------------------------------------------------------------
            | Approved Report Data
            |--------------------------------------------------------------------------
            */
            $reportData = $transactions
                ->map(
                    function ($transaction) use (
                        &$runningBalance,
                        $ledger,
                        $companyNames,
                        $vendorName,
                        $vendorCode,
                        $vendorPhone
                    ) {

                        $debit = (float) (
                            $transaction->debit ?? 0
                        );

                        $credit = (float) (
                            $transaction->credit ?? 0
                        );


                        /*
                         * Payable:
                         * Credit increases
                         * Debit decreases
                         */
                        $runningBalance +=
                            $credit - $debit;


                        return [
                            'id' =>
                            (int) $transaction->id,

                            'chartOfHeadId' =>
                            (int) $transaction->chartOfHeadId,

                            'companyId' =>
                            (int) $transaction->companyId,

                            'companyName' =>
                            $companyNames->get(
                                (int) $transaction->companyId
                            )
                                ?? 'N/A',

                            'vendorName' =>
                            $vendorName,

                            'vendorCode' =>
                            $vendorCode,

                            'vendorPhone' =>
                            $vendorPhone,

                            'ledgerName' =>
                            $ledger->name,

                            'ledgerCode' =>
                            $ledger->code,

                            'voucherNo' =>
                            $transaction->voucherNo,

                            'voucherType' =>
                            $transaction->voucherType,

                            'voucherDate' =>
                            $transaction->voucherDate,

                            'note' =>
                            $transaction->note,

                            'debit' =>
                            $debit,

                            'credit' =>
                            $credit,

                            'runningBalance' =>
                            $runningBalance,

                            'status' =>
                            $transaction->status,

                            'statusName' =>
                            'Approved',
                        ];
                    }
                )
                ->values();


            /*
            |--------------------------------------------------------------------------
            | Approved Period Total
            |--------------------------------------------------------------------------
            */
            $periodDebit = (float) $transactions
                ->sum('debit');

            $periodCredit = (float) $transactions
                ->sum('credit');


            /*
            |--------------------------------------------------------------------------
            | Approved Closing Balance
            |--------------------------------------------------------------------------
            */
            $closingBalance =
                $previousBalance
                + $periodCredit
                - $periodDebit;

            $pendingRunningBalance = 0;


            // Pending Report Data

            $pendingData = $pendingPayables
                ->map(
                    function ($payment) use (
                        &$pendingRunningBalance,
                        $companyNames,
                        $vendorName,
                        $vendorCode,
                        $vendorPhone
                    ) {


                        $debit = (float) (
                            $payment->amount ?? 0
                        );

                        $credit = 0;

                        $pendingRunningBalance +=
                            $credit - $debit;


                        $statusName = match ((int) $payment->status) {
                            0 => 'Pending',
                            3 => 'Authorized',
                            default => 'Pending',
                        };


                        return [
                            'id' =>
                            (int) $payment->id,

                            'companyId' =>
                            (int) $payment->companyId,

                            'companyName' =>
                            $companyNames->get(
                                (int) $payment->companyId
                            )
                                ?? 'N/A',

                            'vendorName' =>
                            $vendorName,

                            'vendorCode' =>
                            $vendorCode,

                            'vendorPhone' =>
                            $vendorPhone,

                            'voucherNo' =>
                            $payment->voucherNo,

                            'voucherType' =>
                            'PaymentPayable',

                            'voucherDate' =>
                            $payment->paidDate,

                            'debit' =>
                            $debit,

                            'credit' =>
                            $credit,

                            'runningBalance' =>
                            $pendingRunningBalance,

                            'status' =>
                            (int) $payment->status,

                            'statusName' =>
                            $statusName,

                            'note' =>
                            'Payment Payable '
                                . strtolower($statusName)
                                . ' debit entry',

                            'originalNote' =>
                            $payment->note,
                        ];
                    }
                )
                ->values();

            $pendingDebit = (float) $pendingPayables
                ->sum('amount');

            $pendingCredit = 0;


            /*
            |--------------------------------------------------------------------------
            | Pending Net
            |--------------------------------------------------------------------------
            |
            | Payable Nature = Credit - Debit
            |--------------------------------------------------------------------------
            */
            $pendingNet =
                $pendingCredit
                - $pendingDebit;


            /*
            |--------------------------------------------------------------------------
            | Final Balance
            |--------------------------------------------------------------------------
            |
            | Approved Closing + Pending Net
            |--------------------------------------------------------------------------
            */
            $finalBalance =
                $closingBalance
                + $pendingNet;


            /*
            |--------------------------------------------------------------------------
            | Response
            |--------------------------------------------------------------------------
            */
            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor ledger report loaded successfully.',

                'data' => [

                    /*
                    |--------------------------------------------------------------------------
                    | Filters
                    |--------------------------------------------------------------------------
                    */
                    'filters' => [
                        'ledgerId' =>
                        (int) $ledger->id,

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $companyName,

                        'vendorType' =>
                        $vendorType !== ''
                            ? $vendorType
                            : null,

                        'fromDate' =>
                        $fromDate,

                        'toDate' =>
                        $toDate,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Vendor
                    |--------------------------------------------------------------------------
                    */
                    'vendor' => [
                        'id' =>
                        (int) $ledger->partyId,

                        'ledgerId' =>
                        (int) $ledger->id,

                        'vendorCode' =>
                        $vendorCode,

                        'legalName' =>
                        $vendorName,

                        'displayName' =>
                        $vendor['display_name']
                            ?? $ledger->name,

                        'phone' =>
                        $vendorPhone,

                        'email' =>
                        $vendor['email']
                            ?? null,

                        'type' =>
                        $actualVendorType,

                        'vendorCategory' =>
                        $actualVendorType,

                        'vendorBusinessType' =>
                        $vendor['vendor_type']
                            ?? null,

                        'status' =>
                        $vendor['status']
                            ?? (
                                $ledger->is_active
                                ? 'active'
                                : 'inactive'
                            ),

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $companyName,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Ledger
                    |--------------------------------------------------------------------------
                    */
                    'ledger' => [
                        'id' =>
                        (int) $ledger->id,

                        'name' =>
                        $ledger->name,

                        'code' =>
                        $ledger->code,

                        'ledgerCompanyId' =>
                        $ledger->company_id
                            ? (int) $ledger->company_id
                            : null,

                        'companyId' =>
                        $companyId,

                        'companyName' =>
                        $companyName,

                        'partyId' =>
                        (int) $ledger->partyId,

                        'partyType' =>
                        $ledger->partyType,

                        'classId' =>
                        (int) $ledger->classId,

                        'groupId' =>
                        (int) $ledger->groupId,

                        'subGroupId' =>
                        (int) $ledger->subGroupId,

                        'nature' =>
                        $ledger->nature,

                        'isActive' =>
                        (bool) $ledger->is_active,

                        'isPostingAllowed' =>
                        (bool) $ledger->is_posting_allowed,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Approved Summary
                    |--------------------------------------------------------------------------
                    */
                    'summary' => [
                        'openingBalance' =>
                        $openingBalance,

                        'previousDebit' =>
                        $previousDebit,

                        'previousCredit' =>
                        $previousCredit,

                        'previousBalance' =>
                        $previousBalance,

                        'periodDebit' =>
                        $periodDebit,

                        'periodCredit' =>
                        $periodCredit,

                        'closingBalance' =>
                        $closingBalance,
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Approved Transactions
                    |--------------------------------------------------------------------------
                    */
                    'reportData' =>
                    $reportData,


                    /*
                    |--------------------------------------------------------------------------
                    | Pending Summary
                    |--------------------------------------------------------------------------
                    */
                    'pendingSummary' => [
                        'pendingDebit' =>
                        $pendingDebit,

                        'pendingCredit' =>
                        $pendingCredit,

                        'pendingNet' =>
                        $pendingNet,

                        'approvedEndBalance' =>
                        $closingBalance,

                        'finalBalance' =>
                        $finalBalance,

                        'totalPending' =>
                        $pendingData->count(),
                    ],


                    /*
                    |--------------------------------------------------------------------------
                    | Pending / Authorized Data
                    |--------------------------------------------------------------------------
                    */
                    'pendingData' =>
                    $pendingData,
                ],

            ], 200);
        } catch (\Throwable $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Vendor ledger report.', 500);
        }
    }
    //
}
