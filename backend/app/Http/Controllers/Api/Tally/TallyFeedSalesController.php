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

class TallyFeedSalesController extends Controller
{
    /**
     * Examples:
     *
     * GET /api/tally/feed-sales
     * GET /api/tally/feed-sales?companyId=2
     * GET /api/tally/feed-sales?feedId=CFO26085254
     * GET /api/tally/feed-sales?startDate=2026-08-01&endDate=2026-08-31
     */
    public function index(Request $request)
    {
        try {
            $request->validate([
                'companyId' => [
                    'nullable',
                    'integer',
                    'exists:companies,id',
                ],

                'feedId' => [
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
             | Load accounting transactions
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

            if ($request->filled('companyId')) {
                $query->where(
                    'companyId',
                    $request->companyId
                );
            }

            if ($request->filled('feedId')) {
                $query->where(
                    'voucherNo',
                    $request->feedId
                );
            }

            if ($request->filled('startDate')) {
                $query->whereDate(
                    'voucherDate',
                    '>=',
                    $request->startDate
                );
            }

            if ($request->filled('endDate')) {
                $query->whereDate(
                    'voucherDate',
                    '<=',
                    $request->endDate
                );
            }

            $transactions = $query
                ->orderBy('voucherDate')
                ->orderBy('voucherNo')
                ->orderByDesc('debit')
                ->get();

            /*
             |--------------------------------------------------------------
             | Unique voucher numbers and company IDs
             |--------------------------------------------------------------
             */
            $feedIds = $transactions
                ->pluck('voucherNo')
                ->filter()
                ->unique()
                ->values();

            $companyIds = $transactions
                ->pluck('companyId')
                ->filter()
                ->unique()
                ->values();

            /*
             |--------------------------------------------------------------
             | Load approved Feed Orders
             |--------------------------------------------------------------
             */
            $feedOrders = FeedOrder::query()
                ->with([
                    'company',
                    'dealer',
                    'saleCategory',
                    'feedDetails.product',
                ])
                ->whereIn('feedId', $feedIds)
                ->whereIn('companyId', $companyIds)
                ->where('status', 'approved')
                ->whereHas('saleCategory', function ($query) {
                    $query->where('name', 'Feed');
                })
                ->get()
                ->keyBy(function ($feedOrder) {
                    return $feedOrder->companyId
                        . '|'
                        . $feedOrder->feedId;
                });

            /*
             |--------------------------------------------------------------
             | Keep only Feed Order transactions
             |--------------------------------------------------------------
             */
            $transactions = $transactions
                ->filter(function ($transaction) use ($feedOrders) {
                    $feedKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    return $feedOrders->has($feedKey);
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Load Dealers using ledger.partyId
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
             | Load Salespersons
             |
             | feed_orders.salesPerson stores sales_employees_flat.id
             |--------------------------------------------------------------
             */
            $salesPersonIds = $feedOrders
                ->pluck('salesPerson')
                ->filter()
                ->unique()
                ->values();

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
             | Transform into Tally format
             |--------------------------------------------------------------
             */
            $allTransactionDetails = $transactions
                ->map(function ($transaction) use (
                    $feedOrders,
                    $dealers,
                    $salesPersons
                ) {
                    $feedKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $feedOrder = $feedOrders->get($feedKey);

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
                     | Dealer ledger code and address
                     |
                     | Example:
                     | Bismillah Poultry Feed DLR250485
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
                     | Salesperson
                     |------------------------------------------------------
                     */
                    $salesPersonRecordId = trim(
                        (string) (
                            $feedOrder->salesPerson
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
                     | Remove existing employee code from employeeName
                     | to prevent:
                     | Name (emp-1286) (emp-25)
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

                    $salesPersonText = $salesPersonName;

                    if ($employeeId !== '') {
                        $salesPersonText .= ' (emp-'
                            . $employeeId
                            . ')';
                    }

                    /*
                     |------------------------------------------------------
                     | Product details with Bag, KG and Sale Price
                     |
                     | Example:
                     | Commercial Feed Broiler Starter-
                     | 50 Bag (2500 KG)-3167.5
                     |------------------------------------------------------
                     */
                    $productDetails = $feedOrder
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
                             | qty stores total KG
                             */
                            $kgQty = (float) (
                                $detail->qty
                                ?? 0
                            );

                            /*
                             | Product weight per bag
                             */
                            $sizeOrWeight = (float) data_get(
                                $detail,
                                'product.sizeOrWeight',
                                0
                            );

                            /*
                             | Calculate number of bags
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
                                . $this->formatNumber($bagQty)
                                . ' Bag ('
                                . $this->formatNumber($kgQty)
                                . ' KG)-'
                                . $this->formatNumber($salePrice);
                        })
                        ->filter()
                        ->implode('|');

                    /*
                     |------------------------------------------------------
                     | Feed Order note
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) (
                            $feedOrder->note
                            ?? ''
                        )
                    );

                    /*
                     |------------------------------------------------------
                     | Final narration
                     |
                     | Product-Bag (KG)-Price|Product-Bag (KG)-Price-
                     | Salesperson (emp-ID)-(Note)
                     |------------------------------------------------------
                     */
                    $narration = $productDetails
                        . '-'
                        . $salesPersonText
                        . '-('
                        . $note
                        . ')';

                    return [
                        'companyname' => (string) (
                            data_get(
                                $feedOrder,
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
                            $feedOrder->invoiceDate
                                ?? $transaction->voucherDate
                        ),

                        'TrasnsType' =>
                        'Feed Sales Order',

                        'TrasnsNumber' => (string) (
                            $feedOrder->feedId
                            ?? $transaction->voucherNo
                            ?? ''
                        ),

                        'LedgerName' => $ledgerName,

                        /*
                         | SubGroup name will be returned.
                         */
                        'Ledgergroup' => (string) data_get(
                            $transaction,
                            'ledger.accountSubGroup.name',
                            ''
                        ),

                        'Ledgeraddrs' => $ledgerAddress,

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

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Feed Sales Tally transactions.', 500);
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
     * 50.00   => 50
     * 3167.50 => 3167.5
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
