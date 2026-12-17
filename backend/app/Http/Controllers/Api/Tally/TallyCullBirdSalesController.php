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

class TallyCullBirdSalesController extends Controller
{
    /**
     * Examples:
     *
     * GET /api/tally/cull-bird-sales
     * GET /api/tally/cull-bird-sales?companyId=3
     * GET /api/tally/cull-bird-sales?cullBirdId=CLO26080001
     * GET /api/tally/cull-bird-sales?startDate=2026-08-01&endDate=2026-08-31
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

                'cullBirdId' => [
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
             | Cull Bird accounting transactions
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
                    'CullBirdSalesDelivery'
                )
                ->where('status', 1);

            if ($request->filled('companyId')) {
                $query->where(
                    'companyId',
                    $request->companyId
                );
            }

            if ($request->filled('cullBirdId')) {
                $query->where(
                    'voucherNo',
                    $request->cullBirdId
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
             | Unique vouchers and companies
             |--------------------------------------------------------------
             */
            $cullBirdIds = $transactions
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
             | Cull Bird Orders
             |
             | saleCategoryId = 3
             |--------------------------------------------------------------
             */
            $cullBirdOrders = LbOrder::query()
                ->with([
                    'company',
                    'dealer',
                    'saleCategory',
                    'feedDetails.product',
                ])
                ->whereIn(
                    'feedId',
                    $cullBirdIds
                )
                ->whereIn(
                    'companyId',
                    $companyIds
                )
                ->where(
                    'saleCategoryId',
                    3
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
             | Keep only valid Cull Bird transactions
             |--------------------------------------------------------------
             */
            $transactions = $transactions
                ->filter(function ($transaction) use (
                    $cullBirdOrders
                ) {
                    $orderKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    return $cullBirdOrders->has(
                        $orderKey
                    );
                })
                ->values();

            /*
             |--------------------------------------------------------------
             | Load Dealers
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
             | lb_orders.salesPerson stores sales_employees_flat.id
             |--------------------------------------------------------------
             */
            $salesPersonIds = $cullBirdOrders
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
             | Transform into Tally JSON
             |--------------------------------------------------------------
             */
            $allTransactionDetails = $transactions
                ->map(function ($transaction) use (
                    $cullBirdOrders,
                    $dealers,
                    $salesPersons
                ) {
                    $orderKey = $transaction->companyId
                        . '|'
                        . $transaction->voucherNo;

                    $cullBirdOrder = $cullBirdOrders->get(
                        $orderKey
                    );

                    /*
                     |------------------------------------------------------
                     | Ledger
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
                            $cullBirdOrder->salesPerson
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
                     | Remove employee code already present in name.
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
                     | Product-PCS (KG)-SalePrice
                     |------------------------------------------------------
                     */
                    $productDetails = $cullBirdOrder
                        ->feedDetails
                        ->map(function ($detail) {
                            $productName = trim(
                                (string) data_get(
                                    $detail,
                                    'product.productName',
                                    ''
                                )
                            );

                            $kgQty = (float) (
                                $detail->qty
                                ?? 0
                            );

                            $pcsQty = (float) (
                                $detail->pcsQty
                                ?? 0
                            );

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
                     | Note and narration
                     |------------------------------------------------------
                     */
                    $note = trim(
                        (string) (
                            $cullBirdOrder->note
                            ?? ''
                        )
                    );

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
                                $cullBirdOrder,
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
                            $cullBirdOrder->invoiceDate
                                ?? $transaction->voucherDate
                        ),

                        'TrasnsType' =>
                        'Cull Bird Sales Order',

                        'TrasnsNumber' => (string) (
                            $cullBirdOrder->feedId
                            ?? $transaction->voucherNo
                            ?? ''
                        ),

                        'LedgerName' =>
                        $ledgerName,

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

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Cull Bird Sales Tally transactions.', 500);
        }
    }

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
