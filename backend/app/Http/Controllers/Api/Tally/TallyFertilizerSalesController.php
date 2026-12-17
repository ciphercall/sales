<?php

namespace App\Http\Controllers\Api\Tally;

use App\Http\Controllers\Controller;
use App\Models\Dealer;
use App\Models\FeedOrder;
use App\Models\SalesEmployeeFlat;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TallyFertilizerSalesController extends Controller
{
    /**
     * Examples:
     *
     * GET /api/tally/fertilizer-sales
     * GET /api/tally/fertilizer-sales?companyId=8
     * GET /api/tally/fertilizer-sales?fertilizerId=FSO26080001
     * GET /api/tally/fertilizer-sales?startDate=2026-08-01&endDate=2026-08-31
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

                'fertilizerId' => [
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
             | Load Sales Order transactions
             |
             | Feed and Fertilizer accounting voucherType is SalesOrder.
             | Fertilizer orders will be identified using category.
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
                    'SalesOrder'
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
             | Fertilizer ID filter
             |--------------------------------------------------------------
             */
            if ($request->filled('fertilizerId')) {
                $query->where(
                    'voucherNo',
                    $request->fertilizerId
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
             | Execute query
             |--------------------------------------------------------------
             */
            $transactions = $query
                ->orderBy('voucherDate')
                ->orderBy('voucherNo')
                ->orderByDesc('debit')
                ->get();

            /*
             |--------------------------------------------------------------
             | Get unique Fertilizer IDs
             |--------------------------------------------------------------
             */
            $fertilizerIds = $transactions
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
             | Load Fertilizer Orders
             |
             | Fertilizer category:
             | ID   = 6
             | Name = Fertilizer
             |--------------------------------------------------------------
             */
            $fertilizerOrders = FeedOrder::query()
                ->with([
                    'company',
                    'dealer',
                    'saleCategory',
                    'feedDetails.product',
                ])
                ->whereIn(
                    'feedId',
                    $fertilizerIds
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
                ->where(function ($query) {
                    $query
                        ->where(
                            'saleCategoryId',
                            6
                        )
                        ->orWhereHas(
                            'saleCategory',
                            function ($categoryQuery) {
                                $categoryQuery->where(
                                    'name',
                                    'Fertilizer'
                                );
                            }
                        );
                })
                ->get()
                ->keyBy(function ($order) {
                    return $order->companyId
                        . '|'
                        . $order->feedId;
                });

            /*
             |--------------------------------------------------------------
             | Keep only valid Fertilizer transactions
             |--------------------------------------------------------------
             */
            $transactions = $transactions
                ->filter(function ($transaction) use (
                    $fertilizerOrders
                ) {
                    $fertilizerKey =
                        $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    return $fertilizerOrders->has(
                        $fertilizerKey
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
             | Get Salesperson record IDs
             |
             | feed_orders.salesPerson stores sales_employees_flat.id
             |--------------------------------------------------------------
             */
            $salesPersonIds = $fertilizerOrders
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
                    $fertilizerOrders,
                    $dealers,
                    $salesPersons
                ) {
                    /*
                     |------------------------------------------------------
                     | Match Fertilizer Order
                     |------------------------------------------------------
                     */
                    $fertilizerKey =
                        $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $fertilizerOrder =
                        $fertilizerOrders->get(
                            $fertilizerKey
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
                     | Rahman Traders DLR250760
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
                            $fertilizerOrder->salesPerson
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
                     | Remove existing employee code to avoid duplicates.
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
                     | Product-10 Bag (500 KG)-500
                     |------------------------------------------------------
                     */
                    $productDetails = $fertilizerOrder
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
                             | KG per Bag
                             */
                            $sizeOrWeight = (float) data_get(
                                $detail,
                                'product.sizeOrWeight',
                                0
                            );

                            /*
                             | Calculate Bag quantity
                             */
                            $bagQty = $sizeOrWeight > 0
                                ? $kgQty / $sizeOrWeight
                                : 0;

                            $salePrice = (float) (
                                $detail->salePrice
                                ?? 0
                            );

                            return $productName
                                . '-'
                                . $this->formatNumber(
                                    $bagQty
                                )
                                . ' Bag ('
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
                     | Fertilizer Order note
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) (
                            $fertilizerOrder->note
                            ?? ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Narration
                     |
                     | Example:
                     | Organic Fertilizer-10 Bag (500 KG)-500-
                     | Salesperson (emp-101)-(Note)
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
                                $fertilizerOrder,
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
                            $fertilizerOrder->invoiceDate
                                ?? $transaction->voucherDate
                        ),

                        'TrasnsType' =>
                        'Fertilizer Sales Order',

                        'TrasnsNumber' => (string) (
                            $fertilizerOrder->feedId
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

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Fertilizer Sales Tally transactions.', 500);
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
