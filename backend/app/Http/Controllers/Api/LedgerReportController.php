<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AccountLedgerName;
use App\Models\BankTransaction;
use App\Models\CompanyAndDealerBasedTransactionView;
use App\Models\Dealer;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Services\EggSalesOrderService;
use App\Services\FeedSalesOrderService;
use App\Services\ChicksSalesOrderService;
use App\Services\SalesReturnService;
use App\Models\AllChartOfHeadTransactionView;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Schema;
use App\Models\PaymentReceiveInfo;

class LedgerReportController extends Controller
{
    protected $eggSalesOrderService;
    protected $feedSalesOrderService;
    protected $chicksSalesOrderService;
    protected $salesReturnService;

    public function __construct(EggSalesOrderService $eggSalesOrderService,FeedSalesOrderService $feedSalesOrderService,ChicksSalesOrderService $chicksSalesOrderService,SalesReturnService $salesReturnService)
    {
        $this->eggSalesOrderService = $eggSalesOrderService;
        $this->feedSalesOrderService = $feedSalesOrderService;
        $this->chicksSalesOrderService = $chicksSalesOrderService;
        $this->salesReturnService = $salesReturnService;
    }
    public function companyWiseDealerLedgerReportOLD(Request $request, $id)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;
        $previousBalance = Transaction::join('account_ledger_name', 'account_ledger_name.id', '=', 'transactions.chartOfHeadId')
            ->where([
                ['transactions.voucherDate', '<', $fromDate],
                ['transactions.companyId', '=', $id],
                ['account_ledger_name.partyType', '=', 'D']
            ])
            ->selectRaw('SUM(transactions.debit) - SUM(transactions.credit) AS balance')
            ->value('balance');
        $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;
        $reportData = Transaction::join('account_ledger_name', 'account_ledger_name.id', '=', 'transactions.chartOfHeadId')
            ->leftJoin('dealers', DB::raw('dealers.id::bigint'), '=', DB::raw('account_ledger_name."partyId"::bigint'))
            ->leftJoin('companies', 'companies.id', '=', 'transactions.companyId')
            ->where([
                ['transactions.voucherDate', '>=', $fromDate],
                ['transactions.voucherDate', '<=', $toDate],
                ['transactions.companyId', $id],
                ['account_ledger_name.partyType', 'D']
            ])->select(
                'transactions.*',
                'account_ledger_name.name AS ledgerName',
                'account_ledger_name.code AS ledgerCode',
                'account_ledger_name.partyId AS dealerId',
                DB::raw("CONCAT(dealers.\"tradeName\", ' - ', dealers.\"dealerCode\") AS dealerInfo"),
                'companies.nameEn AS companyName'
            )->get();
        $data = [
            'previousBalance' => $previousBalance,
            'reportData' => $reportData
        ];
        return response()->json([
            'data' => $data
        ], 200);
    }

    public function companyWiseDealerLedgerReport(Request $request, $id)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;
        $previousBalance = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '<', $fromDate],
            ['companyId', '=', $id]
        ])
            ->selectRaw('SUM(debit) - SUM(credit) AS balance')
            ->value('balance');

        $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;
        $reportData = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '>=', $fromDate],
            ['voucherDate', '<=', $toDate],
            ['companyId', $id]
        ])->get();
        $data = [
            'previousBalance' => $previousBalance,
            'reportData' => $reportData
        ];
        return response()->json([
            'data' => $data
        ], 200);
    }

    public function dealerLedgerReportOLD(Request $request, $id)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;

        $previousBalance = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '<', $fromDate],
            ['chartOfHeadId', $id]
        ])->selectRaw('SUM(debit) - SUM(credit) AS balance')
            ->value('balance');

        $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

        // Fetch report data with dealer and company info
        $reportData = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '>=', $fromDate],
            ['voucherDate', '<=', $toDate],
            ['chartOfHeadId', $id]
        ])
            ->get();
        dd($reportData->voucherNo);
        dd($reportData->voucherType);
        // Prepare data for response
        $data = [
            'previousBalance' => $previousBalance,
            'reportData' => $reportData
        ];

        return response()->json([
            'data' => $data
        ], 200);
    }

    public function dealerLedgerReport0000(Request $request, $id, EggSalesOrderService $eggSalesOrderService)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;

        // Calculate the previous balance
        $previousBalance = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '<', $fromDate],
            ['chartOfHeadId', $id]
        ])->selectRaw('SUM(debit) - SUM(credit) AS balance')
            ->value('balance');

        $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

        // Fetch report data with dealer and company info
        $reportData = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '>=', $fromDate],
            ['voucherDate', '<=', $toDate],
            ['chartOfHeadId', $id]
        ])->get();

        // Enrich report data with Egg Sales Order details
        $enrichedReportData = $reportData->map(function ($transaction) use ($eggSalesOrderService) {
            if ($transaction->voucherType === 'SalesOrder') {
                $salesOrderInfo = $eggSalesOrderService->getSalesOrderDetailsWithProducts($transaction->voucherNo, $transaction->voucherType);
                $transaction->salesOrderDetails = $salesOrderInfo; // Add sales order info to the transaction
            } elseif ($transaction->voucherType === 'PaymentRecieve') {
                $transaction->salesOrderDetails = null; // Set to null for PaymentRecieve
            }
            return $transaction;
        });
        // dd($enrichedReportData);
        // Prepare data for response
        $data = [
            'previousBalance' => $previousBalance,
            'reportData' => $enrichedReportData
        ];

        return response()->json([
            'data' => $data
        ], 200);
    }
    public function dealerLedgerReport(Request $request, $id, EggSalesOrderService $eggSalesOrderService)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;

        // ✅ Step 1: Fetch opening balance from account_ledger_name
        $openingBalance = AccountLedgerName::where('id', $id)->value('opening_balance');
        $openingBalance = floatval($openingBalance ?? 0);

        // ✅ Step 2: Calculate the previous balance from transaction view
        $previousBalance = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '<', $fromDate],
            ['chartOfHeadId', $id]
        ])
        ->selectRaw('SUM(debit) - SUM(credit) AS balance')
        ->value('balance');

        $previousBalance = floatval($previousBalance ?? 0);

        // ✅ Step 3: Add opening balance
        $previousBalance += $openingBalance;

        // ✅ Step 4: Get transaction data for the requested period
        $reportData = CompanyAndDealerBasedTransactionView::where([
            ['voucherDate', '>=', $fromDate],
            ['voucherDate', '<=', $toDate],
            ['chartOfHeadId', $id]
        ])
        ->orderBy('voucherDate', 'asc')
        ->get();

        // ✅ Step 5: Attach Egg Sales Order info where applicable
        $enrichedReportData = $reportData->map(function ($transaction) use ($eggSalesOrderService) {
            if ($transaction->voucherType === 'SalesOrder') {
                $transaction->salesOrderDetails = $eggSalesOrderService->getSalesOrderDetailsWithProducts(
                    $transaction->voucherNo,
                    $transaction->voucherType
                );
            } else {
                $transaction->salesOrderDetails = null;
            }
            return $transaction;
        });

        // ✅ Step 6: Return final response
        return response()->json([
            'data' => [
                'previousBalance' => $previousBalance,
                'reportData' => $enrichedReportData
            ]
        ], 200);
    }

//helper start
    // order
    private function resolveSalesOrderDetails(string $voucherNo, string $voucherType): ?array
    {
        if ($voucherType === 'PaymentRecieve') return null;

        if (str_starts_with($voucherNo, 'CFO') || $voucherType === 'SalesOrder') {
            return $this->feedSalesOrderService->getSalesOrderDetailsWithProducts($voucherNo, $voucherType);
        }
        if (str_starts_with($voucherNo, 'CSO') || $voucherType === 'ChicksSalesOrder') {
            return $this->chicksSalesOrderService->getSalesOrderDetailsWithProducts($voucherNo, $voucherType);
        }
        if (str_starts_with($voucherNo, 'ESO') || $voucherType === 'EggSalesOrder') {
            return $this->eggSalesOrderService->getSalesOrderDetailsWithProducts($voucherNo, $voucherType);
        }

        // if (
        //     str_starts_with($voucherNo, 'LFO') ||
        //     $voucherType === 'LbSalesOrder' ||
        //     $voucherType === 'LiveBirdSales' ||
        //     $voucherType === 'LiveBirdSalesOrder'
        // ) {
        //     return $this->getLiveBirdSalesOrderDetailsWithProducts($voucherNo);
        // }

        if (
            str_starts_with($voucherNo, 'LFO') ||
            str_starts_with($voucherNo, 'CLO') ||
            $voucherType === 'LbSalesOrder' ||
            $voucherType === 'LbSalesDelivery' ||
            $voucherType === 'LiveBirdSales' ||
            $voucherType === 'LiveBirdSalesOrder' ||
            $voucherType === 'CullBirdSalesOrder' ||
            $voucherType === 'CullBirdSalesDelivery'
        ) {
            return $this->getLiveBirdSalesOrderDetailsWithProducts($voucherNo);
        }

        return null;
    }
    private function normalizeDetailsForUI(?array $rows): ?array
    {
        if (!$rows) return null;

        return array_map(function ($r) {

               //  Live Bird হলে qty = KG, pcsQty = PCS
        if (isset($r->pcsQty)) {
            $kgQty  = $r->qty ?? 0;
            $pcsQty = $r->pcsQty ?? 0;

            $r->displayQty = $kgQty;
            $r->kgQty      = $kgQty;
            $r->pcsQty     = $pcsQty;
            $r->qtyLabel   = 'kg';
            $r->qtyText    = number_format((float) $kgQty, 2) . ' KG / ' . number_format((float) $pcsQty, 0) . ' PCS';

            return $r;
        }

         //  Existing Feed/Chicks/Egg
            $qty = $r->bagQty ?? $r->saleQty ?? $r->qty ?? 0;

            $r->displayQty = $qty;
            $r->qtyLabel   = isset($r->bagQty) ? 'bag'
                            : (isset($r->saleQty) ? 'pcs' : 'qty');
            return $r;
        }, $rows);
    }

    // Payment receive
    private function resolvePaymentReceiveLines(string $voucherNo, ?string $voucherType): ?array
    {

        $vt = strtolower(trim($voucherType ?? ''));
        if (
            !str_starts_with(strtoupper($voucherNo), 'PRI') &&
            !in_array($vt, ['paymentreceive', 'paymentrecieve'], true)
        ) {
            return null;
        }

        $rows = DB::table('view_payment_receive_infos as pri')
            ->selectRaw('COALESCE(pri."shortname", pri."bankname") AS banklabel')
            ->selectRaw('pri.amount')
            ->whereRaw('pri."voucherNo" = ?', [$voucherNo])
            ->get();

        if ($rows->isEmpty()) {
            return null;
        }

        return $rows->map(fn ($r) => [
            'bankName' => $r->banklabel ?? '—',
            'amount'   => (float) ($r->amount ?? 0),
        ])->toArray();
    }

    //return
    private function isReturnVoucher(string $voucherNo, string $voucherType): bool
    {
        return str_starts_with($voucherNo, 'FSR')
            || strcasecmp($voucherType, 'FeedSalesReturn') === 0
            || str_starts_with($voucherNo, 'CSR')
            || strcasecmp($voucherType, 'ChicksSalesReturn') === 0;
    }
    private function resolveReturnDetails(string $voucherNo, string $voucherType): ?array
    {
        return $this->salesReturnService->getReturnDetails($voucherNo, $voucherType);
    }

//helper end

// feedDealerLedgerReport


