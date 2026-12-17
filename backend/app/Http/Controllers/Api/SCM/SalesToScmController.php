<?php

namespace App\Http\Controllers\Api\SCM;

use App\Http\Controllers\Controller;
use App\Models\AccountLedgerName;
use App\Services\CacheService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Http;
use App\Models\LabourDetail;
use App\Models\LabourInfo;
use App\Models\InvoiceWisePaymentReceive;
use Illuminate\Support\Facades\Validator;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use Illuminate\Validation\ValidationException;

use Throwable;

class SalesToScmController extends Controller
{
    protected CacheService $cacheService;
    protected $accountCredit;
    protected $accountDebit;

    public function __construct(
        CacheService $cacheService,
        AccountsCreditService $accountCredit,
        AccountsDebitService $accountDebit
    ) {
        $this->cacheService = $cacheService;
        $this->accountCredit = $accountCredit;
        $this->accountDebit = $accountDebit;
    }


    public function store000(Request $request)
    {
        $validated = $request->validate([
            'vendorId' => [
                'required',
                'integer',

                Rule::unique(
                    'account_ledger_name',
                    'partyId'
                )->where(function ($query) use ($request) {
                    return $query
                        ->where('partyType', 'V')
                        ->where(
                            'company_id',
                            $request->companyId
                        );
                }),
            ],

            'vendorCode' => [
                'required',
                'string',
                'max:100',

                Rule::unique(
                    'account_ledger_name',
                    'code'
                )->where(function ($query) use ($request) {
                    return $query
                        ->where('partyType', 'V')
                        ->where(
                            'company_id',
                            $request->companyId
                        );
                }),
            ],

            'vendorName' => [
                'required',
                'string',
                'max:255',
            ],

            'companyId' => [
                'required',
                'integer',
            ],

            'openingBalance' => [
                'nullable',
                'numeric',
            ],
        ]);

        DB::beginTransaction();

        try {
            $openingBalance = (float) (
                $validated['openingBalance'] ?? 0
            );

            $ledger = new AccountLedgerName();

            /*
             * Vendor information
             */
            $ledger->name =
                $validated['vendorName'];

            $ledger->code =
                $validated['vendorCode'];

            /*
             * Account structure
             *
             * Class ID    : 2 = Liabilities
             * Group ID    : 5 = Current Liabilities
             * Subgroup ID : 1 = Account Payable
             */
            $ledger->classId = 2;
            $ledger->groupId = 5;
            $ledger->subGroupId = 1;

            $ledger->description =
                'SCM Vendor Payable Account';


            $ledger->company_id =
                $validated['companyId'];

            /*
             * Payable account nature
             */
            $ledger->nature = 'Credit';

            /*
             * Vendor opening balance
             */
            $ledger->opening_balance =
                $openingBalance;

            $ledger->current_balance =
                $openingBalance;

            /*
             * Ledger status
             */
            $ledger->is_active = true;
            $ledger->is_posting_allowed = true;

            /*
             * SCM Vendor reference
             */
            $ledger->partyId =
                $validated['vendorId'];

            $ledger->partyType = 'V';

            $ledger->save();

            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor payable ledger created successfully.',

                'data' => $ledger->fresh(),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'vendorId' => [
                'required',
                'integer',

                Rule::unique(
                    'account_ledger_name',
                    'partyId'
                )->where(function ($query) {
                    return $query
                        ->where('partyType', 'V');
                }),
            ],

            'vendorCode' => [
                'required',
                'string',
                'max:100',

                Rule::unique(
                    'account_ledger_name',
                    'code'
                )->where(function ($query) {
                    return $query
                        ->where('partyType', 'V');
                }),
            ],

            'vendorName' => [
                'required',
                'string',
                'max:255',
            ],

            'companyId' => [
                'nullable',
                'integer',
            ],

            'openingBalance' => [
                'nullable',
                'numeric',
            ],
        ]);

        DB::beginTransaction();

