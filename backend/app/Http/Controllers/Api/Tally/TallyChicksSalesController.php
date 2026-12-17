<?php

namespace App\Http\Controllers\Api\Tally;

use App\Http\Controllers\Controller;
use App\Models\ChicksSales;
use App\Models\Dealer;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TallyChicksSalesController extends Controller
{
    /**
     * Examples:
     *
     * GET /api/tally/chicks-sales
     * GET /api/tally/chicks-sales?companyId=3
     * GET /api/tally/chicks-sales?chicksId=CSO260812129
     * GET /api/tally/chicks-sales?startDate=2026-08-01&endDate=2026-08-31
     */
    public function index(Request $request)
    {
        try {
            /*
             |--------------------------------------------------------------
             | Validation
             |--------------------------------------------------------------
             */
            $request->validate([
                'companyId' => [
                    'nullable',
                    'integer',
                    'exists:companies,id',
                ],

                'chicksId' => [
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
             | Load Chicks Sales accounting transactions
             |--------------------------------------------------------------
             */
            $query = Transaction::query()
                ->with([
                    'company',
                    'ledger.accountGroup',
                    'ledger.accountSubGroup',
                ])
                ->where(
                    'voucherType',
                    'ChicksSalesOrder'
                )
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
             | Chicks ID/Voucher filter
             |--------------------------------------------------------------
             */
            if ($request->filled('chicksId')) {
                $query->where(
                    'voucherNo',
                    $request->chicksId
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
             | Execute transaction query
             |--------------------------------------------------------------
             */
            $transactions = $query
                ->orderBy('voucherDate')
                ->orderBy('voucherNo')
                ->orderByDesc('debit')
                ->get();

            /*
             |--------------------------------------------------------------
             | Get unique Chicks IDs
             |--------------------------------------------------------------
             */
            $chicksIds = $transactions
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
             | Load corresponding approved/delivered Chicks Sales
             |--------------------------------------------------------------
             */
            $chicksSales = ChicksSales::query()
                ->with([
                    'company',
                    'dealer',
                    'employee',
                    'chicksDetails.product',
                ])
                ->whereIn(
                    'chicksId',
                    $chicksIds
                )
                ->whereIn(
                    'companyId',
                    $companyIds
                )
                ->whereIn(
                    'status',
                    [
                        'approved',
                        'delivered',
                    ]
                )
                ->get()
                ->keyBy(function ($chicksSale) {
                    return $chicksSale->companyId
                        . '|'
                        . $chicksSale->chicksId;
                });

            /*
             |--------------------------------------------------------------
             | Keep only transactions having a valid Chicks Sale
             |--------------------------------------------------------------
             */
            $transactions = $transactions
                ->filter(function ($transaction) use (
                    $chicksSales
                ) {
                    $chicksKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    return $chicksSales->has(
                        $chicksKey
                    );
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Dealer IDs from account ledger partyId
             |--------------------------------------------------------------
             */
            $dealerIds = $transactions
                ->filter(function ($transaction) {
                    return strtoupper(
                        (string) data_get(
                            $transaction,
                            'ledger.partyType',
                            ''
                        )
                    ) === 'D';
                })
                ->pluck('ledger.partyId')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Load dealer code and address
             |--------------------------------------------------------------
             */
            $dealers = Dealer::query()
                ->whereIn('id', $dealerIds)
                ->get([
                    'id',
                    'dealerCode',
                    'address',
                ])
                ->keyBy('id');

            /*
             |--------------------------------------------------------------
             | Transform into Tally JSON
             |--------------------------------------------------------------
             */
            $allTransactionDetails = $transactions
                ->map(function ($transaction) use (
                    $chicksSales,
                    $dealers
                ) {
                    /*
                     |------------------------------------------------------
                     | Match Chicks Sale
                     |------------------------------------------------------
                     */
                    $chicksKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $chicksSale = $chicksSales->get(
                        $chicksKey
                    );

                    /*
                     |------------------------------------------------------
                     | Basic ledger information
                     |------------------------------------------------------
                     */
                    $ledgerName = trim(
                        (string) data_get(
                            $transaction,
                            'ledger.name',
                            ''
                        )
                    );

                    $ledgerAddress = trim(
                        (string) data_get(
                            $transaction,
                            'ledger.description',
                            ''
                        )
                    );

                    $partyType = strtoupper(
                        (string) data_get(
                            $transaction,
                            'ledger.partyType',
                            ''
                        )
                    );

                    $partyId = data_get(
                        $transaction,
                        'ledger.partyId'
                    );

                    /*
                     |------------------------------------------------------
                     | Dealer code and address
                     |
                     | Example:
                     | Bismillah Enterprise DLR251000
                     |------------------------------------------------------
                     */
                    if (
                        $partyType === 'D'
                        && !empty($partyId)
                    ) {
                        $dealer = $dealers->get(
                            $partyId
                        );

                        $dealerCode = trim(
                            (string) (
                                $dealer->dealerCode
                                ?? ''
                            )
                        );

                        if ($dealerCode !== '') {
                            $ledgerName .= ' '
                                . $dealerCode;
                        }

                        $dealerAddress = trim(
                            (string) (
                                $dealer->address
                                ?? ''
                            )
                        );

                        if ($dealerAddress !== '') {
                            $ledgerAddress =
                                $dealerAddress;
                        }
                    }

                    /*
                     |------------------------------------------------------
                     | Salesperson
                     |------------------------------------------------------
                     */
                    $salesPersonName = trim(
                        (string) data_get(
                            $chicksSale,
                            'employee.employeeName',
                            ''
                        )
                    );

                    /*
                     | Remove existing employee code to prevent duplicate:
                     | Name (emp-111) (emp-20)
                     |------------------------------------------------------
                     */
                    $salesPersonName = trim(
                        preg_replace(
                            '/\s*\(emp-[^)]+\)\s*$/i',
                            '',
                            $salesPersonName
                        )
                    );

                    $employeeId = trim(
                        (string) data_get(
                            $chicksSale,
                            'employee.employeeId',
                            ''
                        )
                    );

                    $salesPersonText =
                        $salesPersonName;

                    if ($employeeId !== '') {
                        $salesPersonText .= ' (emp-'
                            . $employeeId
                            . ')';
                    }

                    /*
                     |------------------------------------------------------
                     | Product details
                     |
                     | Format:
                     | InvoiceName-Box (PCS)-SalePrice
                     |
                     | Example:
                     | Broiler EP (B Grade)-15.5 Box (620 PCS)-10
                     |------------------------------------------------------
                     */
                    $productDetails = $chicksSale
                        ->chicksDetails
                        ->map(function ($detail) {
                            /*
                             | Prefer invoiceName.
                             | If empty, use productName.
                             */
                            $invoiceName = trim(
                                (string) (
                                    $detail->invoiceName
                                    ?: data_get(
                                        $detail,
                                        'product.productName',
                                        ''
                                    )
                                )
                            );

                            /*
                             | Chicks quantity in PCS
                             */
                            $pcsQty = (float) (
                                $detail->saleQty
                                ?? 0
                            );

                            /*
                             | Number of chicks per box
                             */
                            $sizeOrWeight = (float) data_get(
                                $detail,
                                'product.sizeOrWeight',
                                0
                            );

                            /*
                             | Calculate Box quantity
                             */
                            $boxQty = $sizeOrWeight > 0
                                ? $pcsQty / $sizeOrWeight
                                : 0;

                            $salePrice = (float) (
                                $detail->salePrice
                                ?? 0
                            );

                            return $invoiceName
                                . '-'
                                . $this->formatNumber(
                                    $boxQty
                                )
                                . ' Box ('
                                . $this->formatNumber(
                                    $pcsQty
                                )
                                . ' PCS)-'
                                . $this->formatNumber(
                                    $salePrice
                                );
                        })
                        ->filter()
                        ->implode('|');

                    /*
                     |------------------------------------------------------
                     | Main Chicks Sale note
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) (
                            $chicksSale->note
                            ?? ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Final narration
                     |
                     | Single:
                     | Product-Box (PCS)-Price-Salesperson-(Note)
                     |
                     | Multiple:
                     | Product-Box (PCS)-Price|
                     | Product-Box (PCS)-Price-Salesperson-(Note)
                     |------------------------------------------------------
                     */
                    $narration = $productDetails
                        . '-'
                        . $salesPersonText
                        . '-('
                        . $note
                        . ')';

                    /*
                     |------------------------------------------------------
                     | Final Tally row
                     |------------------------------------------------------
                     */
                    return [
                        'companyname' => (string) (
                            data_get(
                                $chicksSale,
                                'company.nameEn'
                            )
                            ?? data_get(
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
                            $chicksSale->invoiceDate
                                ?? $transaction->voucherDate
                        ),

                        'TrasnsType' =>
                        'Chicks Sales Order',

                        'TrasnsNumber' => (string) (
                            $chicksSale->chicksId
                            ?? $transaction->voucherNo
                            ?? ''
                        ),

                        'LedgerName' =>
                        $ledgerName,

                        /*
                         | Account SubGroup name
                         */
                        'Ledgergroup' => (string) data_get(
                            $transaction,
                            'ledger.accountSubGroup.name',
                            ''
                        ),

                        'Ledgeraddrs' =>
                        $ledgerAddress,

                        /*
                         | Sales Order has no cheque allocation.
                         */
                        'chqno' => 0,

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

                        'narration' =>
                        $narration,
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

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Chicks Sales Tally transactions.', 500);
        }
    }

    /**
     * Convert date into DD-MM-YYYY.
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

    /**
     * Remove unnecessary trailing zeros.
     *
     * 15.50  => 15.5
     * 620.00 => 620
     * 10.00  => 10
     */
    private function formatNumber($number): string
    {
        if (!is_numeric($number)) {
            return (string) $number;
        }

        return rtrim(
            rtrim(
                number_format(
                    (float) $number,
                    4,
                    '.',
                    ''
                ),
                '0'
            ),
            '.'
        );
    }
}
