<?php

namespace App\Http\Controllers\Api\Tally;

use App\Http\Controllers\Controller;
use App\Models\Dealer;
use App\Models\LbOrder;
use App\Models\SalesEmployeeFlat;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TallyLiveBirdSalesController extends Controller
{
    /**
     * Examples:
     *
     * GET /api/tally/live-bird-sales
     * GET /api/tally/live-bird-sales?companyId=3
     * GET /api/tally/live-bird-sales?liveBirdId=LFO26080028
     * GET /api/tally/live-bird-sales?startDate=2026-08-01&endDate=2026-08-31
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

                'liveBirdId' => [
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
             | Load delivered Live Bird accounting transactions
             |
             | Accounting voucherType:
             | LbSalesDelivery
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
                    'LbSalesDelivery'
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
             | Live Bird order ID filter
             |--------------------------------------------------------------
             */
            if ($request->filled('liveBirdId')) {
                $query->where(
                    'voucherNo',
                    $request->liveBirdId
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
             | Get unique Live Bird order IDs
             |--------------------------------------------------------------
             */
            $liveBirdIds = $transactions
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
             | Load delivered Live Bird Orders
             |
             | Live Bird category ID = 2
             |--------------------------------------------------------------
             */
            $liveBirdOrders = LbOrder::query()
                ->with([
                    'company',
                    'dealer',
                    'saleCategory',
                    'feedDetails.product',
                ])
                ->whereIn(
                    'feedId',
                    $liveBirdIds
                )
                ->whereIn(
                    'companyId',
                    $companyIds
                )
                ->where(
                    'saleCategoryId',
                    2
                )
                ->where(
                    'status',
                    'delivered'
                )
                ->get()
                ->keyBy(function ($order) {
                    return $order->companyId
                        . '|'
                        . $order->feedId;
                });

            /*
             |--------------------------------------------------------------
             | Keep only valid Live Bird transactions
             |--------------------------------------------------------------
             */
            $transactions = $transactions
                ->filter(function ($transaction) use (
                    $liveBirdOrders
                ) {
                    $liveBirdKey =
                        $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    return $liveBirdOrders->has(
                        $liveBirdKey
                    );
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Get Dealer IDs from account ledger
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
             | Load Dealer code and address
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
             | Get Salesperson record IDs
             |
             | lb_orders.salesPerson stores sales_employees_flat.id
             |--------------------------------------------------------------
             */
            $salesPersonIds = $liveBirdOrders
                ->pluck('salesPerson')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Load Salespersons
             |--------------------------------------------------------------
             */
            $salesPersons = SalesEmployeeFlat::query()
                ->whereIn('id', $salesPersonIds)
                ->get([
                    'id',
                    'employeeId',
                    'employeeName',
                ])
                ->keyBy(function ($employee) {
                    return (string) $employee->id;
                });

            /*
             |--------------------------------------------------------------
             | Transform into Tally JSON
             |--------------------------------------------------------------
             */
            $allTransactionDetails = $transactions
                ->map(function ($transaction) use (
                    $liveBirdOrders,
                    $dealers,
                    $salesPersons
                ) {
                    /*
                     |------------------------------------------------------
                     | Match Live Bird Order
                     |------------------------------------------------------
                     */
                    $liveBirdKey =
                        $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $liveBirdOrder =
                        $liveBirdOrders->get(
                            $liveBirdKey
                        );

                    /*
                     |------------------------------------------------------
                     | Ledger information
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
                     | Add Dealer code and address
                     |
                     | Example:
                     | Huda Agro DLR261748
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
                    $salesPersonRecordId = trim(
                        (string) (
                            $liveBirdOrder->salesPerson
                            ?? ''
                        )
                    );

                    $salesPerson = $salesPersons->get(
                        $salesPersonRecordId
                    );

                    $salesPersonName = trim(
                        (string) (
                            $salesPerson->employeeName
                            ?? ''
                        )
                    );

                    /*
                     | Remove an existing employee code from name.
                     | Prevent duplicate:
                     | Name (emp-100) (emp-20)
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
                        (string) (
                            $salesPerson->employeeId
                            ?? ''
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
                     | Product-PCS (KG)-SalePrice
                     |
                     | Example:
                     | Live Bird CL-16 Female-
                     | 1464 PCS (2050 KG)-420.6
                     |------------------------------------------------------
                     */
                    $productDetails = $liveBirdOrder
                        ->feedDetails
                        ->map(function ($detail) {
                            $productName = trim(
                                (string) data_get(
                                    $detail,
                                    'product.productName',
                                    ''
                                )
                            );

                            /*
                             | Total KG
                             */
                            $kgQty = (float) (
                                $detail->qty
                                ?? 0
                            );

                            /*
                             | Total bird pieces
                             */
                            $pcsQty = (float) (
                                $detail->pcsQty
                                ?? 0
                            );

                            /*
                             | Sale price per KG
                             */
                            $salePrice = (float) (
                                $detail->salePrice
                                ?? 0
                            );

                            return $productName
                                . '-'
                                . $this->formatNumber(
                                    $pcsQty
                                )
                                . ' PCS ('
                                . $this->formatNumber(
                                    $kgQty
                                )
                                . ' KG)-'
                                . $this->formatNumber(
                                    $salePrice
                                );
                        })
                        ->filter()
                        ->implode('|');

                    /*
                     |------------------------------------------------------
                     | Order note
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) (
                            $liveBirdOrder->note
                            ?? ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Narration
                     |
                     | Product-PCS (KG)-Price-Salesperson-(Note)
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
                                $liveBirdOrder,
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
                            $liveBirdOrder->invoiceDate
                                ?? $transaction->voucherDate
                        ),

                        /*
                         | Requested Tally transaction type.
                         */
                        'TrasnsType' =>
                        'Live Bird Sales Order',

                        /*
                         | Live Bird Order ID.
                         */
                        'TrasnsNumber' => (string) (
                            $liveBirdOrder->feedId
                            ?? $transaction->voucherNo
                            ?? ''
                        ),

                        'LedgerName' =>
                        $ledgerName,

                        /*
                         | Account SubGroup name.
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

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Live Bird Sales Tally transactions.', 500);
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
     * 1464.00 => 1464
     * 2050.00 => 2050
     * 420.60  => 420.6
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