        try {
            $openingBalance = (float) (
                $validated['openingBalance'] ?? 0
            );

            $ledger = new AccountLedgerName();

            /*
         * Vendor information
         */
            $ledger->name =
                $validated['vendorName'];

            $ledger->code =
                $validated['vendorCode'];

            /*
         * Account structure
         *
         * Class ID    : 2 = Liabilities
         * Group ID    : 5 = Current Liabilities
         * Subgroup ID : 1 = Account Payable
         */
            $ledger->classId = 2;
            $ledger->groupId = 5;
            $ledger->subGroupId = 1;

            $ledger->description =
                'SCM Vendor Payable Account';


            $ledger->company_id =
                $validated['companyId'] ?? null;

            /*
         * Payable account nature
         */
            $ledger->nature = 'Credit';

            /*
         * Vendor opening balance
         */
            $ledger->opening_balance =
                $openingBalance;

            $ledger->current_balance =
                $openingBalance;

            /*
         * Ledger status
         */
            $ledger->is_active = true;
            $ledger->is_posting_allowed = true;

            /*
         * SCM Vendor reference
         */
            $ledger->partyId =
                $validated['vendorId'];

            $ledger->partyType = 'V';

            $ledger->save();

            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor payable ledger created successfully.',

                'data' => $ledger->fresh(),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function update(
        Request $request,
        string $vendorId
    ) {

        $existingLedgerId = AccountLedgerName::where(
            'partyId',
            $vendorId
        )
            ->where('partyType', 'V')
            ->value('id');

        $validated = $request->validate([
            'vendorCode' => [
                'required',
                'string',
                'max:100',

                Rule::unique(
                    'account_ledger_name',
                    'code'
                )
                    ->where(function ($query) {
                        return $query
                            ->where('partyType', 'V');
                    })
                    ->ignore($existingLedgerId),
            ],

            'vendorName' => [
                'required',
                'string',
                'max:255',
            ],

            'companyId' => [
                'nullable',
                'integer',
            ],

            'openingBalance' => [
                'nullable',
                'numeric',
            ],
        ]);

        DB::beginTransaction();

        try {
            $ledger = AccountLedgerName::where(
                'partyId',
                $vendorId
            )
                ->where('partyType', 'V')
                ->lockForUpdate()
                ->first();

            if (!$ledger) {
                DB::rollBack();

                return response()->json([
                    'status' => 'error',

                    'message' =>
                    'Vendor payable ledger not found.',
                ], 404);
            }


            $oldOpeningBalance = (float) (
                $ledger->opening_balance ?? 0
            );


            $newOpeningBalance = array_key_exists(
                'openingBalance',
                $validated
            )
                ? (float) (
                    $validated['openingBalance'] ?? 0
                )
                : $oldOpeningBalance;


            $openingBalanceDifference =
                $newOpeningBalance - $oldOpeningBalance;

            /*
             * Vendor ledger information update
             */
            $ledger->name =
                $validated['vendorName'];

            $ledger->code =
                $validated['vendorCode'];

            /*
             * Account Payable mapping
             */
            $ledger->classId = 2;
            $ledger->groupId = 5;
            $ledger->subGroupId = 1;

            $ledger->description =
                'SCM Vendor Payable Account';

            $ledger->nature = 'Credit';

            /*
             * Balance update
             */
            $ledger->opening_balance =
                $newOpeningBalance;

            $ledger->current_balance =
                (float) ($ledger->current_balance ?? 0)
                + $openingBalanceDifference;

            /*
             * SCM Vendor reference
             */
            $ledger->partyId =
                (int) $vendorId;

            $ledger->partyType = 'V';


            $ledger->company_id =
                $validated['companyId'] ?? null;

            /*
             * Ledger status
             */
            $ledger->is_active = true;
            $ledger->is_posting_allowed = true;

            $ledger->save();

            $this->cacheService->clearAllCache();

            DB::commit();

            return response()->json([
                'status' => 'success',

                'message' =>
                'Vendor payable ledger updated successfully.',

                'data' => $ledger->fresh(),
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    //setPaymentInvoice
    public function setPaymentInvoice(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'paymentReceiveId' => [
                'required',
                'integer',
            ],
            'saleInvoiceId' => [
                'required',
                'integer',
            ],
            'dueAmount' => [
                'required',
                'numeric',
                'min:0',
            ],
            'paidAmount' => [
                'required',
                'numeric',
                'min:0',
            ],
            'paidDate' => [
                'required',
                'date',
            ],
            'status' => [
                'required',
                'string',
                'max:30',
            ],
            'note' => [
                'nullable',
                'string',
                'max:1000',
            ],
            'invoiceType' => [
                'required',
                'integer',
            ],
            'dealerId' => [
                'nullable',
                'integer',
            ],
            'voucherNumber' => [
                'nullable',
                'string',
                'max:100',
            ],
            'invoiceDate' => [
                'nullable',
                'date',
            ],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            $data = $validator->validated();

            $paymentInvoice = InvoiceWisePaymentReceive::create([
                'paymentReceiveId' => $data['paymentReceiveId'],
                'saleInvoiceId'    => $data['saleInvoiceId'],
                'dueAmount'        => round(
                    (float) $data['dueAmount'],
                    2
                ),
                'paidAmount'       => round(
                    (float) $data['paidAmount'],
                    2
                ),
                'paidDate'         => $data['paidDate'],
                'note'             => $data['note'] ?? null,
                'status'           => $data['status'],
                'invoiceType'      => $data['invoiceType'],
                'dealerId'         => $data['dealerId'] ?? null,
                'voucherNumber'    => $data['voucherNumber'] ?? null,
                'invoiceDate'      => $data['invoiceDate'] ?? null,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Invoice-wise payment created successfully.',
                'data'    => $paymentInvoice,
            ], 201);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Invoice-wise payment could not be created.', 500);
        }
    }

    // labourBill
    public function addLabourDetail(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'labourId'        => 'required|integer',
            'depotId'         => 'required|integer',
            'transactionId'   => 'required',
            'transactionType' => 'required|string|max:100',
            'workType'        => 'required|string|max:100',
            'tDate'           => 'required|date',
            'qty'             => 'required|numeric|min:0',
            'status'          => 'required|string|max:30',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            $labourDetail = DB::transaction(function () use ($request) {
                $labourInfo = LabourInfo::query()
                    ->where('id', $request->labourId)
                    ->first();

                if (!$labourInfo) {
                    throw new \Exception(
                        'Labour information not found for labourId: ' .
                            $request->labourId
                    );
                }

                $qty = (float) $request->qty;
                $fPrice = (float) ($labourInfo->fPrice ?? 0);
                $bAmount = $fPrice * $qty;

                return LabourDetail::create([
                    'labourId'        => $request->labourId,
                    'depotId'         => $request->depotId,
                    'unitId'          => 1,
                    'transactionId'   => $request->transactionId,
                    'transactionType' => $request->transactionType,
                    'workType'        => $request->workType,
                    'tDate'           => $request->tDate,
                    'qty'             => $qty,
                    'bAmount'         => $bAmount,
                    'status'          => $request->status,
                    'crBy'  => $request->crBy,
                    'appBy' => $request->appBy,
                ]);
            });

            return response()->json([
                'success' => true,
                'message' => 'Labour detail created successfully.',
                'data'    => $labourDetail,
            ], 201);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    //Debit & Credit
    public function postPurchaseAccounts(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'purchaseId' => [
                'required',
                'integer',
            ],
            'vendorId' => [
                'required',
                'integer',
            ],
            'vendorAmount' => [
                'required',
                'numeric',
                'gt:0',
            ],
            'voucherNo' => [
                'required',
                'string',
                'max:100',
            ],
            'voucherType' => [
                'required',
                'string',
                'max:100',
            ],
            'voucherDate' => [
                'required',
                'date',
            ],
            'invoiceNo' => [
                'nullable',
                'string',
                'max:100',
            ],
            'invoiceDate' => [
                'nullable',
                'date',
            ],
            'note' => [
                'nullable',
                'string',
                'max:1000',
            ],

            /*
             * Purchase-related All ledger
             */
            'ledgerEntries' => [
                'required',
                'array',
                'min:1',
            ],
            'ledgerEntries.*.ledgerId' => [
                'required',
                'integer',
            ],
            'ledgerEntries.*.debit' => [
                'nullable',
                'numeric',
                'min:0',
            ],
            'ledgerEntries.*.credit' => [
                'nullable',
                'numeric',
                'min:0',
            ],
            'ledgerEntries.*.note' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            $result = DB::transaction(function () use ($request) {
                /*
                 * Demo Trading Ltd.
                 */
                $companyId = 3;

                $purchaseId = (int) $request->purchaseId;
                $vendorId = (int) $request->vendorId;

                $vendorAmount = round(
                    (float) $request->vendorAmount,
                    2
                );

                $voucherNo = trim($request->voucherNo);
                $voucherType = trim($request->voucherType);
                $voucherDate = $request->voucherDate;

                $defaultNote = $request->note
                    ?: "Purchase posting #{$purchaseId}";

                /*
                 * Vendor payable ledger।
                 *
                 * partyId   = SCM vendor ID
                 * partyType = V
                 * companyId = 3
                 */
                $vendorHead = AccountLedgerName::query()
                    ->where('partyId', $vendorId)
                    ->where('partyType', 'V')
                    ->where('company_id', $companyId)
                    ->lockForUpdate()
                    ->first();

                if (!$vendorHead) {
                    throw ValidationException::withMessages([
                        'vendorId' => [
                            "Company 3 vendor payable ledger was not found " .
                                "for vendorId: {$vendorId}.",
                        ],
                    ]);
                }

                $totalDebit = 0;
                $otherTotalCredit = 0;
                $postedEntries = [];

                /*
                 * Purchase/Inventory/Expense/Tax/Discount
                 * ledger entries posting।
                 */
                foreach ($request->ledgerEntries as $index => $entry) {
                    $ledgerId = (int) $entry['ledgerId'];

                    $debit = round(
                        (float) ($entry['debit'] ?? 0),
                        2
                    );

                    $credit = round(
                        (float) ($entry['credit'] ?? 0),
                        2
                    );

                    if ($debit <= 0 && $credit <= 0) {
                        throw ValidationException::withMessages([
                            "ledgerEntries.{$index}" => [
                                'Debit or credit amount must be greater than zero.',
                            ],
                        ]);
                    }

                    if ($debit > 0 && $credit > 0) {
                        throw ValidationException::withMessages([
                            "ledgerEntries.{$index}" => [
                                'The same ledger line cannot contain both ' .
                                    'debit and credit.',
                            ],
                        ]);
                    }

                    $ledgerHead = AccountLedgerName::query()
                        ->where('id', $ledgerId)
                        ->where('company_id', $companyId)
                        ->lockForUpdate()
                        ->first();

                    if (!$ledgerHead) {
                        throw ValidationException::withMessages([
                            "ledgerEntries.{$index}.ledgerId" => [
                                "Ledger ID {$ledgerId} was not found " .
                                    "under company ID {$companyId}.",
                            ],
                        ]);
                    }

                    if (
                        (int) $ledgerHead->id ===
                        (int) $vendorHead->id
                    ) {
                        throw ValidationException::withMessages([
                            "ledgerEntries.{$index}.ledgerId" => [
                                'Do not provide the vendor payable ledger ' .
                                    'inside ledgerEntries. It is posted automatically.',
                            ],
                        ]);
                    }

                    $entryNote = $entry['note'] ?? $defaultNote;

                    if ($debit > 0) {
                        $this->accountDebit->setDebitData(
                            chartOfHeadId: $ledgerHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: $entryNote,
                            debit: $debit
                        );

                        $this->updateLedgerCurrentBalance(
                            $ledgerHead,
                            'debit',
                            $debit
                        );

                        $totalDebit += $debit;
                    }

                    if ($credit > 0) {
                        $this->accountCredit->setCreditData(
                            chartOfHeadId: $ledgerHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: $entryNote,
                            credit: $credit
                        );

                        $this->updateLedgerCurrentBalance(
                            $ledgerHead,
                            'credit',
                            $credit
                        );

                        $otherTotalCredit += $credit;
                    }

                    $postedEntries[] = [
                        'ledgerId'     => $ledgerHead->id,
                        'ledgerName'   => $ledgerHead->name ?? null,
                        'nature'       => $ledgerHead->nature ?? null,
                        'debit'        => $debit,
                        'credit'       => $credit,
                        'newBalance'   => round(
                            (float) $ledgerHead->fresh()->current_balance,
                            2
                        ),
                        'note'         => $entryNote,
                    ];
                }

                /*
                 * Vendor Payable automatic Credit।
                 */
                $totalCredit = round(
                    $otherTotalCredit + $vendorAmount,
                    2
                );

                $totalDebit = round($totalDebit, 2);

                /*
                 * Journal must be balanced।
                 */
                if (abs($totalDebit - $totalCredit) > 0.01) {
                    throw ValidationException::withMessages([
                        'ledgerEntries' => [
                            "Unbalanced purchase journal. " .
                                "Total debit is {$totalDebit} and " .
                                "total credit is {$totalCredit}.",
                        ],
                    ]);
                }

                $this->accountCredit->setCreditData(
                    chartOfHeadId: $vendorHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: $defaultNote,
                    credit: $vendorAmount
                );

                $this->updateLedgerCurrentBalance(
                    $vendorHead,
                    'credit',
                    $vendorAmount
                );

                return [
                    'companyId' => $companyId,
                    'purchaseId' => $purchaseId,

                    'vendor' => [
                        'vendorId'      => $vendorId,
                        'vendorHeadId'  => $vendorHead->id,
                        'vendorName'    => $vendorHead->name ?? null,
                        'partyType'     => $vendorHead->partyType,
                        'nature'        => $vendorHead->nature ?? null,
                        'credit'        => $vendorAmount,
                        'newBalance'    => round(
                            (float) $vendorHead->fresh()->current_balance,
                            2
                        ),
                    ],

                    'ledgerEntries' => $postedEntries,

                    'totalDebit' => $totalDebit,
                    'totalCredit' => $totalCredit,

                    'voucherNo' => $voucherNo,
                    'voucherType' => $voucherType,
                    'voucherDate' => $voucherDate,
                    'invoiceNo' => $request->invoiceNo,
                    'invoiceDate' => $request->invoiceDate,
                    'note' => $defaultNote,
                ];
            });

            return response()->json([
                'success' => true,
                'message' =>
                'Company 3 purchase accounts posted successfully.',
                'data' => $result,
            ], 201);
        } catch (ValidationException $exception) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $exception->errors(),
            ], 422);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Company 3 purchase accounts could not be posted.', 500);
        }
    }

    /// update
    private function updateLedgerCurrentBalance(
        AccountLedgerName $ledger,
        string $entryType,
        float $amount
    ): void {
        $nature = strtolower(
            trim((string) $ledger->nature)
        );

        $currentBalance = (float) (
            $ledger->current_balance ?? 0
        );

        /*
         * Debit nature:
         * Debit হলে বাড়বে, Credit হলে কমবে।
         *
         * Credit nature:
         * Credit হলে বাড়বে, Debit হলে কমবে।
         */
        if ($nature === 'debit') {
            $newBalance = $entryType === 'debit'
                ? $currentBalance + $amount
                : $currentBalance - $amount;
        } elseif ($nature === 'credit') {
            $newBalance = $entryType === 'credit'
                ? $currentBalance + $amount
                : $currentBalance - $amount;
        } else {
            throw ValidationException::withMessages([
                'ledgerNature' => [
                    "Ledger ID {$ledger->id} has invalid nature: " .
                        ($ledger->nature ?? 'NULL'),
                ],
            ]);
        }

        $ledger->update([
            'current_balance' => round($newBalance, 2),
        ]);

        $ledger->refresh();
    }

    ///

    //// payable
    public function getScmVendors()
    {
        $response = Http::acceptJson()->get(
            rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
        );

        if (!$response->successful()) {
            return response()->json([
                'message' =>
                'Failed to load SCM vendors.',
                'data' => [],
            ], $response->status());
        }

        return response()->json(
            $response->json(),
            200
        );
    }


    //vendor ledger

    public function getScmVendorsReport000(Request $request)
    {
        $validated = $request->validate([
            'companyId' => [
                'required',
                'integer',
            ],
        ]);

        try {
            $response = Http::acceptJson()
                ->timeout(30)
                ->get(
                    rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
                );

            if (!$response->successful()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Failed to load SCM vendors.',
                    'data' => [],
                ], $response->status());
            }

            /*
             * External SCM vendors party/vendor ID wise
             */
            $externalVendors = collect(
                $response->json('data', [])
            )->keyBy(
                fn($vendor) => (string) ($vendor['id'] ?? '')
            );

            /*
             * Selected company-এর local vendor ledgers।
             */
            $vendorLedgers = AccountLedgerName::query()
                ->where('partyType', 'V')
                ->where('company_id', $validated['companyId'])
                ->where('is_active', true)
                ->orderBy('name')
                ->get();


            $vendors = $vendorLedgers
                ->map(function ($ledger) use ($externalVendors) {
                    $externalVendor = $externalVendors->get(
                        (string) $ledger->partyId,
                        []
                    );

                    return [
                        // SCM vendor ID
                        'id' => $ledger->partyId,

                        // Report API-এর জন্য AccountLedgerName ID
                        'ledgerId' => $ledger->id,

                        'vendor_code' =>
                        $externalVendor['vendor_code']
                            ?? $ledger->code,

                        'legal_name' =>
                        $externalVendor['legal_name']
                            ?? $ledger->name,

                        'display_name' =>
                        $externalVendor['display_name']
                            ?? $ledger->name,

                        'phone' =>
                        $externalVendor['phone']
                            ?? null,

                        'email' =>
                        $externalVendor['email']
                            ?? null,

                        'vendor_category' =>
                        $externalVendor['vendor_category']
                            ?? null,

                        'vendor_type' =>
                        $externalVendor['vendor_type']
                            ?? null,

                        'status' =>
                        $externalVendor['status']
                            ?? 'active',

                        'ledgerName' => $ledger->name,
                        'ledgerCode' => $ledger->code,

                        'openingBalance' => (float) (
                            $ledger->opening_balance ?? 0
                        ),

                        'currentBalance' => (float) (
                            $ledger->current_balance ?? 0
                        ),
                    ];
                })
                ->values();

            return response()->json([
                'status' => 'success',
                'message' => 'SCM vendors loaded successfully.',
                'data' => $vendors,
            ], 200);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function getScmVendorsReport(Request $request)
    {
        try {
            /*
         * SCM API থেকে সব Vendor নেওয়া হচ্ছে।
         */
            $response = Http::acceptJson()
                ->timeout(30)
                ->get(
                    rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
                );

            /*
         * SCM API fail করলেও local Vendor Ledger
         * দেখানো হবে।
         */
            $externalVendorData = [];

            if ($response->successful()) {
                $externalVendorData = $response->json(
                    'data',
                    []
                );

                if (!is_array($externalVendorData)) {
                    $externalVendorData = [];
                }
            }

            /*
         * SCM Vendor ID দিয়ে indexed করা হচ্ছে।
         */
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

            /*
         * সব company-এর active Vendor Ledger।
         *
         * কোনো companyId dependency নেই।
         */
            $vendorLedgers = AccountLedgerName::query()
                ->leftJoin(
                    'companies as c',
                    'account_ledger_name.company_id',
                    '=',
                    'c.id'
                )
                ->select([
                    'account_ledger_name.id',
                    'account_ledger_name.name',
                    'account_ledger_name.code',
                    'account_ledger_name.company_id',
                    'account_ledger_name.partyId',
                    'account_ledger_name.partyType',
                    'account_ledger_name.nature',
                    'account_ledger_name.opening_balance',
                    'account_ledger_name.current_balance',
                    'account_ledger_name.is_active',
                    'account_ledger_name.is_posting_allowed',

                    'c.nameEn as companyName',
                ])
                ->where(
                    'account_ledger_name.partyType',
                    'V'
                )
                ->where(
                    'account_ledger_name.is_active',
                    true
                )
                ->orderBy(
                    'account_ledger_name.name',
                    'asc'
                )
                ->get();

            /*
         * Local Ledger এবং SCM Vendor merge।
         */
            $vendors = $vendorLedgers
                ->map(function ($ledger) use (
                    $externalVendors
                ) {
                    $externalVendor = $externalVendors->get(
                        (string) $ledger->partyId,
                        []
                    );

                    if (!is_array($externalVendor)) {
                        $externalVendor = [];
                    }

                    return [
                        /*
                     * SCM Vendor ID
                     */
                        'id' =>
                        (int) $ledger->partyId,

                        'vendorId' =>
                        (int) $ledger->partyId,

                        /*
                     * AccountLedgerName ID
                     */
                        'ledgerId' =>
                        (int) $ledger->id,

                        'vendor_code' =>
                        $externalVendor['vendor_code']
                            ?? $ledger->code,

                        'legal_name' =>
                        $externalVendor['legal_name']
                            ?? $ledger->name,

                        'display_name' =>
                        $externalVendor['display_name']
                            ?? $ledger->name,

                        'phone' =>
                        $externalVendor['phone']
                            ?? null,

                        'email' =>
                        $externalVendor['email']
                            ?? null,

                        /*
                     * local / fixed / foreign
                     */
                        'vendor_category' =>
                        $externalVendor['vendor_category']
                            ?? 'local',

                        /*
                     * reseller / supplier etc.
                     */
                        'vendor_type' =>
                        $externalVendor['vendor_type']
                            ?? null,

                        'status' =>
                        $externalVendor['status']
                            ?? 'active',

                        'companyId' =>
                        (int) $ledger->company_id,

                        'companyName' =>
                        $ledger->companyName
                            ?? 'N/A',

                        'ledgerName' =>
                        $ledger->name,

                        'ledgerCode' =>
                        $ledger->code,

                        'nature' =>
                        $ledger->nature,

                        'openingBalance' =>
                        (float) (
                            $ledger->opening_balance ?? 0
                        ),

                        'currentBalance' =>
                        (float) (
                            $ledger->current_balance ?? 0
                        ),

                        'isPostingAllowed' =>
                        (bool) $ledger->is_posting_allowed,
                    ];
                })
                ->values();

            return response()->json([
                'status' => 'success',

                'message' =>
                'SCM Vendor Ledgers loaded successfully.',

                'data' =>
                $vendors,
            ], 200);
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load SCM Vendor Ledgers.', 500);
        }
    }
}