public function feedDealerLedgerReport000Main(Request $request, $id)
{
    $request->validate([
        'fromDate' => 'required|date',
        'toDate'   => 'required|date|after_or_equal:fromDate',
        'type'     => 'nullable|in:feed,chicks,all',
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;
    $type     = strtolower($request->type ?? 'feed');

    $FEED_COMPANY_ID   = 2;
    $CHICKS_COMPANY_ID = 3;

    $openingBalance = (float) (AccountLedgerName::where('id', $id)->value('opening_balance') ?? 0);

    $ledger = AccountLedgerName::select('partyId', 'name',
    'code')
        ->where('id', $id)
        ->first();

    $dealer = null;
    if ($ledger && $ledger->partyId) {
        $dealer = Dealer::select('id', 'tradeName', 'dueLimit')
            ->where('id', $ledger->partyId)
            ->first();
    }

    $applyTypeFilter = function ($q) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
        if ($type === 'feed') {
            $q->where(function ($w) use ($FEED_COMPANY_ID) {
                $w->where('companyId', $FEED_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')
                         ->where('voucherType', 'not ilike', 'Chicks%');
                  });
            });
        } elseif ($type === 'chicks') {
            $q->where(function ($w) use ($CHICKS_COMPANY_ID) {
                $w->where('companyId', $CHICKS_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')
                         ->where('voucherType', 'ilike', 'Chicks%');
                  });
            });
        } else {
            $q->where(function ($w) use ($FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
                $w->whereIn('companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID])
                  ->orWhereNull('companyId');
            });
        }
    };

    // commission types বাদ
    $commissionVoucherTypes = [
        'FeedSaleCommission',
        'FeedSaleCommissionReturnAdjust',
    ];

    /* =========================================
     * Previous Balance (without commission)
     * opening_balance + before fromDate normal rows
     * ========================================= */
    $prevQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->where('voucherDate', '<', $fromDate)
        ->whereNotIn('voucherType', $commissionVoucherTypes);

    $applyTypeFilter($prevQ);

    $previousTransactionBalance = (float) ($prevQ
        ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
        ->value('balance') ?? 0);

    $previousBalance = $openingBalance + $previousTransactionBalance;

    /* =========================================
     * Report rows
     * ========================================= */
    $listQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereBetween('voucherDate', [$fromDate, $toDate]);

    $applyTypeFilter($listQ);

    $reportData = $listQ
        ->orderBy('voucherDate', 'asc')
        ->orderByRaw('"id" asc')
        ->get();

    $enriched = $reportData->map(function ($t) {
        $details = $this->resolveSalesOrderDetails($t->voucherNo, $t->voucherType);
        $t->salesOrderDetails = $this->normalizeDetailsForUI($details);
        return $t;
    });

    /* =========================================
     * Report Closing Balance (without commission)
     * ========================================= */
    $periodNormalDebit = (float) $enriched
        ->whereNotIn('voucherType', $commissionVoucherTypes)
        ->sum(function ($row) {
            return (float) ($row->debit ?? 0);
        });

    $periodNormalCredit = (float) $enriched
        ->whereNotIn('voucherType', $commissionVoucherTypes)
        ->sum(function ($row) {
            return (float) ($row->credit ?? 0);
        });

    $reportClosingBalance = $previousBalance + ($periodNormalDebit - $periodNormalCredit);

    //
    /* =========================================
     * Pending Report Data
     * ========================================= */

     $dealerId = (int) ($ledger?->partyId ?? 0);

     $pendingRows = collect();

     $dbName = trim(
         ($ledger?->name ?? $dealer?->tradeName ?? '')
         . (!empty($ledger?->code) ? ' (' . $ledger->code . ')' : '')
     );

     /*
     |--------------------------------------------------------------------------
     | Pending row company name
     |--------------------------------------------------------------------------
     */
     $companyNameById = function ($companyId) use (
         $type,
         $FEED_COMPANY_ID,
         $CHICKS_COMPANY_ID
     ) {
         $cid = (int) $companyId;

         if ($cid === $FEED_COMPANY_ID) {
             return 'Demo Feed';
         }

         if ($cid === $CHICKS_COMPANY_ID) {
             return 'Demo Trading Ltd.';
         }

         // Legacy companyId null fallback
         if ($type === 'chicks') {
             return 'Demo Trading Ltd.';
         }

         return 'Demo Feed';
     };


     // =========================================================
     // 1) Pending PaymentReceive
     // =========================================================
     if ($dealerId > 0) {

         $prQ = DB::table('view_payment_receive_infos as pri')
             ->select([
                 'pri.id',
                 'pri.companyId',

                 DB::raw(
                     'pri."voucherNo" AS "voucherNo"'
                 ),

                 DB::raw(
                     'COALESCE(pri."recDate", pri.created_at::date) AS "voucherDate"'
                 ),

                 DB::raw(
                     'pri.amount AS amount'
                 ),

                 DB::raw(
                     'pri."paymentforname" AS "paymentforname"'
                 ),

                 DB::raw(
                     'COALESCE(pri."shortname", pri."bankname") AS "bankLabel"'
                 ),

                 'pri.status',
             ])

             // chicksDealerLedgerReport-এর same logic
             ->whereRaw(
                 'pri."chartOfHeadId" = ?',
                 [$dealerId]
             )

             ->whereBetween(
                 DB::raw(
                     'COALESCE(pri."recDate", pri.created_at::date)'
                 ),
                 [$fromDate, $toDate]
             )

             ->where('pri.status', 0);


         /*
         |--------------------------------------------------------------------------
         | Type filter
         |--------------------------------------------------------------------------
         */
         if ($type === 'feed') {

             $prQ->whereRaw(
                 'pri."companyId" = ?',
                 [$FEED_COMPANY_ID]
             );

         } elseif ($type === 'chicks') {

             $prQ->whereRaw(
                 'pri."companyId" = ?',
                 [$CHICKS_COMPANY_ID]
             );

         } else {

             $prQ->whereIn(
                 DB::raw('pri."companyId"'),
                 [
                     $FEED_COMPANY_ID,
                     $CHICKS_COMPANY_ID,
                 ]
             );
         }


         $prRows = $prQ
             ->orderByRaw(
                 'COALESCE(pri."recDate", pri.created_at::date) ASC, pri."id" ASC'
             )
             ->get();


         foreach ($prRows as $r) {

             $pendingRows->push((object) [

                 'id' => (int) $r->id,

                 'chartOfHeadId' => (int) $id,

                 'nameEn' => $companyNameById(
                     $r->companyId
                 ),

                 'name' => $dbName,

                 'voucherNo' => $r->voucherNo,

                 'voucherType' => 'PaymentReceive',

                 'voucherDate' => $r->voucherDate,

                 'debit' => 0,

                 'credit' => (float) (
                     $r->amount ?? 0
                 ),

                 'note' =>
                     'Payment Receive pending credit entry',


                 'paymentLines' => [[

                     'shortName' =>
                         $r->bankLabel ?? '—',

                     'bankName' =>
                         $r->bankLabel ?? '—',

                     'amount' =>
                         (float) ($r->amount ?? 0),

                 ]],


                 'salesOrderDetails' => [],

                 'returnDetails' => [],
             ]);
         }
     }


     // =========================================================
     // 2) Pending Feed Sale
     // =========================================================

     if (
         $dealerId > 0
         && $type !== 'chicks'
     ) {

         $soQ = DB::table('feed_orders as so')

             ->select([

                 'so.id',

                 'so.companyId',

                 'so.dealerId',

                 DB::raw(
                     'so."feedId" AS "feedId"'
                 ),

                 DB::raw(
                     'so."invoiceDate" AS "invoiceDate"'
                 ),

                 DB::raw(
                     'COALESCE(so."totalAmount",0) AS "totalAmount"'
                 ),

                 'so.status',
             ])

             ->where(
                 'so.dealerId',
                 $dealerId
             )

             ->whereBetween(
                 'so.invoiceDate',
                 [$fromDate, $toDate]
             )

             ->whereNull(
                 'so.deleted_at'
             )

             ->whereRaw(
                 "LOWER(TRIM(COALESCE(so.status::text,'')))
                  IN ('pending','draft','0')"
             )

             /*
             |--------------------------------------------------------------------------
             | Feed Company
             */
             ->where(function ($w) use (
                 $FEED_COMPANY_ID
             ) {

                 $w->where(
                     'so.companyId',
                     $FEED_COMPANY_ID
                 )
                 ->orWhereNull(
                     'so.companyId'
                 );
             })

             ->orderBy(
                 'so.invoiceDate',
                 'asc'
             )

             ->orderBy(
                 'so.id',
                 'asc'
             );


         $soRows = $soQ->get();


         foreach ($soRows as $r) {


             $details =
                 $this->resolveSalesOrderDetails(
                     (string) $r->feedId,
                     'SalesOrder'
                 );


             $pendingRows->push((object) [

                 /*
                 |--------------------------------------------------------------------------
                 | Actual Feed Order ID
                 |--------------------------------------------------------------------------
                 */
                 'id' => (int) $r->id,

                 'chartOfHeadId' =>
                     (int) $id,

                 'companyId' =>
                     (int) (
                         $r->companyId
                         ?? $FEED_COMPANY_ID
                     ),

                 'nameEn' =>
                     $companyNameById(
                         $r->companyId
                         ?? $FEED_COMPANY_ID
                     ),

                 'name' =>
                     $dbName,

                 /*
                 |--------------------------------------------------------------------------
                 | Voucher
                 |--------------------------------------------------------------------------
                 */
                 'voucherNo' =>
                     $r->feedId,

                 // approved feed order-এর same voucher type
                 'voucherType' =>
                     'SalesOrder',

                 'voucherDate' =>
                     $r->invoiceDate,

                 /*
                 |--------------------------------------------------------------------------
                 | Amount
                 |--------------------------------------------------------------------------
                 */
                 'debit' =>
                     (float) (
                         $r->totalAmount ?? 0
                     ),

                 'credit' => 0,

                 'note' =>
                     'Feed sale pending debit entry',

                 /*
                 |--------------------------------------------------------------------------
                 | Product Details
                 |--------------------------------------------------------------------------
                 */
                 'salesOrderDetails' =>
                     $this->normalizeDetailsForUI(
                         $details
                     ),

                 'paymentLines' => [],

                 'returnDetails' => [],
             ]);
         }
     }

         // =========================================================
    // 3) Pending Chicks Sale
    // =========================================================
    if ($dealerId > 0 && $type !== 'feed') {

        $chicksQ = DB::table('chicks_sales as so')
            ->select([
                'so.id',
                'so.companyId',
                'so.dealerId',
                'so.chicksId',
                'so.invoiceDate',
                DB::raw('COALESCE(so."totalAmount",0) as "totalAmount"'),
                'so.status',
            ])
            ->where('so.dealerId', $dealerId)
            ->whereBetween('so.invoiceDate', [$fromDate, $toDate])
            ->where(function ($w) {
                $w->whereRaw(
                    "LOWER(COALESCE(so.status::text,'')) IN ('pending','draft','0')"
                );
            })
            ->orderBy('so.invoiceDate', 'asc')
            ->orderBy('so.id', 'asc');


        /*
        |--------------------------------------------------------------------------
        | Type Filter
        |--------------------------------------------------------------------------
        */
        if ($type === 'chicks') {

            $chicksQ->where(
                'so.companyId',
                $CHICKS_COMPANY_ID
            );

        } elseif ($type === 'all') {

            // Chicks Sale শুধুই chicks company-এর
            $chicksQ->where(
                'so.companyId',
                $CHICKS_COMPANY_ID
            );
        }


        $chicksRows = $chicksQ->get();


        foreach ($chicksRows as $r) {

            /*
            |--------------------------------------------------------------------------
            | Chicks Product Details
            |--------------------------------------------------------------------------
            */
            $details = DB::table('chicks_sale_details as d')
                ->select([
                    DB::raw(
                        'COALESCE(d."invoiceName", \'Product\') as "productName"'
                    ),
                    DB::raw(
                        'COALESCE(d."saleQty",0) as "displayQty"'
                    ),
                    DB::raw(
                        'COALESCE(d."salePrice",0) as "salePrice"'
                    ),
                ])
                ->where('d.chicksId', $r->id)
                ->orderBy('d.id', 'asc')
                ->get()
                ->map(function ($x) {

                    return [
                        'productName' =>
                            $x->productName ?? 'Product',

                        'displayQty' =>
                            (float) ($x->displayQty ?? 0),

                        'salePrice' =>
                            (float) ($x->salePrice ?? 0),
                    ];

                })
                ->values()
                ->all();


            /*
            |--------------------------------------------------------------------------
            | Pending Row
            |--------------------------------------------------------------------------
            */
            $pendingRows->push((object) [

                'id' =>
                    (int) $r->id,

                'chartOfHeadId' =>
                    (int) $id,

                'companyId' =>
                    (int) ($r->companyId ?? $CHICKS_COMPANY_ID),

                'nameEn' =>
                    $companyNameById(
                        $r->companyId ?? $CHICKS_COMPANY_ID
                    ),

                'name' =>
                    $dbName,

                'voucherNo' =>
                    $r->chicksId,

                'voucherType' =>
                    'ChicksSales',

                'voucherDate' =>
                    $r->invoiceDate,

                'debit' =>
                    (float) ($r->totalAmount ?? 0),

                'credit' =>
                    0,

                'note' =>
                    'Chicks sale pending debit entry',

                'salesOrderDetails' =>
                    $details,

                'paymentLines' =>
                    [],

                'returnDetails' =>
                    [],
            ]);
        }
    }


     /*
     |--------------------------------------------------------------------------
     | Final Pending Report
     |--------------------------------------------------------------------------
     */
     $pendingReportData = $pendingRows
         ->sortBy(function ($row) {
             return
                 ($row->voucherDate ?? '')
                 . '-'
                 . str_pad(
                     (string) ($row->id ?? 0),
                     12,
                     '0',
                     STR_PAD_LEFT
                 );
         })
         ->values();

    return response()->json([
        'data' => [
            'dealer' => [
                'id'       => $dealer?->id,
                'name'     => $dealer?->tradeName,
                'dueLimit' => (float) ($dealer?->dueLimit ?? 0),
            ],
            'previousBalance'      => $previousBalance,
            'reportClosingBalance' => $reportClosingBalance,
            'reportData'           => $enriched,
            'pendingReportData'    => $pendingReportData,
        ]
    ], 200);
}

