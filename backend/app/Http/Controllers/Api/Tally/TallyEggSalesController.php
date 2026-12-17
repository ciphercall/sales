<?php

namespace App\Http\Controllers\Api\Tally;

use App\Http\Controllers\Controller;
use App\Models\Dealer;
use App\Models\SalesEmployeeFlat;
use App\Models\SalesOrder;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TallyEggSalesController extends Controller
{
    /**
     * Get approved Egg Sales transactions for Tally.
     *
     * Examples:
     *
     * GET /api/tally/egg-sales
     * GET /api/tally/egg-sales?companyId=7
     * GET /api/tally/egg-sales?saleId=ESO260812861
     * GET /api/tally/egg-sales?startDate=2026-08-01&endDate=2026-08-31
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

                'saleId' => [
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
             | Load Sales Order accounting transactions
             |--------------------------------------------------------------
             */
            $query = Transaction::query()
                ->with([
                    'company',
                    'ledger.accountGroup',
                    'ledger.accountSubGroup',
                ])
                ->where('voucherType', 'SalesOrder')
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
             | Sale ID/Voucher filter
             |--------------------------------------------------------------
             */
            if ($request->filled('saleId')) {
                $query->where(
                    'voucherNo',
                    $request->saleId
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
             | Get all matching transactions
             |--------------------------------------------------------------
             */
            $transactions = $query
                ->orderBy('voucherDate')
                ->orderBy('voucherNo')
                ->orderByDesc('debit')
                ->get();

            /*
             |--------------------------------------------------------------
             | Get unique Sale IDs
             |--------------------------------------------------------------
             */
            $saleIds = $transactions
                ->pluck('voucherNo')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Get unique Company IDs
             |--------------------------------------------------------------
             */
            $companyIds = $transactions
                ->pluck('companyId')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Get approved Egg Sales Orders
             |
             | saleCategory.name = Egg
             |--------------------------------------------------------------
             */
            $salesOrders = SalesOrder::query()
                ->with([
                    'company',
                    'dealer',
                    'saleCategory',
                    'salesDetails.product',
                ])
                ->whereIn('saleId', $saleIds)
                ->whereIn('companyId', $companyIds)
                ->where('status', 'approved')
                ->whereHas('saleCategory', function ($query) {
                    $query->where('name', 'Egg');
                })
                ->get()
                ->keyBy(function ($sale) {
                    return $sale->companyId
                        . '|'
                        . $sale->saleId;
                });

            /*
             |--------------------------------------------------------------
             | Keep only transactions having an approved Egg Sales Order
             |--------------------------------------------------------------
             */
            $transactions = $transactions
                ->filter(function ($transaction) use ($salesOrders) {
                    $saleKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    return $salesOrders->has($saleKey);
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Get Dealer IDs from ledger partyId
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
             | Load Dealer codes and addresses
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
             | Get Salesperson employee IDs
             |--------------------------------------------------------------
             */
            $salesPersonIds = $salesOrders
                ->pluck('salesPerson')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Load Salesperson names
             |
             | sales_orders.salesPerson
             | matches
             | sales_employees_flat.employeeId
             |--------------------------------------------------------------
             */
            $salesPersons = SalesEmployeeFlat::query()
                ->whereIn('employeeId', $salesPersonIds)
                ->get([
                    'id',
                    'employeeId',
                    'employeeName',
                ])
                ->keyBy(function ($employee) {
                    return (string) $employee->employeeId;
                });

            /*
             |--------------------------------------------------------------
             | Transform transactions into Tally format
             |--------------------------------------------------------------
             */
            $allTransactionDetails = $transactions
                ->map(function ($transaction) use (
                    $salesOrders,
                    $dealers,
                    $salesPersons
                ) {
                    /*
                     |------------------------------------------------------
                     | Match Sales Order
                     |------------------------------------------------------
                     */
                    $saleKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $salesOrder = $salesOrders->get($saleKey);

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

                    $ledgerAddress = trim(
                        (string) data_get(
                            $transaction,
                            'ledger.description',
                            ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Add Dealer code to party ledger
                     |
                     | Example:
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

                        /*
                         | Dealer ledger address
                         */
                        $dealerAddress = trim(
                            (string) (
                                $dealer->address
                                ?? ''
                            )
                        );

                        if ($dealerAddress !== '') {
                            $ledgerAddress = $dealerAddress;
                        }
                    }

                    /*
                     |------------------------------------------------------
                     | Salesperson name and employee ID
                     |------------------------------------------------------
                     */
                    $salesPersonId = trim(
                        (string) (
                            $salesOrder->salesPerson
                            ?? ''
                        )
                    );

                    $salesPerson = $salesPersons->get(
                        $salesPersonId
                    );

                    $salesPersonName = trim(
                        (string) (
                            $salesPerson->employeeName
                            ?? ''
                        )
                    );

                    $salesPersonEmployeeId = trim(
                        (string) (
                            $salesPerson->employeeId
                            ?? $salesPersonId
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Salesperson formatted text
                     |
                     | Example:
                     | Kamal Hossen (emp-125)
                     |------------------------------------------------------
                     */
                    $salesPersonText = $salesPersonName;

                    if ($salesPersonEmployeeId !== '') {
                        $salesPersonText .= ' (emp-'
                            . $salesPersonEmployeeId
                            . ')';
                    }

                    /*
                     |------------------------------------------------------
                     | Product details
                     |
                     | Single:
                     | Commercial Brown Big Egg-3240-11.2
                     |
                     | Multiple:
                     | Product A-510-11.2|Product B-60-7
                     |------------------------------------------------------
                     */
                    $productDetails = $salesOrder
                        ->salesDetails
                        ->map(function ($detail) {
                            $productName = trim(
                                (string) data_get(
                                    $detail,
                                    'product.productName',
                                    ''
                                )
                            );

                            $quantity = $this->formatNumber(
                                $detail->qty ?? 0
                            );

                            $salePrice = $this->formatNumber(
                                $detail->salePrice ?? 0
                            );

                            return $productName
                                . '-'
                                . $quantity
                                . '-'
                                . $salePrice;
                        })
                        ->filter()
                        ->implode('|');

                    /*
                     |------------------------------------------------------
                     | Sales Order note
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) (
                            $salesOrder->note
                            ?? ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Narration
                     |
                     | Exact format:
                     | Product-Qty-Price-Salesperson (emp-ID)-(Note)
                     |
                     | Multiple products:
                     | Product1-Qty-Price|Product2-Qty-Price-
                     | Salesperson (emp-ID)-(Note)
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
                                $salesOrder,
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
                            $salesOrder->invoiceDate
                                ?? $transaction->voucherDate
                        ),

                        /*
                         | Currently Egg Sales Order as requested.
                         */
                        'TrasnsType' => 'Egg Sales Order',

                        /*
                         | Sales Order saleId
                         */
                        'TrasnsNumber' => (string) (
                            $salesOrder->saleId
                            ?? $transaction->voucherNo
                            ?? ''
                        ),

                        'LedgerName' => $ledgerName,

                        'Ledgergroup' => (string) data_get(
                            $transaction,
                            'ledger.accountSubGroup.name',
                            ''
                        ),

                        'Ledgeraddrs' => $ledgerAddress,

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

                        'narration' => $narration,
                    ];
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Successful response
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

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Egg Sales Tally transactions.', 500);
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
            return Carbon::parse($date)->format('d-m-Y');
        } catch (\Throwable $e) {
            return (string) $date;
        }
    }

    /**
     * Remove unnecessary trailing zeros.
     *
     * Examples:
     * 11.20 = 11.2
     * 7.00  = 7
     * 510.00 = 510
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
