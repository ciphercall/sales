<?php

namespace App\Http\Controllers\Api\Tally;

use App\Http\Controllers\Controller;
use App\Models\Dealer;
use App\Models\PaymentReceiveInfo;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TallyTransactionController extends Controller
{
    /**
     * Get approved Payment Receive transactions for Tally.
     *
     * Examples:
     *
     * GET /api/tally/all-transactions
     * GET /api/tally/all-transactions?companyId=3
     * GET /api/tally/all-transactions?startDate=2026-08-01&endDate=2026-08-31
     * GET /api/tally/all-transactions?voucherNo=PRI26080001
     */
    public function index(Request $request)
    {
        try {
            /*
             |--------------------------------------------------------------
             | Request validation
             |--------------------------------------------------------------
             */
            $request->validate([
                'companyId' => [
                    'nullable',
                    'integer',
                    'exists:companies,id',
                ],

                'voucherNo' => [
                    'nullable',
                    'string',
                    'max:100',
                ],

                'startDate' => [
                    'nullable',
                    'date',
                ],

                'endDate' => [
                    'nullable',
                    'date',
                    'after_or_equal:startDate',
                ],
            ]);

            /*
             |--------------------------------------------------------------
             | Get approved Payment Receive transactions
             |--------------------------------------------------------------
             */
            $query = Transaction::query()
                ->with([
                    'company',
                    'ledger.accountGroup',
                    'ledger.accountSubGroup',

                ])
                ->where('voucherType', 'PaymentReceive')
                ->where('status', 1);

            /*
             |--------------------------------------------------------------
             | Company filter
             |--------------------------------------------------------------
             */
            if ($request->filled('companyId')) {
                $query->where(
                    'companyId',
                    $request->companyId
                );
            }

            /*
             |--------------------------------------------------------------
             | Voucher filter
             |--------------------------------------------------------------
             */
            if ($request->filled('voucherNo')) {
                $query->where(
                    'voucherNo',
                    $request->voucherNo
                );
            }

            /*
             |--------------------------------------------------------------
             | Start date filter
             |--------------------------------------------------------------
             */
            if ($request->filled('startDate')) {
                $query->whereDate(
                    'voucherDate',
                    '>=',
                    $request->startDate
                );
            }

            /*
             |--------------------------------------------------------------
             | End date filter
             |--------------------------------------------------------------
             */
            if ($request->filled('endDate')) {
                $query->whereDate(
                    'voucherDate',
                    '<=',
                    $request->endDate
                );
            }

            /*
             |--------------------------------------------------------------
             | Load all approved transactions
             |--------------------------------------------------------------
             */
            $transactions = $query
                ->orderBy('voucherDate')
                ->orderBy('voucherNo')
                ->orderByDesc('debit')
                ->get();

            /*
             |--------------------------------------------------------------
             | Get unique voucher numbers
             |--------------------------------------------------------------
             */
            $voucherNumbers = $transactions
                ->pluck('voucherNo')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Get unique company IDs
             |--------------------------------------------------------------
             */
            $companyIds = $transactions
                ->pluck('companyId')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Get corresponding Payment Receive records
             |--------------------------------------------------------------
             */
            $paymentReceives = PaymentReceiveInfo::query()
                ->with([
                    'pFor',
                    'payConcern',
                ])
                ->whereIn(
                    'voucherNo',
                    $voucherNumbers
                )
                ->whereIn(
                    'companyId',
                    $companyIds
                )
                ->where('status', 1)
                ->get()
                ->keyBy(function ($payment) {
                    return $payment->companyId
                        . '|'
                        . $payment->voucherNo;
                });

            /*
             |--------------------------------------------------------------
             | Get Dealer IDs from ledger partyId
             |--------------------------------------------------------------
             */
            $dealerIds = $transactions
                ->filter(function ($transaction) {
                    $partyType = strtoupper(
                        (string) data_get(
                            $transaction,
                            'ledger.partyType',
                            ''
                        )
                    );

                    return $partyType === 'D';
                })
                ->pluck('ledger.partyId')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Load Dealer codes
             |--------------------------------------------------------------
             */
            $dealers = Dealer::query()
                ->whereIn('id', $dealerIds)
                ->get([
                    'id',
                    'dealerCode',
                ])
                ->keyBy('id');

            /*
             |--------------------------------------------------------------
             | Transform into Tally JSON format
             |--------------------------------------------------------------
             */
            $allTransactionDetails = $transactions
                ->map(function ($transaction) use (
                    $paymentReceives,
                    $dealers
                ) {
                    /*
                     |------------------------------------------------------
                     | Match Payment Receive by company and voucher
                     |------------------------------------------------------
                     */
                    $paymentKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $paymentReceive = $paymentReceives->get(
                        $paymentKey
                    );

                    /*
                     |------------------------------------------------------
                     | Cheque/reference number
                     |------------------------------------------------------
                     */
                    $chequeNumber = '';

                    if ($paymentReceive) {
                        $chequeNumber =
                            $paymentReceive->checkNo
                            ?: $paymentReceive->trxId
                            ?: '';
                    }

                    /*
                     |------------------------------------------------------
                     | Payment For name
                     |
                     | Example:
                     | Egg
                     |------------------------------------------------------
                     */
                    $paymentForName = trim(
                        (string) data_get(
                            $paymentReceive,
                            'pFor.name',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Receive Type name
                     |
                     | 1 = Dealer
                     | 2 = Employee
                     |------------------------------------------------------
                     */
                    $recTypeName = '';

                    if ($paymentReceive) {
                        if ((int) $paymentReceive->recType === 1) {
                            $recTypeName = 'Dealer';
                        } elseif (
                            (int) $paymentReceive->recType === 2
                        ) {
                            $recTypeName = 'Employee';
                        }
                    }

                    /*
                     |------------------------------------------------------
                     | Payment Concern employee name
                     |
                     | Example:
                     | Kamal Hossen
                     |------------------------------------------------------
                     */
                    $paymentConcernName = trim(
                        (string) data_get(
                            $paymentReceive,
                            'payConcern.employeeName',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Payment Concern employee ID
                     |
                     | Example:
                     | 125
                     |------------------------------------------------------
                     */
                    $paymentConcernEmployeeId = trim(
                        (string) data_get(
                            $paymentReceive,
                            'payConcern.employeeId',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Payment Concern text
                     |
                     | Example:
                     | Kamal Hossen (emp-125)
                     |------------------------------------------------------
                     */
                    $paymentConcernText = $paymentConcernName;

                    if ($paymentConcernEmployeeId !== '') {
                        $paymentConcernText .= ' (emp-'
                            . $paymentConcernEmployeeId
                            . ')';
                    }

                    /*
                     |------------------------------------------------------
                     | Payment note
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) data_get(
                            $paymentReceive,
                            'note',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Narration
                     |
                     | Exact format:
                     | Egg-Dealer-Kamal Hossen (emp-125)-(Egg)
                     |------------------------------------------------------
                     */
                    $narration = $paymentForName
                        . '-'
                        . $recTypeName
                        . '-'
                        . $paymentConcernText
                        . '-('
                        . $note
                        . ')';

                    /*
                     |------------------------------------------------------
                     | Basic ledger name
                     |------------------------------------------------------
                     */
                    $ledgerName = trim(
                        (string) data_get(
                            $transaction,
                            'ledger.name',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Ledger party type
                     |------------------------------------------------------
                     */
                    $partyType = strtoupper(
                        (string) data_get(
                            $transaction,
                            'ledger.partyType',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Ledger party ID
                     |------------------------------------------------------
                     */
                    $partyId = data_get(
                        $transaction,
                        'ledger.partyId'
                    );

                    /*
                     |------------------------------------------------------
                     | Add dealer code without brackets
                     |
                     | Exact format:
                     | Mayer doya Hotel ( Bosila) DLR261242
                     |------------------------------------------------------
                     */
                    if (
                        $partyType === 'D'
                        && !empty($partyId)
                    ) {
                        $dealer = $dealers->get($partyId);

                        $dealerCode = trim(
                            (string) (
                                $dealer->dealerCode
                                ?? ''
                            )
                        );

                        if ($dealerCode !== '') {
                            $ledgerName .= ' ' . $dealerCode;
                        }
                    }

                    /*
                     |------------------------------------------------------
                     | Final Tally transaction row
                     |------------------------------------------------------
                     */
                    return [
                        'companyname' => (string) (
                            data_get(
                                $transaction,
                                'company.nameEn'
                            )
                            ?? data_get(
                                $transaction,
                                'company.name'
                            )
                            ?? ''
                        ),

                        'TrasnsDate' =>
                            $this->formatTallyDate(
                                $transaction->voucherDate
                            ),

                        'TrasnsType' => 'Receipt',

                        'TrasnsNumber' => (string) (
                            $transaction->voucherNo
                            ?? ''
                        ),

                        'LedgerName' => $ledgerName,

                        'Ledgergroup' => (string) data_get(
                            $transaction,
                            'ledger.accountSubGroup.name',
                            ''
                        ),

                        'Ledgeraddrs' => (string) data_get(
                            $transaction,
                            'ledger.description',
                            ''
                        ),

                        'chqno' => (string) $chequeNumber,

                        'narration' => $narration,

                        'DrAmt' => round(
                            (float) (
                                $transaction->debit
                                ?? 0
                            ),
                            2
                        ),

                        'CrAmt' => round(
                            (float) (
                                $transaction->credit
                                ?? 0
                            ),
                            2
                        ),
                    ];
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Success response
             |--------------------------------------------------------------
             */
            return response()->json([
                'status' => 200,

                'message' => 'Success',

                'trx_id' => (string) Str::uuid(),

                'data' => [
                    'AllTransactionDetails' =>
                        $allTransactionDetails,
                ],
            ], 200);

        } catch (
            \Illuminate\Validation\ValidationException $e
        ) {
            throw $e;

        } catch (\Throwable $e) {
            report($e);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Tally transactions.', 500);
        }
    }

    /**
     * Convert database date into Tally date format.
     *
     * Output:
     * DD-MM-YYYY
     */
    private function formatTallyDate($date): string
    {
        if (empty($date)) {
            return '';
        }

        try {
            return Carbon::parse($date)->format(
                'd-m-Y'
            );
        } catch (\Throwable $e) {
            return (string) $date;
        }
    }
}