public function feedDealerLedgerReport(Request $request, $id)
{
    $request->validate([
        'fromDate' => 'required|date',
        'toDate'   => 'required|date|after_or_equal:fromDate',
        'type'     => 'nullable|in:feed,chicks,all',
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;
    $type     = strtolower($request->type ?? 'feed');

    $FEED_COMPANY_ID   = 2;
    $CHICKS_COMPANY_ID = 3;

    $openingBalance = (float) (AccountLedgerName::where('id', $id)->value('opening_balance') ?? 0);

    $ledger = AccountLedgerName::select('partyId', 'name',
    'code')
        ->where('id', $id)
        ->first();

    $dealer = null;
    if ($ledger && $ledger->partyId) {
        $dealer = Dealer::select('id', 'tradeName', 'dueLimit')
            ->where('id', $ledger->partyId)
            ->first();
    }

    $applyTypeFilter = function ($q) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
        if ($type === 'feed') {
            $q->where(function ($w) use ($FEED_COMPANY_ID) {
                $w->where('companyId', $FEED_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')
                         ->where('voucherType', 'not ilike', 'Chicks%');
                  });
            });
        } elseif ($type === 'chicks') {
            $q->where(function ($w) use ($CHICKS_COMPANY_ID) {
                $w->where('companyId', $CHICKS_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')
                         ->where('voucherType', 'ilike', 'Chicks%');
                  });
            });
        } else {
            $q->where(function ($w) use ($FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
                $w->whereIn('companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID])
                  ->orWhereNull('companyId');
            });
        }
    };

    // commission types বাদ
    $commissionVoucherTypes = [
        'FeedSaleCommission',
        'FeedSaleCommissionReturnAdjust',
    ];

    /* =========================================
     * Previous Balance (without commission)
     * opening_balance + before fromDate normal rows
     * ========================================= */
    $prevQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->where('voucherDate', '<', $fromDate)
        ->whereNotIn('voucherType', $commissionVoucherTypes);

    $applyTypeFilter($prevQ);

    $previousTransactionBalance = (float) ($prevQ
        ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
        ->value('balance') ?? 0);

    $previousBalance = $openingBalance + $previousTransactionBalance;

    /* =========================================
     * Report rows
     * ========================================= */
    $listQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereBetween('voucherDate', [$fromDate, $toDate]);

    $applyTypeFilter($listQ);

    $reportData = $listQ
        ->orderBy('voucherDate', 'asc')
        ->orderByRaw('"id" asc')
        ->get();

    // $enriched = $reportData->map(function ($t) {
    //     $details = $this->resolveSalesOrderDetails($t->voucherNo, $t->voucherType);
    //     $t->salesOrderDetails = $this->normalizeDetailsForUI($details);
    //     return $t;
    // });

    
$enriched = $reportData->map(function ($t) {

    $details = $this->resolveSalesOrderDetails(
        $t->voucherNo,
        $t->voucherType
    );

    $t->salesOrderDetails = $this->normalizeDetailsForUI($details);

    return $t;
});

// Resolve sector names once for all ledger rows.
// No changes to debit, credit, balance or commission.

$sectorIds = $enriched
    ->flatMap(function ($row) {
        return collect($row->salesOrderDetails ?? [])
            ->pluck('sectorId');
    })
    ->filter()
    ->unique()
    ->values();

$sectorNames = DB::table('sectors')
    ->whereIn('id', $sectorIds->all())
    ->pluck('name', 'id');

$enriched->each(function ($row) use ($sectorNames) {

    $names = collect($row->salesOrderDetails ?? [])
        ->pluck('sectorId')
        ->filter()
        ->unique()
        ->map(function ($sectorId) use ($sectorNames) {
            return $sectorNames->get($sectorId);
        })
        ->filter()
        ->values();

    $row->sectorName = $names->implode(', ');
});


///

/*
|--------------------------------------------------------------------------
| Approved Payment Receive Details
| Only enrich PaymentReceive rows.
| No changes to existing ledger balances.
|--------------------------------------------------------------------------
*/

// Collect unique Payment Receive vouchers from ledger rows.
$paymentVoucherNos = $enriched
    ->filter(function ($row) {
        return strtolower(
            preg_replace('/\s+/', '', (string) $row->voucherType)
        ) === 'paymentreceive';
    })
    ->pluck('voucherNo')
    ->filter()
    ->unique()
    ->values();

// Fetch records once, including existing model relationships.
$paymentRecords = PaymentReceiveInfo::query()
    ->with([
        'bank',
        'pFor',
        'payConcern',
    ])
    ->whereIn('voucherNo', $paymentVoucherNos->all())
    ->where('recType', 1)
    ->when($dealerId = (int) ($ledger?->partyId ?? 0), function ($q) use ($dealerId) {
        $q->where('chartOfHeadId', $dealerId);
    })
    ->get()
    ->keyBy('voucherNo');

// Add payment details without modifying ledger transactions.
$enriched->each(function ($row) use ($paymentRecords) {

    $row->paymentDetails = null;

    $voucherType = strtolower(
        preg_replace('/\s+/', '', (string) $row->voucherType)
    );

    if ($voucherType !== 'paymentreceive') {
        return;
    }

    $payment = $paymentRecords->get($row->voucherNo);

    if (!$payment) {
        return;
    }

    // Ensure payment belongs to the same company
    // as the ledger transaction.
    if (
        $row->companyId !== null &&
        (int) $payment->companyId !== (int) $row->companyId
    ) {
        return;
    }

    $row->paymentDetails = [
        'id' => $payment->id,
        'voucherNo' => $payment->voucherNo,

        'bankName' => $payment->bank?->bankName,
        'bankShortName' => $payment->bank?->shortName,
        'bankAccountNo' => $payment->bank?->accountNo,

        'paymentMode' => $payment->paymentMode,
        'paymentFor' => $payment->pFor?->name,

        'invoiceType' => (string) $payment->invoiceType === '1'
            ? 'With Voucher'
            : 'Without Voucher',

        'transactionId' => $payment->trxId,
        'reference' => $payment->ref,
        'checkNo' => $payment->checkNo,
        'checkDate' => $payment->checkDate,

        'paymentConcern' => $payment->payConcern?->employeeName,

        'amount' => (float) $payment->amount,
        'receivedDate' => $payment->recDate,
    ];
});

///


    /* =========================================
     * Report Closing Balance (without commission)
     * ========================================= */
    $periodNormalDebit = (float) $enriched
        ->whereNotIn('voucherType', $commissionVoucherTypes)
        ->sum(function ($row) {
            return (float) ($row->debit ?? 0);
        });

    $periodNormalCredit = (float) $enriched
        ->whereNotIn('voucherType', $commissionVoucherTypes)
        ->sum(function ($row) {
            return (float) ($row->credit ?? 0);
        });

    $reportClosingBalance = $previousBalance + ($periodNormalDebit - $periodNormalCredit);

    //
    /* =========================================
     * Pending Report Data
     * ========================================= */

     $dealerId = (int) ($ledger?->partyId ?? 0);

     $pendingRows = collect();

     $dbName = trim(
         ($ledger?->name ?? $dealer?->tradeName ?? '')
         . (!empty($ledger?->code) ? ' (' . $ledger->code . ')' : '')
     );

     /*
     |--------------------------------------------------------------------------
     | Pending row company name
     |--------------------------------------------------------------------------
     */
     $companyNameById = function ($companyId) use (
         $type,
         $FEED_COMPANY_ID,
         $CHICKS_COMPANY_ID
     ) {
         $cid = (int) $companyId;

         if ($cid === $FEED_COMPANY_ID) {
             return 'Demo Feed';
         }

         if ($cid === $CHICKS_COMPANY_ID) {
             return 'Demo Trading Ltd.';
         }

         // Legacy companyId null fallback
         if ($type === 'chicks') {
             return 'Demo Trading Ltd.';
         }

         return 'Demo Feed';
     };


     // =========================================================
     // 1) Pending PaymentReceive
     // =========================================================
     if ($dealerId > 0) {

         $prQ = DB::table('view_payment_receive_infos as pri')
             ->select([
                 'pri.id',
                 'pri.companyId',

                 DB::raw(
                     'pri."voucherNo" AS "voucherNo"'
                 ),

                 DB::raw(
                     'COALESCE(pri."recDate", pri.created_at::date) AS "voucherDate"'
                 ),

                 DB::raw(
                     'pri.amount AS amount'
                 ),

                 DB::raw(
                     'pri."paymentforname" AS "paymentforname"'
                 ),

                 DB::raw(
                     'COALESCE(pri."shortname", pri."bankname") AS "bankLabel"'
                 ),

                 'pri.status',
             ])

             // chicksDealerLedgerReport-এর same logic
             ->whereRaw(
                 'pri."chartOfHeadId" = ?',
                 [$dealerId]
             )

             ->whereBetween(
                 DB::raw(
                     'COALESCE(pri."recDate", pri.created_at::date)'
                 ),
                 [$fromDate, $toDate]
             )

             ->where('pri.status', 0);


         /*
         |--------------------------------------------------------------------------
         | Type filter
         |--------------------------------------------------------------------------
         */
         if ($type === 'feed') {

             $prQ->whereRaw(
                 'pri."companyId" = ?',
                 [$FEED_COMPANY_ID]
             );

         } elseif ($type === 'chicks') {

             $prQ->whereRaw(
                 'pri."companyId" = ?',
                 [$CHICKS_COMPANY_ID]
             );

         } else {

             $prQ->whereIn(
                 DB::raw('pri."companyId"'),
                 [
                     $FEED_COMPANY_ID,
                     $CHICKS_COMPANY_ID,
                 ]
             );
         }


         $prRows = $prQ
             ->orderByRaw(
                 'COALESCE(pri."recDate", pri.created_at::date) ASC, pri."id" ASC'
             )
             ->get();


         foreach ($prRows as $r) {

             $pendingRows->push((object) [

                 'id' => (int) $r->id,

                 'chartOfHeadId' => (int) $id,

                 'nameEn' => $companyNameById(
                     $r->companyId
                 ),

                 'name' => $dbName,

                 'voucherNo' => $r->voucherNo,

                 'voucherType' => 'PaymentReceive',

                 'voucherDate' => $r->voucherDate,

                 'debit' => 0,

                 'credit' => (float) (
                     $r->amount ?? 0
                 ),

                 'note' =>
                     'Payment Receive pending credit entry',


                 'paymentLines' => [[

                     'shortName' =>
                         $r->bankLabel ?? '—',

                     'bankName' =>
                         $r->bankLabel ?? '—',

                     'amount' =>
                         (float) ($r->amount ?? 0),

                 ]],


                 'salesOrderDetails' => [],

                 'returnDetails' => [],
             ]);
         }
     }


     // =========================================================
     // 2) Pending Feed Sale
     // =========================================================

     if (
         $dealerId > 0
         && $type !== 'chicks'
     ) {

         $soQ = DB::table('feed_orders as so')

             ->select([

                 'so.id',

                 'so.companyId',

                 'so.dealerId',

                 DB::raw(
                     'so."feedId" AS "feedId"'
                 ),

                 DB::raw(
                     'so."invoiceDate" AS "invoiceDate"'
                 ),

                 DB::raw(
                     'COALESCE(so."totalAmount",0) AS "totalAmount"'
                 ),

                 'so.status',
             ])

             ->where(
                 'so.dealerId',
                 $dealerId
             )

             ->whereBetween(
                 'so.invoiceDate',
                 [$fromDate, $toDate]
             )

             ->whereNull(
                 'so.deleted_at'
             )

             ->whereRaw(
                 "LOWER(TRIM(COALESCE(so.status::text,'')))
                  IN ('pending','draft','0')"
             )

             /*
             |--------------------------------------------------------------------------
             | Feed Company
             */
             ->where(function ($w) use (
                 $FEED_COMPANY_ID
             ) {

                 $w->where(
                     'so.companyId',
                     $FEED_COMPANY_ID
                 )
                 ->orWhereNull(
                     'so.companyId'
                 );
             })

             ->orderBy(
                 'so.invoiceDate',
                 'asc'
             )

             ->orderBy(
                 'so.id',
                 'asc'
             );


         $soRows = $soQ->get();


         foreach ($soRows as $r) {


             $details =
                 $this->resolveSalesOrderDetails(
                     (string) $r->feedId,
                     'SalesOrder'
                 );


             $pendingRows->push((object) [

                 /*
                 |--------------------------------------------------------------------------
                 | Actual Feed Order ID
                 |--------------------------------------------------------------------------
                 */
                 'id' => (int) $r->id,

                 'chartOfHeadId' =>
                     (int) $id,

                 'companyId' =>
                     (int) (
                         $r->companyId
                         ?? $FEED_COMPANY_ID
                     ),

                 'nameEn' =>
                     $companyNameById(
                         $r->companyId
                         ?? $FEED_COMPANY_ID
                     ),

                 'name' =>
                     $dbName,

                 /*
                 |--------------------------------------------------------------------------
                 | Voucher
                 |--------------------------------------------------------------------------
                 */
                 'voucherNo' =>
                     $r->feedId,

                 // approved feed order-এর same voucher type
                 'voucherType' =>
                     'SalesOrder',

                 'voucherDate' =>
                     $r->invoiceDate,

                 /*
                 |--------------------------------------------------------------------------
                 | Amount
                 |--------------------------------------------------------------------------
                 */
                 'debit' =>
                     (float) (
                         $r->totalAmount ?? 0
                     ),

                 'credit' => 0,

                 'note' =>
                     'Feed sale pending debit entry',

                 /*
                 |--------------------------------------------------------------------------
                 | Product Details
                 |--------------------------------------------------------------------------
                 */
                 'salesOrderDetails' =>
                     $this->normalizeDetailsForUI(
                         $details
                     ),

                 'paymentLines' => [],

                 'returnDetails' => [],
             ]);
         }
     }

         // =========================================================
    // 3) Pending Chicks Sale
    // =========================================================
    if ($dealerId > 0 && $type !== 'feed') {

        $chicksQ = DB::table('chicks_sales as so')
            ->select([
                'so.id',
                'so.companyId',
                'so.dealerId',
                'so.chicksId',
                'so.invoiceDate',
                DB::raw('COALESCE(so."totalAmount",0) as "totalAmount"'),
                'so.status',
            ])
            ->where('so.dealerId', $dealerId)
            ->whereBetween('so.invoiceDate', [$fromDate, $toDate])
            ->where(function ($w) {
                $w->whereRaw(
                    "LOWER(COALESCE(so.status::text,'')) IN ('pending','draft','0')"
                );
            })
            ->orderBy('so.invoiceDate', 'asc')
            ->orderBy('so.id', 'asc');


        /*
        |--------------------------------------------------------------------------
        | Type Filter
        |--------------------------------------------------------------------------
        */
        if ($type === 'chicks') {

            $chicksQ->where(
                'so.companyId',
                $CHICKS_COMPANY_ID
            );

        } elseif ($type === 'all') {

            // Chicks Sale শুধুই chicks company-এর
            $chicksQ->where(
                'so.companyId',
                $CHICKS_COMPANY_ID
            );
        }


        $chicksRows = $chicksQ->get();


        foreach ($chicksRows as $r) {

            /*
            |--------------------------------------------------------------------------
            | Chicks Product Details
            |--------------------------------------------------------------------------
            */
            $details = DB::table('chicks_sale_details as d')
                ->select([
                    DB::raw(
                        'COALESCE(d."invoiceName", \'Product\') as "productName"'
                    ),
                    DB::raw(
                        'COALESCE(d."saleQty",0) as "displayQty"'
                    ),
                    DB::raw(
                        'COALESCE(d."salePrice",0) as "salePrice"'
                    ),
                ])
                ->where('d.chicksId', $r->id)
                ->orderBy('d.id', 'asc')
                ->get()
                ->map(function ($x) {

                    return [
                        'productName' =>
                            $x->productName ?? 'Product',

                        'displayQty' =>
                            (float) ($x->displayQty ?? 0),

                        'salePrice' =>
                            (float) ($x->salePrice ?? 0),
                    ];

                })
                ->values()
                ->all();


            /*
            |--------------------------------------------------------------------------
            | Pending Row
            |--------------------------------------------------------------------------
            */
            $pendingRows->push((object) [

                'id' =>
                    (int) $r->id,

                'chartOfHeadId' =>
                    (int) $id,

                'companyId' =>
                    (int) ($r->companyId ?? $CHICKS_COMPANY_ID),

                'nameEn' =>
                    $companyNameById(
                        $r->companyId ?? $CHICKS_COMPANY_ID
                    ),

                'name' =>
                    $dbName,

                'voucherNo' =>
                    $r->chicksId,

                'voucherType' =>
                    'ChicksSales',

                'voucherDate' =>
                    $r->invoiceDate,

                'debit' =>
                    (float) ($r->totalAmount ?? 0),

                'credit' =>
                    0,

                'note' =>
                    'Chicks sale pending debit entry',

                'salesOrderDetails' =>
                    $details,

                'paymentLines' =>
                    [],

                'returnDetails' =>
                    [],
            ]);
        }
    }


     /*
     |--------------------------------------------------------------------------
     | Final Pending Report
     |--------------------------------------------------------------------------
     */
     $pendingReportData = $pendingRows
         ->sortBy(function ($row) {
             return
                 ($row->voucherDate ?? '')
                 . '-'
                 . str_pad(
                     (string) ($row->id ?? 0),
                     12,
                     '0',
                     STR_PAD_LEFT
                 );
         })
         ->values();

        
// Pending sales sector names
$pendingSectorIds = $pendingReportData
    ->flatMap(function ($row) {
        return collect($row->salesOrderDetails ?? [])
            ->pluck('sectorId');
    })
    ->filter()
    ->unique()
    ->values();

$pendingSectorNames = DB::table('sectors')
    ->whereIn('id', $pendingSectorIds->all())
    ->pluck('name', 'id');

$pendingReportData->each(function ($row) use ($pendingSectorNames) {
    $row->sectorName = collect($row->salesOrderDetails ?? [])
        ->pluck('sectorId')
        ->filter()
        ->unique()
        ->map(function ($sectorId) use ($pendingSectorNames) {
            return $pendingSectorNames->get($sectorId);
        })
        ->filter()
        ->implode(', ');
});
 

    return response()->json([
        'data' => [
            'dealer' => [
                'id'       => $dealer?->id,
                'name'     => $dealer?->tradeName,
                'dueLimit' => (float) ($dealer?->dueLimit ?? 0),
            ],
            'previousBalance'      => $previousBalance,
            'reportClosingBalance' => $reportClosingBalance,
            'reportData'           => $enriched,
            'pendingReportData'    => $pendingReportData,
        ]
    ], 200);
}


    public function feedDealerCommissionSummary(int $dealerId): JsonResponse
{
    $rows = DB::table('commission_products as cp')
        ->join('products as p', 'p.id', '=', 'cp.productId')
        ->join('commissions as c', 'c.id', '=', 'cp.commissionId')
        ->where('c.dealerId', $dealerId)
        ->where('c.status', 'approved')
        ->where('cp.productStatus', 'active')
        ->select(
            'p.shortName',
            DB::raw('SUM(cp."currentProductAmount") as "totalPrice"'),
            DB::raw('COALESCE(SUM(cp."monthlyTargetQuantity"), 0) as "monthlyTargetQuantity"'),
            DB::raw('COALESCE(SUM(cp."yearlyTargetQuantity"), 0) as "yearlyTargetQuantity"')
        )
        // ->groupBy('p.id','p.shortName')
        ->groupBy('p.shortName')
        ->orderBy('p.shortName')
        ->get();

    return response()->json([
        'data' => $rows
    ], 200);
}


// chicksDealerLedgerReport



public function chicksDealerLedgerReport000(Request $request, $id)
{
    $request->validate([
        'fromDate' => 'required|date',
        'toDate'   => 'required|date|after_or_equal:fromDate',
        'type'     => 'nullable|in:feed,chicks,all',
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;
    $type     = strtolower($request->type ?? 'chicks');

    $FEED_COMPANY_ID   = 2;
    $CHICKS_COMPANY_ID = 3;

    // ✅ dueLimit এখানে নেব না (dealers table থেকে নেব)
    $acc = AccountLedgerName::select(
            'id',
            'name',
            'code',
            'partyId',
            'opening_balance',
            'othersPCurrentBalance',
            'current_balance',
            'chicksCurrentBalance'
        )
        ->find($id);

    if (!$acc) {
        return response()->json(['message' => 'Account ledger not found'], 404);
    }

    //  Dealer (dueLimit)
    $dealer = null;
    if (!empty($acc->partyId)) {
        $dealer = Dealer::select('id', 'tradeName', 'dueLimit')
            ->where('id', $acc->partyId)
            ->first();
    }

    $openingFeed   = (float) ($acc->opening_balance ?? 0);
    $openingChicks = (float) ($acc->othersPCurrentBalance ?? 0);

    // ✅ Pending rows company label mapper
    $companyNameById = function ($companyId) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
        $cid = (int) $companyId;

        if ($cid === $FEED_COMPANY_ID) {
            return 'Demo Feed';
        }
        if ($cid === $CHICKS_COMPANY_ID) {
            return 'Demo Trading Ltd.';
        }

        // companyId null হলে type ধরে fallback
        if ($type === 'feed') {
            return 'Demo Feed';
        }
        return 'Demo Trading Ltd.';
    };

    $applyTypeFilter = function ($q) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
        if ($type === 'feed') {
            $q->where(function ($w) use ($FEED_COMPANY_ID) {
                $w->where('companyId', $FEED_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')->where('voucherType', 'not ilike', 'Chicks%');
                  });
            });
        } elseif ($type === 'chicks') {
            $q->where(function ($w) use ($CHICKS_COMPANY_ID) {
                $w->where('companyId', $CHICKS_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')->where('voucherType', 'ilike', 'Chicks%');
                  });
            });
        } else {
            $q->where(function ($w) use ($FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
                $w->whereIn('companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID])
                  ->orWhereNull('companyId');
            });
        }
    };

    // ================= Previous balance =================
    $basePrevQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->where('voucherDate', '<', $fromDate);

    $feedPrevTxn = (float) ((clone $basePrevQ)
        ->where(function ($w) use ($FEED_COMPANY_ID) {
            $w->where('companyId', $FEED_COMPANY_ID)
              ->orWhere(function ($w2) {
                  $w2->whereNull('companyId')->where('voucherType', 'not ilike', 'Chicks%');
              });
        })
        ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
        ->value('balance') ?? 0);

    $chicksPrevTxn = (float) ((clone $basePrevQ)
        ->where(function ($w) use ($CHICKS_COMPANY_ID) {
            $w->where('companyId', $CHICKS_COMPANY_ID)
              ->orWhere(function ($w2) {
                  $w2->whereNull('companyId')->where('voucherType', 'ilike', 'Chicks%');
              });
        })
        ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
        ->value('balance') ?? 0);

    $previousFeed   = $feedPrevTxn   + $openingFeed;
    $previousChicks = $chicksPrevTxn + $openingChicks;

    $previousBalances = [
        'feed'   => $previousFeed,
        'chicks' => $previousChicks,
        'total'  => $previousFeed + $previousChicks,
    ];

    $previousBalanceForType = $type === 'feed'
        ? $previousFeed
        : ($type === 'chicks' ? $previousChicks : ($previousFeed + $previousChicks));

    // ✅ Closing Balance (type-wise)
    $feedCurrentBalance   = (float) ($acc->current_balance ?? 0);
    $chicksCurrentBalance = (float) ($acc->chicksCurrentBalance ?? 0);

    $closingBalanceForType = $type === 'feed'
        ? $feedCurrentBalance
        : ($type === 'chicks' ? $chicksCurrentBalance : ($feedCurrentBalance + $chicksCurrentBalance));

    // ================= Approved list =================
    $listQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate', 'asc');

    $applyTypeFilter($listQ);
    $reportData = $listQ->get();

    $enriched = $reportData->map(function ($t) {
        $details = $this->resolveSalesOrderDetails($t->voucherNo, $t->voucherType);
        $t->salesOrderDetails = $this->normalizeDetailsForUI($details);

        $t->paymentLines = $this->resolvePaymentReceiveLines($t->voucherNo, $t->voucherType);
        $t->returnDetails = $this->resolveReturnDetails($t->voucherNo, $t->voucherType);

        return $t;
    });

    // ================= dealerId from view =================
    $dealerId = (int) (
        ($reportData->first()->partyId ?? null)
        ?? CompanyAndDealerBasedTransactionView::query()
               ->where('chartOfHeadId', $id)
               ->orderBy('id', 'asc')
               ->value('partyId')
        ?? 0
    );

    $pendingRows = collect();
    $dbName = trim(($acc->name ?? '') . ' (' . ($acc->code ?? '') . ')');

    // =========================================================
    // ✅ 1) Pending PaymentReceive (status=0)
    // =========================================================
    if ($dealerId > 0) {

        $prQ = DB::table('view_payment_receive_infos as pri')
            ->select([
                'pri.id',
                'pri.companyId',
                DB::raw('pri."voucherNo" AS "voucherNo"'),
                DB::raw('COALESCE(pri."recDate", pri.created_at::date) AS "voucherDate"'),
                DB::raw('pri.amount AS amount'),
                DB::raw('pri."paymentforname" AS "paymentforname"'),
                DB::raw('COALESCE(pri."shortname", pri."bankname") AS "bankLabel"'),
                'pri.status',
            ])
            ->whereRaw('pri."chartOfHeadId" = ?', [$dealerId])
            ->whereBetween(DB::raw('COALESCE(pri."recDate", pri.created_at::date)'), [$fromDate, $toDate])
            ->where('pri.status', 0);

        if ($type === 'feed') {
            $prQ->whereRaw('pri."companyId" = ?', [$FEED_COMPANY_ID]);
        } elseif ($type === 'chicks') {
            $prQ->whereRaw('pri."companyId" = ?', [$CHICKS_COMPANY_ID]);
        } else {
            $prQ->whereIn(DB::raw('pri."companyId"'), [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID]);
        }

        $prRows = $prQ
            ->orderByRaw('COALESCE(pri."recDate", pri.created_at::date) ASC, pri."id" ASC')
            ->get();

        foreach ($prRows as $r) {
            $pendingRows->push((object)[
                'id'            => (int) $r->id,
                'chartOfHeadId' => (int) $id,
                'nameEn'        => $companyNameById($r->companyId), // ✅ fixed
                'name'          => $dbName,
                'voucherNo'     => $r->voucherNo,
                'voucherType'   => 'PaymentReceive',
                'voucherDate'   => $r->voucherDate,
                'debit'         => 0,
                'credit'        => (float) ($r->amount ?? 0),
                'note'          => 'Payment Receive pending credit entry',

                'paymentLines' => [[
                    'shortName' => $r->bankLabel ?? '—',
                    'bankName'  => $r->bankLabel ?? '—',
                    'amount'    => (float) ($r->amount ?? 0),
                ]],
                'salesOrderDetails' => [],
                'returnDetails'     => [],
            ]);
        }
    }

    // =========================================================
    // ✅ 2) Pending Chicks Sale
    // =========================================================
    if ($dealerId > 0 && $type !== 'feed') {

        $soQ = DB::table('chicks_sales as so')
            ->select([
                'so.id',
                'so.companyId',
                'so.dealerId',
                'so.chicksId',
                'so.invoiceDate',
                DB::raw('COALESCE(so."totalAmount",0) as "totalAmount"'),
                'so.status',
            ])
            ->where('so.dealerId', $dealerId)
            ->whereBetween('so.invoiceDate', [$fromDate, $toDate])
            ->where(function ($w) {
                $w->whereRaw("LOWER(COALESCE(so.status::text,'')) IN ('pending','draft','0')");
            })
            ->orderBy('so.invoiceDate', 'asc');

        if ($type === 'chicks') {
            $soQ->where('so.companyId', $CHICKS_COMPANY_ID);
        } elseif ($type === 'all') {
            $soQ->whereIn('so.companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID]);
        } else {
            $soQ->where('so.companyId', $FEED_COMPANY_ID);
        }

        $soRows = $soQ->get();

        foreach ($soRows as $r) {
            $details = DB::table('chicks_sale_details as d')
                ->select([
                    DB::raw('COALESCE(d."invoiceName", \'Product\') as "productName"'),
                    DB::raw('COALESCE(d."saleQty",0) as "displayQty"'),
                    DB::raw('COALESCE(d."salePrice",0) as "salePrice"'),
                ])
                ->where('d.chicksId', $r->id)
                ->orderBy('d.id', 'asc')
                ->get()
                ->map(function ($x) {
                    return [
                        'productName' => $x->productName ?? 'Product',
                        'displayQty'  => (float) ($x->displayQty ?? 0),
                        'salePrice'   => (float) ($x->salePrice ?? 0),
                    ];
                })->values()->all();

            $pendingRows->push((object)[
                'id'            => (int) $r->id,
                'chartOfHeadId' => (int) $id,
                'nameEn'        => $companyNameById($r->companyId), // ✅ fixed
                'name'          => $dbName,
                'voucherNo'     => $r->chicksId,
                'voucherType'   => 'ChicksSales',
                'voucherDate'   => $r->invoiceDate,
                'debit'         => (float) ($r->totalAmount ?? 0),
                'credit'        => 0,
                'note'          => 'Chicks sale pending debit entry',
                'salesOrderDetails' => $details,
                'paymentLines'      => [],
                'returnDetails'     => [],
            ]);
        }
    }

    $pendingReportData = $pendingRows->sortBy('voucherDate')->values();

    return response()->json([
        'data' => [
            // ✅ dealer থেকে dueLimit
            'dealer' => [
                'id'       => $dealer?->id,
                'name'     => $dealer?->tradeName,
                'dueLimit' => (float) ($dealer?->dueLimit ?? 0),
            ],

            // ✅ chicks page header closing
            'closingBalance'   => $closingBalanceForType,

            'previousBalance'  => $previousBalanceForType,
            'previousBalances' => $previousBalances,
            'reportData'       => $enriched,
            'pendingReportData'=> $pendingReportData,
        ],
    ], 200);
}

public function chicksDealerLedgerReport(Request $request, $id)
{
    $request->validate([
        'fromDate' => 'required|date',
        'toDate'   => 'required|date|after_or_equal:fromDate',
        'type'     => 'nullable|in:feed,chicks,all',
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;
    $type     = strtolower($request->type ?? 'chicks');

    $FEED_COMPANY_ID   = 2;
    $CHICKS_COMPANY_ID = 3;

    // ✅ dueLimit এখানে নেব না (dealers table থেকে নেব)
    $acc = AccountLedgerName::select(
            'id',
            'name',
            'code',
            'partyId',
            'opening_balance',
            'othersPCurrentBalance',
            'current_balance',
            'chicksCurrentBalance'
        )
        ->find($id);

    if (!$acc) {
        return response()->json(['message' => 'Account ledger not found'], 404);
    }

    //  Dealer (dueLimit)
    $dealer = null;
    if (!empty($acc->partyId)) {
        $dealer = Dealer::select('id', 'tradeName', 'dueLimit')
            ->where('id', $acc->partyId)
            ->first();
    }

    $openingFeed   = (float) ($acc->opening_balance ?? 0);
    $openingChicks = (float) ($acc->othersPCurrentBalance ?? 0);

    // ✅ Pending rows company label mapper
    $companyNameById = function ($companyId) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
        $cid = (int) $companyId;

        if ($cid === $FEED_COMPANY_ID) {
            return 'Demo Feed';
        }
        if ($cid === $CHICKS_COMPANY_ID) {
            return 'Demo Trading Ltd.';
        }

        // companyId null হলে type ধরে fallback
        if ($type === 'feed') {
            return 'Demo Feed';
        }
        return 'Demo Trading Ltd.';
    };

    $applyTypeFilter = function ($q) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
        if ($type === 'feed') {
            $q->where(function ($w) use ($FEED_COMPANY_ID) {
                $w->where('companyId', $FEED_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')->where('voucherType', 'not ilike', 'Chicks%');
                  });
            });
        } elseif ($type === 'chicks') {
            $q->where(function ($w) use ($CHICKS_COMPANY_ID) {
                $w->where('companyId', $CHICKS_COMPANY_ID)
                  ->orWhere(function ($w2) {
                      $w2->whereNull('companyId')->where('voucherType', 'ilike', 'Chicks%');
                  });
            });
        } else {
            $q->where(function ($w) use ($FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
                $w->whereIn('companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID])
                  ->orWhereNull('companyId');
            });
        }
    };

    // ================= Previous balance =================
    $basePrevQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->where('voucherDate', '<', $fromDate);

    $feedPrevTxn = (float) ((clone $basePrevQ)
        ->where(function ($w) use ($FEED_COMPANY_ID) {
            $w->where('companyId', $FEED_COMPANY_ID)
              ->orWhere(function ($w2) {
                  $w2->whereNull('companyId')->where('voucherType', 'not ilike', 'Chicks%');
              });
        })
        ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
        ->value('balance') ?? 0);

    $chicksPrevTxn = (float) ((clone $basePrevQ)
        ->where(function ($w) use ($CHICKS_COMPANY_ID) {
            $w->where('companyId', $CHICKS_COMPANY_ID)
              ->orWhere(function ($w2) {
                  $w2->whereNull('companyId')->where('voucherType', 'ilike', 'Chicks%');
              });
        })
        ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
        ->value('balance') ?? 0);

    $previousFeed   = $feedPrevTxn   + $openingFeed;
    $previousChicks = $chicksPrevTxn + $openingChicks;

    $previousBalances = [
        'feed'   => $previousFeed,
        'chicks' => $previousChicks,
        'total'  => $previousFeed + $previousChicks,
    ];

    $previousBalanceForType = $type === 'feed'
        ? $previousFeed
        : ($type === 'chicks' ? $previousChicks : ($previousFeed + $previousChicks));

    // ✅ Closing Balance (type-wise)
    $feedCurrentBalance   = (float) ($acc->current_balance ?? 0);
    $chicksCurrentBalance = (float) ($acc->chicksCurrentBalance ?? 0);

    $closingBalanceForType = $type === 'feed'
        ? $feedCurrentBalance
        : ($type === 'chicks' ? $chicksCurrentBalance : ($feedCurrentBalance + $chicksCurrentBalance));

    // ================= Approved list =================
    $listQ = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate', 'asc');

    $applyTypeFilter($listQ);
    $reportData = $listQ->get();

    $enriched = $reportData->map(function ($t) {
        $details = $this->resolveSalesOrderDetails($t->voucherNo, $t->voucherType);
        $t->salesOrderDetails = $this->normalizeDetailsForUI($details);

        $t->paymentLines = $this->resolvePaymentReceiveLines($t->voucherNo, $t->voucherType);
        $t->returnDetails = $this->resolveReturnDetails($t->voucherNo, $t->voucherType);

        return $t;
    });

    // ================= dealerId from view =================
    $dealerId = (int) (
        ($reportData->first()->partyId ?? null)
        ?? CompanyAndDealerBasedTransactionView::query()
               ->where('chartOfHeadId', $id)
               ->orderBy('id', 'asc')
               ->value('partyId')
        ?? 0
    );

    $pendingRows = collect();
    $dbName = trim(($acc->name ?? '') . ' (' . ($acc->code ?? '') . ')');

    // =========================================================
    // ✅ 1) Pending PaymentReceive (status=0)
    // =========================================================
    if ($dealerId > 0) {

        $prQ = DB::table('view_payment_receive_infos as pri')
            ->select([
                'pri.id',
                'pri.companyId',
                DB::raw('pri."voucherNo" AS "voucherNo"'),
                DB::raw('COALESCE(pri."recDate", pri.created_at::date) AS "voucherDate"'),
                DB::raw('pri.amount AS amount'),
                DB::raw('pri."paymentforname" AS "paymentforname"'),
                DB::raw('COALESCE(pri."shortname", pri."bankname") AS "bankLabel"'),
                'pri.status',
            ])
            ->whereRaw('pri."chartOfHeadId" = ?', [$dealerId])
            ->whereBetween(DB::raw('COALESCE(pri."recDate", pri.created_at::date)'), [$fromDate, $toDate])
            ->where('pri.status', 0)
            ->whereNotIn('pri.id', function ($query) {
                $query->select('id')
                    ->from('payment_receive_infos')
                    ->whereNotNull('deleted_at');
            });

        if ($type === 'feed') {
            $prQ->whereRaw('pri."companyId" = ?', [$FEED_COMPANY_ID]);
        } elseif ($type === 'chicks') {
            $prQ->whereRaw('pri."companyId" = ?', [$CHICKS_COMPANY_ID]);
        } else {
            $prQ->whereIn(DB::raw('pri."companyId"'), [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID]);
        }

        $prRows = $prQ
            ->orderByRaw('COALESCE(pri."recDate", pri.created_at::date) ASC, pri."id" ASC')
            ->get();

        foreach ($prRows as $r) {
            $pendingRows->push((object)[
                'id'            => (int) $r->id,
                'chartOfHeadId' => (int) $id,
                'nameEn'        => $companyNameById($r->companyId), // ✅ fixed
                'name'          => $dbName,
                'voucherNo'     => $r->voucherNo,
                'voucherType'   => 'PaymentReceive',
                'voucherDate'   => $r->voucherDate,
                'debit'         => 0,
                'credit'        => (float) ($r->amount ?? 0),
                'note'          => 'Payment Receive pending credit entry',

                'paymentLines' => [[
                    'shortName' => $r->bankLabel ?? '—',
                    'bankName'  => $r->bankLabel ?? '—',
                    'amount'    => (float) ($r->amount ?? 0),
                ]],
                'salesOrderDetails' => [],
                'returnDetails'     => [],
            ]);
        }
    }

    // =========================================================
    // ✅ 2) Pending Chicks Sale
    // =========================================================
    if ($dealerId > 0 && $type !== 'feed') {

        $soQ = DB::table('chicks_sales as so')
            ->select([
                'so.id',
                'so.companyId',
                'so.dealerId',
                'so.chicksId',
                'so.invoiceDate',
                DB::raw('COALESCE(so."totalAmount",0) as "totalAmount"'),
                'so.status',
            ])
            ->where('so.dealerId', $dealerId)
            ->whereBetween('so.invoiceDate', [$fromDate, $toDate])
            ->where(function ($w) {
                $w->whereRaw("LOWER(COALESCE(so.status::text,'')) IN ('pending','draft','0')");
            })
            ->orderBy('so.invoiceDate', 'asc');

        if ($type === 'chicks') {
            $soQ->where('so.companyId', $CHICKS_COMPANY_ID);
        } elseif ($type === 'all') {
            $soQ->whereIn('so.companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID]);
        } else {
            $soQ->where('so.companyId', $FEED_COMPANY_ID);
        }

        $soRows = $soQ->get();

        foreach ($soRows as $r) {
            $details = DB::table('chicks_sale_details as d')
                ->select([
                    DB::raw('COALESCE(d."invoiceName", \'Product\') as "productName"'),
                    DB::raw('COALESCE(d."saleQty",0) as "displayQty"'),
                    DB::raw('COALESCE(d."salePrice",0) as "salePrice"'),
                ])
                ->where('d.chicksId', $r->id)
                ->orderBy('d.id', 'asc')
                ->get()
                ->map(function ($x) {
                    return [
                        'productName' => $x->productName ?? 'Product',
                        'displayQty'  => (float) ($x->displayQty ?? 0),
                        'salePrice'   => (float) ($x->salePrice ?? 0),
                    ];
                })->values()->all();

            $pendingRows->push((object)[
                'id'            => (int) $r->id,
                'chartOfHeadId' => (int) $id,
                'nameEn'        => $companyNameById($r->companyId), // ✅ fixed
                'name'          => $dbName,
                'voucherNo'     => $r->chicksId,
                'voucherType'   => 'ChicksSales',
                'voucherDate'   => $r->invoiceDate,
                'debit'         => (float) ($r->totalAmount ?? 0),
                'credit'        => 0,
                'note'          => 'Chicks sale pending debit entry',
                'salesOrderDetails' => $details,
                'paymentLines'      => [],
                'returnDetails'     => [],
            ]);
        }
    }

    $pendingReportData = $pendingRows->sortBy('voucherDate')->values();

    return response()->json([
        'data' => [
            // ✅ dealer থেকে dueLimit
            'dealer' => [
                'id'       => $dealer?->id,
                'name'     => $dealer?->tradeName,
                'dueLimit' => (float) ($dealer?->dueLimit ?? 0),
            ],

            // ✅ chicks page header closing
            'closingBalance'   => $closingBalanceForType,

            'previousBalance'  => $previousBalanceForType,
            'previousBalances' => $previousBalances,
            'reportData'       => $enriched,
            'pendingReportData'=> $pendingReportData,
        ],
    ], 200);
}

 // fertilizerDealerLedgerReport
 public function fzDealerLedgerReport00Main(Request $request, $id)
 {
     $request->validate([
         'fromDate' => 'required|date',
         'toDate'   => 'required|date|after_or_equal:fromDate',
         'type'     => 'nullable|in:fertilizer,chicks,all',
     ]);

     $fromDate = $request->fromDate;
     $toDate   = $request->toDate;
     $type = strtolower($request->type ?? 'fertilizer');

     $FEED_COMPANY_ID   = 8;
     $CHICKS_COMPANY_ID = 3;

     $openingBalance = (float) (AccountLedgerName::where('id', $id)->value('opening_balance') ?? 0);

     $applyTypeFilter = function ($q) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
         if ($type === 'fertilizer') {
             $q->where(function ($w) use ($FEED_COMPANY_ID) {
                 $w->where('companyId', $FEED_COMPANY_ID)
                 ->orWhere(function ($w2) { $w2->whereNull('companyId')->where('voucherType', 'not ilike', 'Chicks%'); });
             });
         } elseif ($type === 'chicks') {
             $q->where(function ($w) use ($CHICKS_COMPANY_ID) {
                 $w->where('companyId', $CHICKS_COMPANY_ID)
                 ->orWhere(function ($w2) { $w2->whereNull('companyId')->where('voucherType', 'ilike', 'Chicks%'); });
             });
         } else {
             $q->where(function ($w) use ($FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
                 $w->whereIn('companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID])->orWhereNull('companyId');
             });
         }
     };

     $prevQ = CompanyAndDealerBasedTransactionView::query()
         ->where('chartOfHeadId', $id)
         ->where('voucherDate', '<', $fromDate);
     $applyTypeFilter($prevQ);

     $previousBalance = (float) ($prevQ
         ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
         ->value('balance') ?? 0);
     $previousBalance += $openingBalance;

     $listQ = CompanyAndDealerBasedTransactionView::query()
         ->where('chartOfHeadId', $id)
         ->whereBetween('voucherDate', [$fromDate, $toDate])
         ->orderBy('voucherDate', 'asc');
     $applyTypeFilter($listQ);

     $reportData = $listQ->get();

     $enriched = $reportData->map(function ($t) {
         $details = $this->resolveSalesOrderDetails($t->voucherNo, $t->voucherType);
         $t->salesOrderDetails = $this->normalizeDetailsForUI($details);
         return $t;
     });

     return response()->json([
         'data' => [
             'previousBalance' => $previousBalance,
             'reportData'      => $enriched,
         ]
     ], 200);
 }


 public function fzDealerLedgerReport(Request $request, $id)
 {
     $request->validate([
         'fromDate' => 'required|date',
         'toDate'   => 'required|date|after_or_equal:fromDate',
         'type'     => 'nullable|in:fertilizer,chicks,all',
     ]);

     $fromDate = $request->fromDate;
     $toDate   = $request->toDate;
     $type = strtolower($request->type ?? 'fertilizer');

     $FEED_COMPANY_ID   = 8;
     $CHICKS_COMPANY_ID = 3;

     $openingBalance = (float) (AccountLedgerName::where('id', $id)->value('opening_balance') ?? 0);

 /*
    |--------------------------------------------------------------------------
    | Ledger Info
    |--------------------------------------------------------------------------
    */
    $ledger = AccountLedgerName::select(
        'partyId',
        'name',
        'code'
    )
        ->where('id', $id)
        ->first();


    /*
    |--------------------------------------------------------------------------
    | Existing Type Filter
    |--------------------------------------------------------------------------
    */
     $applyTypeFilter = function ($q) use ($type, $FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
         if ($type === 'fertilizer') {
             $q->where(function ($w) use ($FEED_COMPANY_ID) {
                 $w->where('companyId', $FEED_COMPANY_ID)
                 ->orWhere(function ($w2) { $w2->whereNull('companyId')->where('voucherType', 'not ilike', 'Chicks%'); });
             });
         } elseif ($type === 'chicks') {
             $q->where(function ($w) use ($CHICKS_COMPANY_ID) {
                 $w->where('companyId', $CHICKS_COMPANY_ID)
                 ->orWhere(function ($w2) { $w2->whereNull('companyId')->where('voucherType', 'ilike', 'Chicks%'); });
             });
         } else {
             $q->where(function ($w) use ($FEED_COMPANY_ID, $CHICKS_COMPANY_ID) {
                 $w->whereIn('companyId', [$FEED_COMPANY_ID, $CHICKS_COMPANY_ID])->orWhereNull('companyId');
             });
         }
     };

     /*
    |--------------------------------------------------------------------------
    | Previous Balance
    |--------------------------------------------------------------------------
    */
     $prevQ = CompanyAndDealerBasedTransactionView::query()
         ->where('chartOfHeadId', $id)
         ->where('voucherDate', '<', $fromDate);
     $applyTypeFilter($prevQ);

     $previousBalance = (float) ($prevQ
         ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) AS balance')
         ->value('balance') ?? 0);
     $previousBalance += $openingBalance;

    /*
    |--------------------------------------------------------------------------
    | Report Data
    |--------------------------------------------------------------------------
    */

     $listQ = CompanyAndDealerBasedTransactionView::query()
         ->where('chartOfHeadId', $id)
         ->whereBetween('voucherDate', [$fromDate, $toDate])
         ->orderBy('voucherDate', 'asc');
     $applyTypeFilter($listQ);

     $reportData = $listQ->get();

     /*
    |--------------------------------------------------------------------------
    | Enriched Approved Data
    |--------------------------------------------------------------------------
    */

     $enriched = $reportData->map(function ($t) {
         $details = $this->resolveSalesOrderDetails($t->voucherNo, $t->voucherType);
         $t->salesOrderDetails = $this->normalizeDetailsForUI($details);
         return $t;
     });

    /*
    |--------------------------------------------------------------------------
    |--------------------------------------------------------------------------
    | Pending Report Data
    |--------------------------------------------------------------------------
    */

    $dealerId = (int) (
        $ledger?->partyId ?? 0
    );


    $pendingRows = collect();

     /*
    |--------------------------------------------------------------------------
    | Ledger / Dealer Name
    |--------------------------------------------------------------------------
    */
    $dbName = trim(

        ($ledger?->name ?? '')

        .

        (
            !empty($ledger?->code)
                ? ' (' . $ledger->code . ')'
                : ''
        )
    );

 /*
    |--------------------------------------------------------------------------
    | fertilizer => Fertilizer pending
    |--------------------------------------------------------------------------
    */
    if (
        $dealerId > 0
        && $type !== 'chicks'
    ) {


        /*
        |--------------------------------------------------------------------------
        | 1) Pending Fertilizer Payment Receive
        |--------------------------------------------------------------------------
        */
        $prRows = DB::table(
            'view_payment_receive_infos as pri'
        )
            ->select([

                'pri.id',

                'pri.companyId',


                DB::raw(
                    'pri."voucherNo" AS "voucherNo"'
                ),


                DB::raw(
                    'COALESCE(pri."recDate", pri.created_at::date) AS "voucherDate"'
                ),


                DB::raw(
                    'pri.amount AS amount'
                ),


                DB::raw(
                    'COALESCE(pri."shortname", pri."bankname") AS "bankLabel"'
                ),


                'pri.status',

            ])


            /*
            |--------------------------------------------------------------------------
            | Dealer
            |--------------------------------------------------------------------------
            */
            ->whereRaw(
                'pri."chartOfHeadId" = ?',
                [
                    $dealerId
                ]
            )


            /*
            |--------------------------------------------------------------------------
            | ONLY Fertilizer Company
            |--------------------------------------------------------------------------
            */
            ->whereRaw(
                'pri."companyId" = ?',
                [
                    $FEED_COMPANY_ID
                ]
            )


            /*
            |--------------------------------------------------------------------------
            | Date Range
            |--------------------------------------------------------------------------
            */
            ->whereBetween(

                DB::raw(
                    'COALESCE(pri."recDate", pri.created_at::date)'
                ),

                [
                    $fromDate,
                    $toDate
                ]
            )


            /*
            |--------------------------------------------------------------------------
            | Pending Status
            |--------------------------------------------------------------------------
            */
            ->where(
                'pri.status',
                0
            )


            ->orderByRaw(
                'COALESCE(pri."recDate", pri.created_at::date) ASC, pri."id" ASC'
            )


            ->get();

        /*
        |--------------------------------------------------------------------------
        | Payment Rows
        |--------------------------------------------------------------------------
        */
        foreach ($prRows as $r) {

            $pendingRows->push(
                (object) [

                    'id' =>
                        (int) $r->id,


                    'chartOfHeadId' =>
                        (int) $id,


                    'companyId' =>
                        (int) $FEED_COMPANY_ID,


                    'nameEn' =>
                        'Demo Fertilizer',


                    'name' =>
                        $dbName,


                    'voucherNo' =>
                        $r->voucherNo,


                    'voucherType' =>
                        'PaymentReceive',


                    'voucherDate' =>
                        $r->voucherDate,


                    'debit' =>
                        0,


                    'credit' =>
                        (float) (
                            $r->amount ?? 0
                        ),


                    'note' =>
                        'Payment Receive pending credit entry',


                    /*
                    |--------------------------------------------------------------------------
                    | Payment Details
                    |--------------------------------------------------------------------------
                    */
                    'paymentLines' => [

                        [

                            'shortName' =>
                                $r->bankLabel
                                ?? '—',


                            'bankName' =>
                                $r->bankLabel
                                ?? '—',


                            'amount' =>
                                (float) (
                                    $r->amount ?? 0
                                ),
                        ]

                    ],


                    'salesOrderDetails' =>
                        [],


                    'returnDetails' =>
                        [],

                ]
            );
        }

       /*
        |--------------------------------------------------------------------------
        | 2) Pending Fertilizer Sale
        |--------------------------------------------------------------------------
        |
        | Fertilizer orders = feed_orders
        | Fertilizer Company ID = 8
        |--------------------------------------------------------------------------
        */

        $soRows = DB::table(
            'feed_orders as so'
        )

            ->select([

                'so.id',

                'so.companyId',

                'so.dealerId',


                DB::raw(
                    'so."feedId" AS "feedId"'
                ),


                DB::raw(
                    'so."invoiceDate" AS "invoiceDate"'
                ),


                DB::raw(
                    'COALESCE(so."totalAmount",0) AS "totalAmount"'
                ),


                'so.status',

            ])


            /*
            |--------------------------------------------------------------------------
            | Dealer
            |--------------------------------------------------------------------------
            */
            ->where(
                'so.dealerId',
                $dealerId
            )


            /*
            |--------------------------------------------------------------------------
            | ONLY Fertilizer Company
            |--------------------------------------------------------------------------
            */
            ->where(
                'so.companyId',
                $FEED_COMPANY_ID
            )


            /*
            |--------------------------------------------------------------------------
            | Date
            |--------------------------------------------------------------------------
            */
            ->whereBetween(
                'so.invoiceDate',
                [
                    $fromDate,
                    $toDate
                ]
            )


            /*
            |--------------------------------------------------------------------------
            | Not Deleted
            |--------------------------------------------------------------------------
            */
            ->whereNull(
                'so.deleted_at'
            )


            /*
            |--------------------------------------------------------------------------
            | Pending / Draft only
            |--------------------------------------------------------------------------
            */
            ->whereRaw(
                "LOWER(TRIM(COALESCE(so.status::text,'')))
                 IN ('pending','draft','0')"
            )


            /*
            |--------------------------------------------------------------------------
            | Stable Order
            |--------------------------------------------------------------------------
            */
            ->orderBy(
                'so.invoiceDate',
                'asc'
            )


            ->orderBy(
                'so.id',
                'asc'
            )


            ->get();



        /*
        |--------------------------------------------------------------------------
        | Fertilizer Pending Sale Rows
        |--------------------------------------------------------------------------
        */
        foreach ($soRows as $r) {


            /*
            |--------------------------------------------------------------------------
            | Fertilizer uses same Feed-like Sales Order structure
            |--------------------------------------------------------------------------
            */
            $details =
                $this->resolveSalesOrderDetails(

                    (string) $r->feedId,

                    'SalesOrder'

                );


            $pendingRows->push(
                (object) [

                    /*
                    |--------------------------------------------------------------------------
                    | Actual Order ID
                    |--------------------------------------------------------------------------
                    */
                    'id' =>
                        (int) $r->id,


                    'chartOfHeadId' =>
                        (int) $id,


                    'companyId' =>
                        (int) $FEED_COMPANY_ID,


                    'nameEn' =>
                        'Demo Fertilizer',


                    'name' =>
                        $dbName,


                    /*
                    |--------------------------------------------------------------------------
                    | Voucher
                    |--------------------------------------------------------------------------
                    */
                    'voucherNo' =>
                        $r->feedId,


                    'voucherType' =>
                        'SalesOrder',


                    'voucherDate' =>
                        $r->invoiceDate,


                    /*
                    |--------------------------------------------------------------------------
                    | Amount
                    |--------------------------------------------------------------------------
                    */
                    'debit' =>
                        (float) (
                            $r->totalAmount ?? 0
                        ),


                    'credit' =>
                        0,


                    'note' =>
                        'Fertilizer sale pending debit entry',


                    /*
                    |--------------------------------------------------------------------------
                    | Product Details
                    |--------------------------------------------------------------------------
                    */
                    'salesOrderDetails' =>
                        $this->normalizeDetailsForUI(
                            $details
                        ),


                    'paymentLines' =>
                        [],


                    'returnDetails' =>
                        [],

                ]
            );
        }
    }


    /*
    |--------------------------------------------------------------------------
    | Final Pending Report
    |--------------------------------------------------------------------------
    */
    $pendingReportData =
        $pendingRows

            ->sortBy(function ($row) {

                return

                    ($row->voucherDate ?? '')

                    . '-'

                    . str_pad(

                        (string) (
                            $row->id ?? 0
                        ),

                        12,

                        '0',

                        STR_PAD_LEFT
                    );
            })

            ->values();

    /*
    |--------------------------------------------------------------------------
    | Final Response
    |--------------------------------------------------------------------------
    */

     return response()->json([
         'data' => [
             'previousBalance' => $previousBalance,
             'reportData'      => $enriched,
             'pendingReportData' => $pendingReportData,
         ]
     ], 200);
 }


 //

 public function liveBirdDealerLedgerReport000(Request $request, $id)
{
    $request->validate([
        'fromDate'  => 'required|date',
        'toDate'    => 'required|date|after_or_equal:fromDate',
        'companyId' => 'nullable|integer|in:3,7',
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;

    $companyIds = $request->filled('companyId')
        ? [(int) $request->companyId]
        : [3, 7];

    $acc = AccountLedgerName::select(
            'id',
            'name',
            'code',
            'partyId',
            'opening_balance'
        )
        ->find($id);

    if (!$acc) {
        return response()->json(['message' => 'Account ledger not found'], 404);
    }

    // account_ledger_names.partyId = dealers.id
    $dealerId = (int) ($acc->partyId ?? 0);

    $dealer = $dealerId
        ? Dealer::select('id', 'dealerCode', 'tradeName', 'dueLimit')->find($dealerId)
        : null;

    $ledgerName     = trim(($acc->name ?? '') . ' (' . ($acc->code ?? '') . ')');
    $openingBalance = (float) ($acc->opening_balance ?? 0);

    /*
    |--------------------------------------------------------------------------
    | Previous Balance
    |--------------------------------------------------------------------------
    */

    $previousViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)
            ->whereIn('companyId', $companyIds)
            ->where('voucherDate', '<', $fromDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $previousViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereIn('companyId', $companyIds)
        ->where('voucherDate', '<', $fromDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $previousDirectSale = 0;

    if ($dealerId > 0) {
        $previousSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereRaw('o."invoiceDate" < ?', [$fromDate])
            // ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('approved', 'delivered')");
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        if (!empty($previousViewVoucherNos)) {
            $previousSaleQ->whereNotIn(DB::raw('o."feedId"'), $previousViewVoucherNos);
        }

        $previousDirectSale = (float) ($previousSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0);
    }

    $previousBalance = $openingBalance + $previousViewTxn + $previousDirectSale;

    /*
    |--------------------------------------------------------------------------
    | Closing Balance
    |--------------------------------------------------------------------------
    */

    $closingViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)
            ->whereIn('companyId', $companyIds)
            ->where('voucherDate', '<=', $toDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $closingViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereIn('companyId', $companyIds)
        ->where('voucherDate', '<=', $toDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $closingDirectSale = 0;

    if ($dealerId > 0) {
        $closingSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereRaw('o."invoiceDate" <= ?', [$toDate])
            // ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('approved', 'delivered')");
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        if (!empty($closingViewVoucherNos)) {
            $closingSaleQ->whereNotIn(DB::raw('o."feedId"'), $closingViewVoucherNos);
        }

        $closingDirectSale = (float) ($closingSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0);
    }

    $closingBalance = $openingBalance + $closingViewTxn + $closingDirectSale;

    /*
    |--------------------------------------------------------------------------
    | 1) View Ledger Rows
    |--------------------------------------------------------------------------
    */

    $viewRows = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereIn('companyId', $companyIds)
        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate', 'asc')
        ->orderBy('id', 'asc')
        ->get()
        ->map(function ($row) {
            $details = $this->resolveSalesOrderDetails(
                (string) $row->voucherNo,
                (string) $row->voucherType
            );

            $row->salesOrderDetails = $this->normalizeDetailsForUI($details);
            $row->paymentLines      = $this->resolvePaymentReceiveLines($row->voucherNo, $row->voucherType);
            $row->returnDetails     = $this->resolveReturnDetails($row->voucherNo, $row->voucherType);

            return $row;
        });

    $viewVoucherNos = $viewRows
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    /*
    |--------------------------------------------------------------------------
    | 2) Direct Live Bird Sales Rows
    |--------------------------------------------------------------------------
    */

    $directSaleRows = collect();

    if ($dealerId > 0) {
        $directSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            // ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('approved', 'delivered')");
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // duplicate avoid
        if (!empty($viewVoucherNos)) {
            $directSaleQ->whereNotIn(DB::raw('o."feedId"'), $viewVoucherNos);
        }

        $directSaleRows = $directSaleQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    'LbSalesOrder'
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => 'Live Bird',
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => 'LbSalesOrder',
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => 'Live Bird sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });
    }

    $reportData = $viewRows
        ->merge($directSaleRows)
        ->sortBy('voucherDate')
        ->values();

    /*
    |--------------------------------------------------------------------------
    | Pending Report Data
    |--------------------------------------------------------------------------
    */

    $pendingReportData = collect();

    if ($dealerId > 0) {

        $pendingPaymentRows = DB::table('view_payment_receive_infos as pri')
            ->whereRaw('pri."chartOfHeadId" = ?', [$dealerId])
            ->whereIn(DB::raw('pri."companyId"'), $companyIds)
            ->whereBetween(DB::raw('COALESCE(pri."recDate", pri.created_at::date)'), [$fromDate, $toDate])
            ->where('pri.status', 0)
            ->select([
                'pri.id',
                'pri.companyId',
                DB::raw('pri."voucherNo" as "voucherNo"'),
                DB::raw('COALESCE(pri."recDate", pri.created_at::date) as "voucherDate"'),
                DB::raw('COALESCE(pri.amount, 0) as credit'),
                DB::raw('COALESCE(pri."shortname", pri."bankname") as "bankLabel"'),
            ])
            ->orderByRaw('COALESCE(pri."recDate", pri.created_at::date) ASC')
            ->orderBy('pri.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => 'Live Bird',
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => 'PaymentReceive',
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => 0,
                    'credit'        => (float) ($row->credit ?? 0),
                    'note'          => 'Live Bird pending payment receive',

                    'salesOrderDetails' => [],
                    'paymentLines' => [[
                        'shortName' => $row->bankLabel ?? '—',
                        'bankName'  => $row->bankLabel ?? '—',
                        'amount'    => (float) ($row->credit ?? 0),
                    ]],
                    'returnDetails' => [],
                ];
            });

        $pendingSaleRows = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('pending', 'draft', '0')")
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    'LbSalesOrder'
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => 'Live Bird',
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => 'LbSalesOrder',
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => 'Live Bird pending sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });

        $pendingReportData = $pendingPaymentRows
            ->merge($pendingSaleRows)
            ->sortBy('voucherDate')
            ->values();
    }

    return response()->json([
        'data' => [
            'dealer' => [
                'id'         => $dealer?->id,
                'dealerCode' => $dealer?->dealerCode,
                'name'       => $dealer?->tradeName,
                'dueLimit'   => (float) ($dealer?->dueLimit ?? 0),
            ],

            'companyIds'        => $companyIds,
            'previousBalance'   => $previousBalance,
            'closingBalance'    => $closingBalance,
            'reportData'        => $reportData,
            'pendingReportData' => $pendingReportData,
        ],
    ], 200);
}

//
public function liveBirdDealerLedgerReport(Request $request, $id)
{
    $request->validate([
        'fromDate'   => 'required|date',
        'toDate'     => 'required|date|after_or_equal:fromDate',
        'companyId'  => 'nullable|integer|in:3,7',
        'categoryId' => 'nullable|integer|in:2,3',
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;

    $companyIds = $request->filled('companyId')
        ? [(int) $request->companyId]
        : [3, 7];

    $categoryId = $request->filled('categoryId')
        ? (int) $request->categoryId
        : null;

    /*
    |--------------------------------------------------------------------------
    | Category Filter Helper
    |--------------------------------------------------------------------------
    | categoryId 2 = Live Bird
    | categoryId 3 = Cull Bird
    | Old data te saleCategoryId null thakle Live Bird dhora hocche.
    |--------------------------------------------------------------------------
    */
    $applyLbOrderCategoryFilter = function ($query) use ($categoryId) {
        if ($categoryId) {
            $query->whereRaw('COALESCE(o."saleCategoryId", 2) = ?', [$categoryId]);
        }

        return $query;
    };

    $acc = AccountLedgerName::select(
            'id',
            'name',
            'code',
            'partyId',
            'opening_balance'
        )
        ->find($id);

    if (!$acc) {
        return response()->json(['message' => 'Account ledger not found'], 404);
    }

    // account_ledger_names.partyId = dealers.id
    $dealerId = (int) ($acc->partyId ?? 0);

    $dealer = $dealerId
        ? Dealer::select('id', 'dealerCode', 'tradeName', 'dueLimit')->find($dealerId)
        : null;

    $ledgerName     = trim(($acc->name ?? '') . ' (' . ($acc->code ?? '') . ')');
    $openingBalance = (float) ($acc->opening_balance ?? 0);

    /*
    |--------------------------------------------------------------------------
    | Previous Balance
    |--------------------------------------------------------------------------
    */

    $previousViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)
            ->whereIn('companyId', $companyIds)
            ->where('voucherDate', '<', $fromDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $previousViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereIn('companyId', $companyIds)
        ->where('voucherDate', '<', $fromDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $previousDirectSale = 0;

    if ($dealerId > 0) {
        $previousSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereRaw('o."invoiceDate" < ?', [$fromDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // category wise filter
        $applyLbOrderCategoryFilter($previousSaleQ);

        if (!empty($previousViewVoucherNos)) {
            $previousSaleQ->whereNotIn(DB::raw('o."feedId"'), $previousViewVoucherNos);
        }

        $previousDirectSale = (float) (
            $previousSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0
        );
    }

    $previousBalance = $openingBalance + $previousViewTxn + $previousDirectSale;

    /*
    |--------------------------------------------------------------------------
    | Closing Balance
    |--------------------------------------------------------------------------
    */

    $closingViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)
            ->whereIn('companyId', $companyIds)
            ->where('voucherDate', '<=', $toDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $closingViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereIn('companyId', $companyIds)
        ->where('voucherDate', '<=', $toDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $closingDirectSale = 0;

    if ($dealerId > 0) {
        $closingSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereRaw('o."invoiceDate" <= ?', [$toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // category wise filter
        $applyLbOrderCategoryFilter($closingSaleQ);

        if (!empty($closingViewVoucherNos)) {
            $closingSaleQ->whereNotIn(DB::raw('o."feedId"'), $closingViewVoucherNos);
        }

        $closingDirectSale = (float) (
            $closingSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0
        );
    }

    $closingBalance = $openingBalance + $closingViewTxn + $closingDirectSale;

    /*
    |--------------------------------------------------------------------------
    | 1) View Ledger Rows
    |--------------------------------------------------------------------------
    */

    $viewRows = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
        ->whereIn('companyId', $companyIds)
        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate', 'asc')
        ->orderBy('id', 'asc')
        ->get()
        ->map(function ($row) {
            $details = $this->resolveSalesOrderDetails(
                (string) $row->voucherNo,
                (string) $row->voucherType
            );

            $row->salesOrderDetails = $this->normalizeDetailsForUI($details);
            $row->paymentLines      = $this->resolvePaymentReceiveLines($row->voucherNo, $row->voucherType);
            $row->returnDetails     = $this->resolveReturnDetails($row->voucherNo, $row->voucherType);

            return $row;
        });

    $viewVoucherNos = $viewRows
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    /*
    |--------------------------------------------------------------------------
    | 2) Direct Live/Cull Bird Sales Rows
    |--------------------------------------------------------------------------
    */

    $directSaleRows = collect();

    if ($dealerId > 0) {
        $directSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // category wise filter
        $applyLbOrderCategoryFilter($directSaleQ);

        // duplicate avoid
        if (!empty($viewVoucherNos)) {
            $directSaleQ->whereNotIn(DB::raw('o."feedId"'), $viewVoucherNos);
        }

        $directSaleRows = $directSaleQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('COALESCE(o."saleCategoryId", 2) as "saleCategoryId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                $rowCategoryId = (int) ($row->saleCategoryId ?? 2);

                $rowCategoryName = $rowCategoryId === 3
                    ? 'Cull Bird'
                    : 'Live Bird';

                $rowVoucherType = $rowCategoryId === 3
                    ? 'CullBirdSalesOrder'
                    : 'LbSalesOrder';

                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    $rowVoucherType
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $rowCategoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => $rowVoucherType,
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => $rowCategoryName . ' sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });
    }

    $reportData = $viewRows
        ->merge($directSaleRows)
        ->sortBy('voucherDate')
        ->values();

    /*
    |--------------------------------------------------------------------------
    | Pending Report Data
    |--------------------------------------------------------------------------
    */

    $pendingReportData = collect();

    if ($dealerId > 0) {
        $pendingPaymentRows = DB::table('view_payment_receive_infos as pri')
            ->whereRaw('pri."chartOfHeadId" = ?', [$dealerId])
            ->whereIn(DB::raw('pri."companyId"'), $companyIds)
            ->whereBetween(DB::raw('COALESCE(pri."recDate", pri.created_at::date)'), [$fromDate, $toDate])
            ->where('pri.status', 0)
            ->select([
                'pri.id',
                'pri.companyId',
                DB::raw('pri."voucherNo" as "voucherNo"'),
                DB::raw('COALESCE(pri."recDate", pri.created_at::date) as "voucherDate"'),
                DB::raw('COALESCE(pri.amount, 0) as credit'),
                DB::raw('COALESCE(pri."shortname", pri."bankname") as "bankLabel"'),
            ])
            ->orderByRaw('COALESCE(pri."recDate", pri.created_at::date) ASC')
            ->orderBy('pri.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName, $categoryId) {
                $categoryName = $categoryId === 3
                    ? 'Cull Bird'
                    : ($categoryId === 2 ? 'Live Bird' : 'Live & Cull Bird');

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $categoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => 'PaymentReceive',
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => 0,
                    'credit'        => (float) ($row->credit ?? 0),
                    'note'          => $categoryName . ' pending payment receive',

                    'salesOrderDetails' => [],
                    'paymentLines' => [[
                        'shortName' => $row->bankLabel ?? '—',
                        'bankName'  => $row->bankLabel ?? '—',
                        'amount'    => (float) ($row->credit ?? 0),
                    ]],
                    'returnDetails' => [],
                ];
            });

        $pendingSaleRowsQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])
            ->whereIn(DB::raw('o."companyId"'), $companyIds)
            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('pending', 'draft', '0')");

        // category wise filter
        $applyLbOrderCategoryFilter($pendingSaleRowsQ);

        $pendingSaleRows = $pendingSaleRowsQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('COALESCE(o."saleCategoryId", 2) as "saleCategoryId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                $rowCategoryId = (int) ($row->saleCategoryId ?? 2);

                $rowCategoryName = $rowCategoryId === 3
                    ? 'Cull Bird'
                    : 'Live Bird';

                $rowVoucherType = $rowCategoryId === 3
                    ? 'CullBirdSalesOrder'
                    : 'LbSalesOrder';

                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    $rowVoucherType
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $rowCategoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => $rowVoucherType,
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => $rowCategoryName . ' pending sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });

        $pendingReportData = $pendingPaymentRows
            ->merge($pendingSaleRows)
            ->sortBy('voucherDate')
            ->values();
    }

    return response()->json([
        'data' => [
            'dealer' => [
                'id'         => $dealer?->id,
                'dealerCode' => $dealer?->dealerCode,
                'name'       => $dealer?->tradeName,
                'dueLimit'   => (float) ($dealer?->dueLimit ?? 0),
            ],

            'companyIds'        => $companyIds,
            'categoryId'        => $categoryId,
            'previousBalance'   => $previousBalance,
            'closingBalance'    => $closingBalance,
            'reportData'        => $reportData,
            'pendingReportData' => $pendingReportData,
        ],
    ], 200);
}
//

//wastage
public function wsDealerLedgerReport000(Request $request, $id)
{
    $request->validate([
        'fromDate'   => 'required|date',
        'toDate'     => 'required|date|after_or_equal:fromDate',
        'companyId'  => 'nullable|integer|min:1',
        'categoryId' => 'nullable|integer|in:7', // Optional, but only 7 is accepted
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;

    // Wastage only, even when categoryId is omitted.
    $categoryId = 7;

    // Filter all direct order queries to Wastage only.
    $applyLbOrderCategoryFilter = function ($query) {
        return $query->whereRaw('o."saleCategoryId" = ?', [7]);
    };

    $acc = AccountLedgerName::select(
            'id',
            'name',
            'code',
            'partyId',
            'opening_balance',
            'company_id'
        )
        ->find($id);

    if (!$acc) {
        return response()->json(['message' => 'Account ledger not found'], 404);
    }

    // A selected chart-of-head can contain transactions from multiple companies.
    // Filter by ledger ID, not account_ledger_names.company_id.

    // account_ledger_names.partyId = dealers.id
    $dealerId = (int) ($acc->partyId ?? 0);

    $dealer = $dealerId
        ? Dealer::select('id', 'dealerCode', 'tradeName', 'dueLimit')->find($dealerId)
        : null;

    $ledgerName     = trim(($acc->name ?? '') . ' (' . ($acc->code ?? '') . ')');
    $openingBalance = (float) ($acc->opening_balance ?? 0);

    /*
    |--------------------------------------------------------------------------
    | Previous Balance
    |--------------------------------------------------------------------------
    */

    $previousViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)

            ->where('voucherDate', '<', $fromDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $previousViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)

        ->where('voucherDate', '<', $fromDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $previousDirectSale = 0;

    if ($dealerId > 0) {
        $previousSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereRaw('o."invoiceDate" < ?', [$fromDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // category wise filter
        $applyLbOrderCategoryFilter($previousSaleQ);

        if (!empty($previousViewVoucherNos)) {
            $previousSaleQ->whereNotIn(DB::raw('o."feedId"'), $previousViewVoucherNos);
        }

        $previousDirectSale = (float) (
            $previousSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0
        );
    }

    $previousBalance = $openingBalance + $previousViewTxn + $previousDirectSale;

    /*
    |--------------------------------------------------------------------------
    | Closing Balance
    |--------------------------------------------------------------------------
    */

    $closingViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)

            ->where('voucherDate', '<=', $toDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $closingViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)

        ->where('voucherDate', '<=', $toDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $closingDirectSale = 0;

    if ($dealerId > 0) {
        $closingSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereRaw('o."invoiceDate" <= ?', [$toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // category wise filter
        $applyLbOrderCategoryFilter($closingSaleQ);

        if (!empty($closingViewVoucherNos)) {
            $closingSaleQ->whereNotIn(DB::raw('o."feedId"'), $closingViewVoucherNos);
        }

        $closingDirectSale = (float) (
            $closingSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0
        );
    }

    $closingBalance = $openingBalance + $closingViewTxn + $closingDirectSale;

    /*
    |--------------------------------------------------------------------------
    | 1) View Ledger Rows
    |--------------------------------------------------------------------------
    */

    $viewRows = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)

        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate', 'asc')
        ->orderBy('id', 'asc')
        ->get()
        ->map(function ($row) {
            $details = $this->resolveSalesOrderDetails(
                (string) $row->voucherNo,
                (string) $row->voucherType
            );

            $row->salesOrderDetails = $this->normalizeDetailsForUI($details);
            $row->paymentLines      = $this->resolvePaymentReceiveLines($row->voucherNo, $row->voucherType);
            $row->returnDetails     = $this->resolveReturnDetails($row->voucherNo, $row->voucherType);

            return $row;
        });

    $viewVoucherNos = $viewRows
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    /*
    |--------------------------------------------------------------------------
    | 2) Direct Wastage Sales Rows
    |--------------------------------------------------------------------------
    */

    $directSaleRows = collect();

    if ($dealerId > 0) {
        $directSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'delivered'");

        // category wise filter
        $applyLbOrderCategoryFilter($directSaleQ);

        // duplicate avoid
        if (!empty($viewVoucherNos)) {
            $directSaleQ->whereNotIn(DB::raw('o."feedId"'), $viewVoucherNos);
        }

        $directSaleRows = $directSaleQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('o."saleCategoryId" as "saleCategoryId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                $rowCategoryName = 'Wastage';
                // Keep the existing sales-order detail resolver voucher type.
                $rowVoucherType = 'LbSalesOrder';

                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    $rowVoucherType
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $rowCategoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => $rowVoucherType,
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => $rowCategoryName . ' sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });
    }

    $reportData = $viewRows
        ->merge($directSaleRows)
        ->sortBy('voucherDate')
        ->values();

    /*
    |--------------------------------------------------------------------------
    | Pending Report Data
    |--------------------------------------------------------------------------
    */

    $pendingReportData = collect();

    if ($dealerId > 0) {
        $pendingPaymentRows = DB::table('view_payment_receive_infos as pri')
            ->whereRaw('pri."chartOfHeadId" = ?', [$dealerId])

            ->whereBetween(DB::raw('COALESCE(pri."recDate", pri.created_at::date)'), [$fromDate, $toDate])
            ->where('pri.status', 0)
            ->select([
                'pri.id',
                'pri.companyId',
                DB::raw('pri."voucherNo" as "voucherNo"'),
                DB::raw('COALESCE(pri."recDate", pri.created_at::date) as "voucherDate"'),
                DB::raw('COALESCE(pri.amount, 0) as credit'),
                DB::raw('COALESCE(pri."shortname", pri."bankname") as "bankLabel"'),
            ])
            ->orderByRaw('COALESCE(pri."recDate", pri.created_at::date) ASC')
            ->orderBy('pri.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName, $categoryId) {
                $categoryName = 'Wastage';

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $categoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => 'PaymentReceive',
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => 0,
                    'credit'        => (float) ($row->credit ?? 0),
                    'note'          => $categoryName . ' pending payment receive',

                    'salesOrderDetails' => [],
                    'paymentLines' => [[
                        'shortName' => $row->bankLabel ?? '—',
                        'bankName'  => $row->bankLabel ?? '—',
                        'amount'    => (float) ($row->credit ?? 0),
                    ]],
                    'returnDetails' => [],
                ];
            });

        $pendingSaleRowsQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('pending', 'draft', '0')");

        // category wise filter
        $applyLbOrderCategoryFilter($pendingSaleRowsQ);

        $pendingSaleRows = $pendingSaleRowsQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('o."saleCategoryId" as "saleCategoryId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName) {
                $rowCategoryName = 'Wastage';
                // Keep the existing sales-order detail resolver voucher type.
                $rowVoucherType = 'LbSalesOrder';

                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    $rowVoucherType
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $rowCategoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => $rowVoucherType,
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => $rowCategoryName . ' pending sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });

        $pendingReportData = $pendingPaymentRows
            ->merge($pendingSaleRows)
            ->sortBy('voucherDate')
            ->values();
    }

    return response()->json([
        'data' => [
            'dealer' => [
                'id'         => $dealer?->id,
                'dealerCode' => $dealer?->dealerCode,
                'name'       => $dealer?->tradeName,
                'dueLimit'   => (float) ($dealer?->dueLimit ?? 0),
            ],

            'companyIds'        => $reportData->concat($pendingReportData)
                ->pluck('companyId')->filter(fn ($v) => $v !== null)
                ->map(fn ($v) => (int) $v)->unique()->values()->all(),
            'categoryId'        => $categoryId,
            'previousBalance'   => $previousBalance,
            'closingBalance'    => $closingBalance,
            'reportData'        => $reportData,
            'pendingReportData' => $pendingReportData,
        ],
    ], 200);
}

public function wsDealerLedgerReport(Request $request, $id)
{
    $request->validate([
        'fromDate'   => 'required|date',
        'toDate'     => 'required|date|after_or_equal:fromDate',
        'companyId'  => 'nullable|integer|min:1',
        'categoryId' => 'nullable|integer|in:7,8', // Wastage or Others
    ]);

    $fromDate = $request->fromDate;
    $toDate   = $request->toDate;

    // Default remains Wastage for backward compatibility.
    $categoryId = (int) $request->input('categoryId', 7);
    $categoryName = $categoryId === 8 ? 'Others' : 'Wastage';
    $finalOrderStatus = $categoryId === 8 ? 'approved' : 'delivered';

    // Filter all direct order queries by the selected Type.
    $applyLbOrderCategoryFilter = function ($query) use ($categoryId) {
        return $query->whereRaw('o."saleCategoryId" = ?', [$categoryId]);
    };

    $acc = AccountLedgerName::select(
            'id',
            'name',
            'code',
            'partyId',
            'opening_balance',
            'company_id'
        )
        ->find($id);

    if (!$acc) {
        return response()->json(['message' => 'Account ledger not found'], 404);
    }

    // A selected chart-of-head can contain transactions from multiple companies.
    // Filter by ledger ID, not account_ledger_names.company_id.

    // account_ledger_names.partyId = dealers.id
    $dealerId = (int) ($acc->partyId ?? 0);

    // For Others, include only matching order vouchers from the accounting view.
    // This avoids mixing Wastage or other sale types into the Others sales report.
    // $applyViewCategoryFilter = function ($query) use ($categoryId, $dealerId) {
    //     if ($categoryId !== 8) return $query; // Preserve old Wastage behavior.
    //     return $query->whereIn('voucherNo', function ($sub) use ($dealerId) {
    //         $sub->from('lb_orders as o')
    //             ->select(DB::raw('o."feedId"'))
    //             ->whereRaw('o."saleCategoryId" = ?', [8])
    //             ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = 'approved'")
    //             ->whereRaw('o."dealerId" = ?', [$dealerId]);
    //     });
    // };
    // Others Sales + Approved Others Payment Receive
$applyViewCategoryFilter = function ($query) use ($categoryId, $dealerId, $id, $request) {

    // Keep existing Wastage logic unchanged.
    if ($categoryId !== 8) {
        return $query;
    }

    return $query->where(function ($q) use ($dealerId, $id, $request) {

        // 1. Others approved sales
        $q->whereIn('voucherNo', function ($sub) use ($dealerId) {
            $sub->from('lb_orders as o')
                ->select(DB::raw('o."feedId"'))
                ->whereRaw('o."saleCategoryId" = ?', [8])
                ->whereRaw(
                    "LOWER(TRIM(COALESCE(o.status::text, ''))) = 'approved'"
                )
                ->whereRaw('o."dealerId" = ?', [$dealerId]);
        });

        // 2. Others approved Payment Receive
        $q->orWhereIn('voucherNo', function ($sub) use ($id, $request) {
            $sub->from('transactions as t')
                ->select('t.voucherNo')
                ->where('t.chartOfHeadId', $id)
                ->where('t.voucherType', 'PaymentReceive')
                ->where('t.trCategory', 9)
                ->where('t.status', 1)
                ->when(
                    $request->filled('companyId'),
                    fn ($q) => $q->where(
                        't.companyId',
                        (int) $request->companyId
                    )
                );
        });
    });
};

    $dealer = $dealerId
        ? Dealer::select('id', 'dealerCode', 'tradeName', 'dueLimit')->find($dealerId)
        : null;

    $ledgerName     = trim(($acc->name ?? '') . ' (' . ($acc->code ?? '') . ')');
    $openingBalance = (float) ($acc->opening_balance ?? 0);

    /*
    |--------------------------------------------------------------------------
    | Previous Balance
    |--------------------------------------------------------------------------
    */

    $previousViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)
            ->tap($applyViewCategoryFilter)

            ->where('voucherDate', '<', $fromDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $previousViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
            ->tap($applyViewCategoryFilter)

        ->where('voucherDate', '<', $fromDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $previousDirectSale = 0;

    if ($dealerId > 0) {
        $previousSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereRaw('o."invoiceDate" < ?', [$fromDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = ?", [$finalOrderStatus]);

        // category wise filter
        $applyLbOrderCategoryFilter($previousSaleQ);

        if (!empty($previousViewVoucherNos)) {
            $previousSaleQ->whereNotIn(DB::raw('o."feedId"'), $previousViewVoucherNos);
        }

        $previousDirectSale = (float) (
            $previousSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0
        );
    }

    $previousBalance = $openingBalance + $previousViewTxn + $previousDirectSale;

    /*
    |--------------------------------------------------------------------------
    | Closing Balance
    |--------------------------------------------------------------------------
    */

    $closingViewTxn = (float) (
        CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $id)
            ->tap($applyViewCategoryFilter)

            ->where('voucherDate', '<=', $toDate)
            ->selectRaw('COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) as balance')
            ->value('balance') ?? 0
    );

    $closingViewVoucherNos = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
            ->tap($applyViewCategoryFilter)

        ->where('voucherDate', '<=', $toDate)
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    $closingDirectSale = 0;

    if ($dealerId > 0) {
        $closingSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereRaw('o."invoiceDate" <= ?', [$toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = ?", [$finalOrderStatus]);

        // category wise filter
        $applyLbOrderCategoryFilter($closingSaleQ);

        if (!empty($closingViewVoucherNos)) {
            $closingSaleQ->whereNotIn(DB::raw('o."feedId"'), $closingViewVoucherNos);
        }

        $closingDirectSale = (float) (
            $closingSaleQ->sum(DB::raw('COALESCE(o."totalAmount", 0)')) ?? 0
        );
    }

    $closingBalance = $openingBalance + $closingViewTxn + $closingDirectSale;

    /*
    |--------------------------------------------------------------------------
    | 1) View Ledger Rows
    |--------------------------------------------------------------------------
    */

    $viewRows = CompanyAndDealerBasedTransactionView::query()
        ->where('chartOfHeadId', $id)
            ->tap($applyViewCategoryFilter)

        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate', 'asc')
        ->orderBy('id', 'asc')
        ->get()
        ->map(function ($row) {
            $details = $this->resolveSalesOrderDetails(
                (string) $row->voucherNo,
                (string) $row->voucherType
            );

            $row->salesOrderDetails = $this->normalizeDetailsForUI($details);
            $row->paymentLines      = $this->resolvePaymentReceiveLines($row->voucherNo, $row->voucherType);
            $row->returnDetails     = $this->resolveReturnDetails($row->voucherNo, $row->voucherType);

            return $row;
        });

    $viewVoucherNos = $viewRows
        ->pluck('voucherNo')
        ->filter()
        ->map(fn ($v) => (string) $v)
        ->values()
        ->all();

    /*
    |--------------------------------------------------------------------------
    | 2) Direct Wastage Sales Rows
    |--------------------------------------------------------------------------
    */

    $directSaleRows = collect();

    if ($dealerId > 0) {
        $directSaleQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) = ?", [$finalOrderStatus]);

        // category wise filter
        $applyLbOrderCategoryFilter($directSaleQ);

        // duplicate avoid
        if (!empty($viewVoucherNos)) {
            $directSaleQ->whereNotIn(DB::raw('o."feedId"'), $viewVoucherNos);
        }

        $directSaleRows = $directSaleQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('o."saleCategoryId" as "saleCategoryId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName, $categoryName) {
                $rowCategoryName = $categoryName;
                // Keep the existing sales-order detail resolver voucher type.
                $rowVoucherType = 'LbSalesOrder';

                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    $rowVoucherType
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $rowCategoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => $rowVoucherType,
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => $rowCategoryName . ' sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });
    }

    $reportData = $viewRows
        ->merge($directSaleRows)
        ->sortBy('voucherDate')
        ->values();

    /*
    |--------------------------------------------------------------------------
    | Pending Report Data
    |--------------------------------------------------------------------------
    */

    $pendingReportData = collect();

    if ($dealerId > 0) {
        $pendingPaymentRows = $categoryId === 8
            ? collect() // Payment view has no verified category link; don't mix other types.
            : DB::table('view_payment_receive_infos as pri')
            ->whereRaw('pri."chartOfHeadId" = ?', [$dealerId])

            ->whereBetween(DB::raw('COALESCE(pri."recDate", pri.created_at::date)'), [$fromDate, $toDate])
            ->where('pri.status', 0)
            ->select([
                'pri.id',
                'pri.companyId',
                DB::raw('pri."voucherNo" as "voucherNo"'),
                DB::raw('COALESCE(pri."recDate", pri.created_at::date) as "voucherDate"'),
                DB::raw('COALESCE(pri.amount, 0) as credit'),
                DB::raw('COALESCE(pri."shortname", pri."bankname") as "bankLabel"'),
            ])
            ->orderByRaw('COALESCE(pri."recDate", pri.created_at::date) ASC')
            ->orderBy('pri.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName, $categoryId, $categoryName) {

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $categoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => 'PaymentReceive',
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => 0,
                    'credit'        => (float) ($row->credit ?? 0),
                    'note'          => $categoryName . ' pending payment receive',

                    'salesOrderDetails' => [],
                    'paymentLines' => [[
                        'shortName' => $row->bankLabel ?? '—',
                        'bankName'  => $row->bankLabel ?? '—',
                        'amount'    => (float) ($row->credit ?? 0),
                    ]],
                    'returnDetails' => [],
                ];
            });

        $pendingSaleRowsQ = DB::table('lb_orders as o')
            ->whereRaw('o."dealerId" = ?', [$dealerId])

            ->whereBetween(DB::raw('o."invoiceDate"'), [$fromDate, $toDate])
            ->whereRaw("LOWER(TRIM(COALESCE(o.status::text, ''))) IN ('pending', 'draft', '0')");

        // category wise filter
        $applyLbOrderCategoryFilter($pendingSaleRowsQ);

        $pendingSaleRows = $pendingSaleRowsQ
            ->select([
                'o.id',
                DB::raw('o."companyId" as "companyId"'),
                DB::raw('o."dealerId" as "dealerId"'),
                DB::raw('o."saleCategoryId" as "saleCategoryId"'),
                DB::raw('o."feedId" as "voucherNo"'),
                DB::raw('o."invoiceDate" as "voucherDate"'),
                DB::raw('COALESCE(o."totalAmount", 0) as debit'),
                DB::raw('0 as credit'),
                'o.status',
            ])
            ->orderByRaw('o."invoiceDate" ASC')
            ->orderBy('o.id', 'asc')
            ->get()
            ->map(function ($row) use ($id, $ledgerName, $categoryName) {
                $rowCategoryName = $categoryName;
                // Keep the existing sales-order detail resolver voucher type.
                $rowVoucherType = 'LbSalesOrder';

                $details = $this->resolveSalesOrderDetails(
                    (string) $row->voucherNo,
                    $rowVoucherType
                );

                return (object) [
                    'id'            => $row->id,
                    'chartOfHeadId' => (int) $id,
                    'companyId'     => (int) $row->companyId,
                    'name'          => $ledgerName,
                    'nameEn'        => $rowCategoryName,
                    'voucherNo'     => $row->voucherNo,
                    'voucherType'   => $rowVoucherType,
                    'voucherDate'   => $row->voucherDate,
                    'debit'         => (float) ($row->debit ?? 0),
                    'credit'        => 0,
                    'status'        => $row->status,
                    'note'          => $rowCategoryName . ' pending sale',

                    'salesOrderDetails' => $this->normalizeDetailsForUI($details),
                    'paymentLines'      => [],
                    'returnDetails'     => [],
                ];
            });

        $pendingReportData = $pendingPaymentRows
            ->merge($pendingSaleRows)
            ->sortBy('voucherDate')
            ->values();
    }

    return response()->json([
        'data' => [
            'dealer' => [
                'id'         => $dealer?->id,
                'dealerCode' => $dealer?->dealerCode,
                'name'       => $dealer?->tradeName,
                'dueLimit'   => (float) ($dealer?->dueLimit ?? 0),
            ],

            'companyIds'        => $reportData->concat($pendingReportData)
                ->pluck('companyId')->filter(fn ($v) => $v !== null)
                ->map(fn ($v) => (int) $v)->unique()->values()->all(),
            'categoryId'        => $categoryId,
            'previousBalance'   => $previousBalance,
            'closingBalance'    => $closingBalance,
            'reportData'        => $reportData,
            'pendingReportData' => $pendingReportData,
        ],
    ], 200);
}


//wastage

//helper
private function getLiveBirdSalesOrderDetailsWithProducts(string $voucherNo): ?array
{
    $order = DB::table('lb_orders')
        ->select([
            'id',
            DB::raw('"feedId" as "feedId"'),
        ])
        ->where('feedId', $voucherNo)
        ->first();

    if (!$order) {
        return null;
    }

    return DB::table('lb_order_details as d')
        ->leftJoin('products as p', 'p.id', '=', 'd.productId')
        ->where('d.feedId', $order->id)
        ->selectRaw("
            COALESCE(p.\"productName\", 'Live Bird') as \"productName\",

            COALESCE(NULLIF(d.qty::text, '')::numeric, 0) as \"qty\",
            COALESCE(NULLIF(d.\"pcsQty\"::text, '')::numeric, 0) as \"pcsQty\",

            COALESCE(d.\"tradePrice\", 0) as \"tradePrice\",
            COALESCE(d.\"salePrice\", 0) as \"salePrice\",

            (
                COALESCE(NULLIF(d.qty::text, '')::numeric, 0)
                * COALESCE(d.\"salePrice\", 0)
            ) as \"subTotal\",

            d.\"unitBatchNo\" as \"unitBatchNo\"
        ")
        ->orderBy('d.id', 'asc')
        ->get()
        ->toArray();
}
 //
    public function bankLedgerReportOldMain(Request $request, $id)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;

        $previousBalance = BankTransaction::where([
            ['voucherDate', '<', $fromDate],
            ['chartOfHeadId', $id]
        ])
            ->selectRaw('SUM(debit) - SUM(credit) AS balance')
            ->value('balance');

        $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

        $reportData = BankTransaction::where([
            ['voucherDate', '>=', $fromDate],
            ['voucherDate', '<=', $toDate],
            ['chartOfHeadId', $id]
        ])
            ->select('voucherNo', 'voucherDate', 'debit', 'credit', 'note', 'voucherType', 'bankname', 'bankcode', 'companyname')
            ->get();

        $data = [
            'previousBalance' => $previousBalance,
            'reportData' => $reportData
        ];

        return response()->json([
            'data' => $data
        ], 200);
    }

    public function bankLedgerReport(Request $request, $id)
{
    $fromDate = $request->fromDate;
    $toDate = $request->toDate;
    $companyId = $request->companyId;

    $previousBalanceQuery = BankTransaction::where([
        ['voucherDate', '<', $fromDate],
        ['chartOfHeadId', $id]
    ]);

    if ($companyId) {
        $previousBalanceQuery->where('companyId', $companyId);
    }

    $previousBalance = $previousBalanceQuery
        ->selectRaw('SUM(debit) - SUM(credit) AS balance')
        ->value('balance');

    $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

    $reportQuery = BankTransaction::where([
        ['voucherDate', '>=', $fromDate],
        ['voucherDate', '<=', $toDate],
        ['chartOfHeadId', $id]
    ]);

    if ($companyId) {
        $reportQuery->where('companyId', $companyId);
    }

    $reportData = $reportQuery
        ->select('voucherNo', 'voucherDate', 'debit', 'credit', 'note', 'voucherType', 'bankname', 'bankcode', 'companyname')
        ->get();

    $data = [
        'previousBalance' => $previousBalance,
        'reportData' => $reportData
    ];

    return response()->json([
        'data' => $data
    ], 200);
}


    public function bankLedgerReportOld(Request $request, $id)
    {
        $fromDate = $request->fromDate;
        $toDate = $request->toDate;

        // Calculate previous balance
        $previousBalance = Transaction::join('account_ledger_name', 'account_ledger_name.id', '=', 'transactions.chartOfHeadId')
            ->where([
                ['transactions.voucherDate', '<', $fromDate],
                ['transactions.chartOfHeadId', $id],
                ['account_ledger_name.partyType', 'B']  // Filter for banks
            ])
            ->selectRaw('SUM(transactions.debit) - SUM(transactions.credit) AS balance')
            ->value('balance');
        $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

        // Fetch report data with bank and company info
        $reportData = Transaction::join('account_ledger_name', 'account_ledger_name.id', '=', 'transactions.chartOfHeadId')
            ->leftJoin('companies', 'companies.id', '=', 'transactions.companyId')
            ->where([
                ['transactions.voucherDate', '>=', $fromDate],
                ['transactions.voucherDate', '<=', $toDate],
                ['transactions.chartOfHeadId', $id],
                ['account_ledger_name.partyType', 'B']  // Filter for banks
            ])
            ->select(
                'transactions.*',
                'account_ledger_name.name AS bankName',
                'account_ledger_name.code AS bankCode',
                'account_ledger_name.current_balance AS currentBalance',
                'companies.nameEn AS companyName'
            )
            ->get();

        // Prepare data for response
        $data = [
            'previousBalance' => $previousBalance,
            'reportData' => $reportData
        ];

        return response()->json([
            'data' => $data
        ], 200);
    }

    public function getDealerClosingBalanceReportOld(Request $request)
    {
        $query = Dealer::join('account_ledger_name', 'account_ledger_name.partyId', 'dealers.id')
            ->where('account_ledger_name.partyType', 'D');

        // Apply dynamic filters
        $filters = ['dealerType', 'zoneId', 'dealerGroup'];
        foreach ($filters as $filter) {
            if ($request->filled($filter)) {
                $query->where("dealers.$filter", $request->$filter);
            }
        }

        $report = $query->select(
            'dealers.id as dealerId',
            'dealers.tradeName',
            'dealers.dealerCode',
            'dealers.dealerType',
            'dealers.zoneId',
            'dealers.dealerGroup',
            'account_ledger_name.current_balance',
            'account_ledger_name.id as chartOfHeadId'
        )->get();

        return response()->json([
            'data' => $report
        ], 200);
    }

    public function getDealerClosingBalanceReport(Request $request)
    {
        $query = DB::table('dealer_account_ledger_view');
        // Apply dynamic filters
        $filters = ['dealerType', 'zoneId', 'dealerGroup'];
        foreach ($filters as $filter) {
            if ($request->filled($filter)) {
                $query->where("$filter", $request->$filter);
            }
        }


        $report = $query->select(
            'dealerId',
            'tradeName',
            'dealerCode',
            'dealerType',
            'zoneId',
            'dealerGroup',
            'current_balance',
            'chicksCurrentBalance',
            'othersPCurrentBalance',
            'chartOfHeadId'
        )->get();

        return response()->json([
            'data' => $report
        ], 200);
    }


//// DealerGroup wise Egg, Feed,Chicks Closing Balance
    public function getFeedDealerClosingBalanceReport(Request $request)
{
    //return $this->getDealerClosingBalanceByGroup($request, 'Feed');
    return $this->getDealerClosingBalanceByGroup($request, ['Feed', 'Feed And Chicks']);
}

//fertilizer
public function getFzDealerClosingBalanceReport(Request $request)
{
    return $this->getDealerClosingBalanceByGroup($request, 'Fertilizer');
}

//live bird
// public function getLbDealerClosingBalanceReport(Request $request)
// {
//     return $this->getDealerClosingBalanceByGroup($request, 'Live Bird');
// }

public function getLbDealerClosingBalanceReport(Request $request)
{
    return $this->getDealerClosingBalanceByGroup($request, dealerGroup: ['Live Bird', 'Cull Bird']);
}

//wastage
public function getWsDealerClosingBalanceReport(Request $request)
{
    return $this->getDealerClosingBalanceByGroup($request, 'Wastage');
}

public function getEggDealerClosingBalanceReport(Request $request)
{
    return $this->getDealerClosingBalanceByGroup($request, 'Egg');
}

public function getChicksDealerClosingBalanceReport(Request $request)
{
    return $this->getDealerClosingBalanceByGroup($request, dealerGroup: ['Chicks', 'Feed And Chicks']);
}

// private function getDealerClosingBalanceByGroup(Request $request, $dealerGroup)
// {
//     $query = DB::table('dealer_account_ledger_view as dal')
//         ->leftJoin('zones as z', 'dal.zoneId', '=', 'z.id')
//         ->where('dal.dealerGroup', $dealerGroup);

//     // Apply dynamic filters
//     $filters = ['dealerType', 'zoneId'];
//     foreach ($filters as $filter) {
//         if ($request->filled($filter)) {
//             $query->where("dal.$filter", $request->$filter);
//         }
//     }

//     $report = $query->select(
//         'dal.dealerId',
//         'dal.tradeName',
//         'dal.dealerCode',
//         'dal.dealerType',
//         'dal.zoneId',
//         'z.zoneName',
//         'dal.dealerGroup',
//         'dal.current_balance',
//         'dal.chartOfHeadId'
//     )
//     ->orderBy('dal.dealerId', 'desc')
//     ->get();

//     return response()->json([
//         'data' => $report
//     ], 200);
// }

// with Feed And Chicks
private function getDealerClosingBalanceByGroupOld(Request $request, $dealerGroup)
{
    $dealerGroups = is_array($dealerGroup)
        ? $dealerGroup
        : [$dealerGroup];

    $query = DB::table('dealer_account_ledger_view as dal')
        ->leftJoin('zones as z', 'dal.zoneId', '=', 'z.id')
        ->whereIn('dal.dealerGroup', $dealerGroups);
    // Apply dynamic filters
    $filters = ['tradeName','dealerType', 'zoneId'];
    foreach ($filters as $filter) {
        if ($request->filled($filter)) {
            $query->where("dal.$filter", $request->$filter);
        }
    }

    $report = $query->select(
        'dal.dealerId',
        'dal.tradeName',
        'dal.dealerCode',
        'dal.dealerType',
        'dal.zoneId',
        'z.zoneName',
        'dal.dealerGroup',
        'dal.current_balance',
        'dal.chicksCurrentBalance',
        'dal.othersPCurrentBalance',
        'dal.chartOfHeadId'
    )
    ->orderBy('dal.dealerId', 'desc')
    ->get();

    return response()->json([
        'data' => $report
    ], 200);
}

private function getDealerClosingBalanceByGroup(Request $request, $dealerGroup)
{
    $dealerGroups = is_array($dealerGroup) ? $dealerGroup : [$dealerGroup];

    $categoryId = (int) ($request->categoryId ?? $request->saleCategoryId ?? 0);

    if ($categoryId === 2) {
        $dealerGroups = ['Live Bird'];
    } elseif ($categoryId === 3) {
        $dealerGroups = ['Cull Bird'];
    }


    $query = DB::table('dealer_account_ledger_view as dal')
        ->leftJoin('zones as z', 'dal.zoneId', '=', 'z.id')
        ->whereIn('dal.dealerGroup', $dealerGroups);

    // Apply dynamic filters
    $filters = ['dealerId', 'dealerType', 'zoneId'];
    foreach ($filters as $filter) {
        if ($request->filled($filter)) {
            $query->where("dal.$filter", $request->$filter);
        }
    }

    $report = $query->select(
        'dal.dealerId',
        'dal.tradeName',
        'dal.dealerCode',
        'dal.dealerType',
        'dal.zoneId',
        'z.zoneName',
        'dal.dealerGroup',
        'dal.current_balance',
        'dal.chicksCurrentBalance',
        'dal.othersPCurrentBalance',
        'dal.chartOfHeadId'
    )
    ->orderBy('dal.dealerId', 'desc')
    ->get();

    return response()->json(['data' => $report], 200);
}


//

/// All ChartOfHeadId
// public function chartOfHeadLedgerReport(Request $request, $id)
// {
//     $fromDate = $request->fromDate;
//     $toDate = $request->toDate;

//     if (!$fromDate || !$toDate) {
//         return response()->json(['message' => 'fromDate and toDate are required.'], 422);
//     }

//     $transactions = AllChartOfHeadTransactionView::where('chartOfHeadId', $id)
//         ->whereBetween('voucherDate', [$fromDate, $toDate])
//         ->orderBy('voucherDate')
//         ->get();

//     $previousBalance = AllChartOfHeadTransactionView::where('chartOfHeadId', $id)
//         ->where('voucherDate', '<', $fromDate)
//         ->selectRaw('SUM(debit) - SUM(credit) AS balance')
//         ->value('balance');

//     $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

//     return response()->json([
//         'data' => [
//             'previousBalance' => $previousBalance,
//             'reportData' => $transactions
//         ]
//     ], 200);
// }

// All ChartOfHeadId with sales order details
public function chartOfHeadLedgerReport(Request $request, $id, EggSalesOrderService $eggSalesOrderService)
{
    $fromDate = $request->fromDate;
    $toDate = $request->toDate;

    if (!$fromDate || !$toDate) {
        return response()->json(['message' => 'fromDate and toDate are required.'], 422);
    }

    $transactions = AllChartOfHeadTransactionView::where('chartOfHeadId', $id)
        ->whereBetween('voucherDate', [$fromDate, $toDate])
        ->orderBy('voucherDate')
        ->get();

    $previousBalance = AllChartOfHeadTransactionView::where('chartOfHeadId', $id)
        ->where('voucherDate', '<', $fromDate)
        ->selectRaw('SUM(debit) - SUM(credit) AS balance')
        ->value('balance');

    $previousBalance = is_null($previousBalance) ? 0 : $previousBalance;

    $enrichedTransactions = $transactions->map(function ($transaction) use ($eggSalesOrderService) {
        if ($transaction->voucherType === 'SalesOrder') {
            $salesOrderInfo = $eggSalesOrderService->getSalesOrderDetailsWithProducts($transaction->voucherNo, $transaction->voucherType);
            $transaction->salesOrderDetails = $salesOrderInfo;
        } else {
            $transaction->salesOrderDetails = null;
        }
        return $transaction;
    });

    return response()->json([
        'data' => [
            'previousBalance' => $previousBalance,
            'reportData' => $enrichedTransactions
        ]
    ], 200);
}



public function getDealerPaymentStatementReport(Request $request)
{
    $dealerId = $request->dealerId;

    $dealer = DB::table('dealer_account_ledger_view as dal')
        ->leftJoin('zones as z', 'dal.zoneId', '=', 'z.id')
        ->where('dal.dealerId', $dealerId)
        ->select(
            'dal.dealerId',
            'dal.tradeName',
            'dal.dealerCode',
            'z.zoneName',
            'dal.current_balance as feedClosing',
            'dal.chicksCurrentBalance as chicksClosing'
        )
        ->first();

    if (!$dealer) {
        return response()->json(['message' => 'Dealer not found'], 404);
    }

    $FEED_ID   = 1;
    $CHICKS_ID = 2;

    $dealerCol = 'chartOfHeadId';

    $feedPayments = DB::table('view_payment_receive_infos')
        ->where($dealerCol, $dealerId)
        ->where('status', 0)
        ->where('paymentFor', $FEED_ID)
        ->select(
            'status',
            'voucherNo',
            DB::raw('"bankname" as "bankName"'),
            DB::raw('"shortname" as "shortName"'),
            'amount',
            DB::raw('"recDate" as "paymentDate"')
        )
        ->orderBy('recDate', 'desc')
        ->get();

    $chicksPayments = DB::table('view_payment_receive_infos')
        ->where($dealerCol, $dealerId)
        ->where('status', 0)
        ->where('paymentFor', $CHICKS_ID)
        ->select(
            'status',
            'voucherNo',
            DB::raw('"bankname" as "bankName"'),
            DB::raw('"shortname" as "shortName"'),
            'amount',
            DB::raw('"recDate" as "paymentDate"')
        )
        ->orderBy('recDate', 'desc')
        ->get();

    return response()->json([
        'feed' => [
            'dealerId'   => $dealer->dealerId,
            'tradeName'  => $dealer->tradeName,
            'dealerCode' => $dealer->dealerCode,
            'zoneName'   => $dealer->zoneName,
            'closing'    => $dealer->feedClosing,
            'payments'   => $feedPayments,
        ],
        'chicks' => [
            'dealerId'   => $dealer->dealerId,
            'tradeName'  => $dealer->tradeName,
            'dealerCode' => $dealer->dealerCode,
            'zoneName'   => $dealer->zoneName,
            'closing'    => $dealer->chicksClosing,
            'payments'   => $chicksPayments,
        ],
    ], 200);
}


public function getDealerPaymentStatementsBulk(Request $request)
{
    $dealerIds = $request->input('dealerIds', []);
    if (is_string($dealerIds)) {
        $dealerIds = array_filter(array_map('intval', explode(',', $dealerIds)));
    }
    if (!is_array($dealerIds) || empty($dealerIds)) {
        return response()->json(['message' => 'dealerIds is required (array or comma-separated)'], 422);
    }

    $FEED_ID   = 1;
    $CHICKS_ID = 2;

    $dealerCol      = 'chartOfHeadId';
    $dealerColQuoted = DB::raw('"'.$dealerCol.'"');
    $recDateQuoted   = DB::raw('"recDate"');

    // ---- Dealer base info
    $dealers = DB::table('dealer_account_ledger_view as dal')
        ->leftJoin('zones as z', 'dal.zoneId', '=', 'z.id')
        ->whereIn('dal.dealerId', $dealerIds)
        ->select(
            'dal.dealerId',
            'dal.tradeName',
            'dal.dealerCode',
            'z.zoneName',
            'dal.current_balance as feedClosing',
            'dal.chicksCurrentBalance as chicksClosing'
        )
        ->get()
        ->keyBy('dealerId');

    if ($dealers->isEmpty()) {
        return response()->json(['message' => 'No dealers found'], 404);
    }

    // ---- FEED payments
    $feedRows = DB::table('view_payment_receive_infos')
        ->whereIn($dealerColQuoted, $dealerIds)
        ->where('status', 0)
        ->where('paymentFor', $FEED_ID)
        ->select(
            DB::raw('"chartOfHeadId" as "dealerId"'),
            'status',
            'voucherNo',
            DB::raw('"bankname" as "bankName"'),
            DB::raw('"shortname" as "shortName"'),
            'amount',
            DB::raw('"recDate" as "paymentDate"')
        )
        ->orderBy($recDateQuoted, 'desc')
        ->get()
        ->groupBy('dealerId');

    // ---- CHICKS payments
    $chicksRows = DB::table('view_payment_receive_infos')
        ->whereIn($dealerColQuoted, $dealerIds)
        ->where('status', 0)
        ->where('paymentFor', $CHICKS_ID)
        ->select(
            DB::raw('"chartOfHeadId" as "dealerId"'),
            'status',
            'voucherNo',
            DB::raw('"bankname" as "bankName"'),
            DB::raw('"shortname" as "shortName"'),
            'amount',
            DB::raw('"recDate" as "paymentDate"')
        )
        ->orderBy($recDateQuoted, 'desc')
        ->get()
        ->groupBy('dealerId');

    // ---- Build map: dealerId => { feed, chicks }
    $out = [];
    foreach ($dealers as $dId => $d) {
        $out[$dId] = [
            'feed' => [
                'dealerId'   => $d->dealerId,
                'tradeName'  => $d->tradeName,
                'dealerCode' => $d->dealerCode,
                'zoneName'   => $d->zoneName,
                'closing'    => $d->feedClosing,
                'payments'   => array_values(($feedRows[$dId] ?? collect())->toArray()),
            ],
            'chicks' => [
                'dealerId'   => $d->dealerId,
                'tradeName'  => $d->tradeName,
                'dealerCode' => $d->dealerCode,
                'zoneName'   => $d->zoneName,
                'closing'    => $d->chicksClosing,
                'payments'   => array_values(($chicksRows[$dId] ?? collect())->toArray()),
            ],
        ];
    }

    return response()->json($out, 200);
}



/// BankClosingBalanceReport
public function getBankClosingBalanceReport(Request $request)
{
    $query = DB::table('bank_account_ledger_view');
    // Apply dynamic filters
    $filters = ['shortName', 'companyId', 'bankaAccountType'];
    foreach ($filters as $filter) {
        if ($request->filled($filter)) {
            $query->where("$filter", $request->$filter);
        }
    }


    $report = $query->select(
        'bankListId',
        'bankName',
        'shortName',
        'accountNo',
        'companyId',
        'companyNameEn',
        'bankaAccountType',
        'opening_balance',
        'current_balance',
        'chicksCurrentBalance',
        'othersPCurrentBalance',
        'chartOfHeadId'
    )
    ->orderBy('bankListId', 'desc')
    ->get();

    return response()->json([
        'data' => $report
    ], 200);
}







}