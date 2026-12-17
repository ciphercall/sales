<?php

namespace App\Services\Dealer;

use App\Models\AccountLedgerName;
use App\Models\CompanyAndDealerBasedTransactionView;
use App\Models\Dealer;
use App\Services\EggSalesOrderService;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class DealerOverviewService
{
    private const FEED_COMPANY_ID = 2;
    private const CHICKS_COMPANY_ID = 3;
    private const EGG_COMPANY_ID = 7;
    private const FERTILIZER_COMPANY_ID = 8;

    private const LIVE_BIRD_COMPANY_IDS = [3, 7];
    private const LIVE_BIRD_CATEGORY_ID = 2;
    private const CULL_BIRD_CATEGORY_ID = 3;

    private const EXCLUDED_VOUCHER_TYPES = [
        'FeedSaleCommission',
        'FeedSaleCommissionReturnAdjust',
    ];

    public function __construct(
        private EggSalesOrderService $eggSalesOrderService
    ) {
    }

    /**
     * Dealer overview.
     */
    public function getOverview(
        int $dealerId,
        ?string $fromDate = null,
        ?string $toDate = null,
        ?string $requestedType = null
    ): array {
        /*
        |--------------------------------------------------------------------------
        | Dealer
        |--------------------------------------------------------------------------
        */
        $dealer = Dealer::query()
            ->findOrFail($dealerId);

        /*
        |--------------------------------------------------------------------------
        | Dealer Account Ledger
        |--------------------------------------------------------------------------
        */
        $ledger = AccountLedgerName::query()
            ->where('partyId', $dealerId)
            ->where('partyType', 'D')
            ->firstOrFail();

        /*
        |--------------------------------------------------------------------------
        | Default Last 7 Days
        |--------------------------------------------------------------------------
        */
        [$fromDate, $toDate] = $this->resolveDateRange(
            $fromDate,
            $toDate
        );

        /*
        |--------------------------------------------------------------------------
        | Dealer Group
        |--------------------------------------------------------------------------
        */
        $modules = $this->resolveDealerModules(
            $dealer->dealerGroup
        );

        /*
        |--------------------------------------------------------------------------
        | Selected Type
        |--------------------------------------------------------------------------
        */
        $selectedType = $this->resolveSelectedType(
            $modules,
            $requestedType
        );

        $chartOfHeadId = (int) $ledger->id;

        $openingBalance = $this->amount(
            $ledger->opening_balance ?? 0
        );

        /*
        |--------------------------------------------------------------------------
        | Combined Previous Balance
        |--------------------------------------------------------------------------
        */
        $combinedPreviousBalance = $this->getPreviousBalance(
            chartOfHeadId: $chartOfHeadId,
            openingBalance: $openingBalance,
            fromDate: $fromDate,
            type: $selectedType,
            dealerId: $dealerId
        );

        /*
        |--------------------------------------------------------------------------
        | Current Date Range Transactions
        |--------------------------------------------------------------------------
        */
        $transactions = $this->getTransactions(
            chartOfHeadId: $chartOfHeadId,
            fromDate: $fromDate,
            toDate: $toDate,
            type: $selectedType,
            dealerId: $dealerId
        );

        /*
        |--------------------------------------------------------------------------
        | Product Information
        |--------------------------------------------------------------------------
        */
        $productMap = $this->loadProductMap(
            transactions: $transactions,
            forcedModule: $selectedType
        );

        /*
        |--------------------------------------------------------------------------
        | Normalize All Ledger Rows
        |--------------------------------------------------------------------------
        */
        $normalizedRows = $transactions
            ->map(function ($transaction) use (
                $productMap,
                $selectedType
            ) {
                return $this->normalizeTransaction(
                    transaction: $transaction,
                    productMap: $productMap,
                    forcedModule: $selectedType
                );
            })
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Combined Summary
        |--------------------------------------------------------------------------
        */
        $totalDebit = $this->amount(
            $normalizedRows->sum(
                fn ($row) => (float) ($row['debit'] ?? 0)
            )
        );

        $totalCredit = $this->amount(
            $normalizedRows->sum(
                fn ($row) => (float) ($row['credit'] ?? 0)
            )
        );

        $outstandingBalance = $this->amount(
            $combinedPreviousBalance
            + $totalDebit
            - $totalCredit
        );

        /*
        |--------------------------------------------------------------------------
        | Feed Date-wise Data
        |--------------------------------------------------------------------------
        */
        $feedData = [];

        if (
            $modules['feed']
            && $selectedType !== 'chicks'
        ) {
            $feedPreviousBalance = $this->getPreviousBalance(
                chartOfHeadId: $chartOfHeadId,
                openingBalance: $openingBalance,
                fromDate: $fromDate,
                type: 'feed',
                dealerId: $dealerId
            );

            $feedRows = $normalizedRows
                ->where('module', 'feed')
                ->values();

            $feedRows = $this->addRunningBalance(
                rows: $feedRows,
                previousBalance: $feedPreviousBalance
            );

            $feedData = $this->makeDateWiseData(
                $feedRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Chicks Date-wise Data
        |--------------------------------------------------------------------------
        */
        $chicksData = [];

        if (
            $modules['chicks']
            && $selectedType !== 'feed'
        ) {
            $chicksPreviousBalance = $this->getPreviousBalance(
                chartOfHeadId: $chartOfHeadId,
                openingBalance: $openingBalance,
                fromDate: $fromDate,
                type: 'chicks',
                dealerId: $dealerId
            );

            $chicksRows = $normalizedRows
                ->where('module', 'chicks')
                ->values();

            $chicksRows = $this->addRunningBalance(
                rows: $chicksRows,
                previousBalance: $chicksPreviousBalance
            );

            $chicksData = $this->makeDateWiseData(
                $chicksRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Egg Date-wise Data
        |--------------------------------------------------------------------------
        */
        $eggData = [];

        if (
            $modules['egg']
            && $selectedType === 'egg'
        ) {
            $eggPreviousBalance = $this->getPreviousBalance(
                chartOfHeadId: $chartOfHeadId,
                openingBalance: $openingBalance,
                fromDate: $fromDate,
                type: 'egg',
                dealerId: $dealerId
            );

            $eggRows = $normalizedRows
                ->where('module', 'egg')
                ->values();

            $eggRows = $this->addRunningBalance(
                rows: $eggRows,
                previousBalance: $eggPreviousBalance
            );

            $eggData = $this->makeDateWiseData(
                $eggRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Fertilizer Date-wise Data
        |--------------------------------------------------------------------------
        */
        $fertilizerData = [];

        if (
            $modules['fertilizer']
            && $selectedType === 'fertilizer'
        ) {
            $fertilizerPreviousBalance = $this->getPreviousBalance(
                chartOfHeadId: $chartOfHeadId,
                openingBalance: $openingBalance,
                fromDate: $fromDate,
                type: 'fertilizer',
                dealerId: $dealerId
            );

            $fertilizerRows = $normalizedRows
                ->where('module', 'fertilizer')
                ->values();

            $fertilizerRows = $this->addRunningBalance(
                rows: $fertilizerRows,
                previousBalance: $fertilizerPreviousBalance
            );

            $fertilizerData = $this->makeDateWiseData(
                $fertilizerRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Live Bird Date-wise Data
        |--------------------------------------------------------------------------
        */
        $liveBirdData = [];

        if (
            $modules['live_bird']
            && $selectedType === 'live_bird'
        ) {
            $liveBirdPreviousBalance = $this->getPreviousBalance(
                chartOfHeadId: $chartOfHeadId,
                openingBalance: $openingBalance,
                fromDate: $fromDate,
                type: 'live_bird',
                dealerId: $dealerId
            );

            $liveBirdRows = $normalizedRows
                ->where('module', 'live_bird')
                ->values();

            $liveBirdRows = $this->addRunningBalance(
                rows: $liveBirdRows,
                previousBalance: $liveBirdPreviousBalance
            );

            $liveBirdData = $this->makeDateWiseData(
                $liveBirdRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Cull Bird Date-wise Data
        |--------------------------------------------------------------------------
        */
        $cullBirdData = [];

        if (
            $modules['cull_bird']
            && $selectedType === 'cull_bird'
        ) {
            $cullBirdPreviousBalance = $this->getPreviousBalance(
                chartOfHeadId: $chartOfHeadId,
                openingBalance: $openingBalance,
                fromDate: $fromDate,
                type: 'cull_bird',
                dealerId: $dealerId
            );

            $cullBirdRows = $normalizedRows
                ->where('module', 'cull_bird')
                ->values();

            $cullBirdRows = $this->addRunningBalance(
                rows: $cullBirdRows,
                previousBalance: $cullBirdPreviousBalance
            );

            $cullBirdData = $this->makeDateWiseData(
                $cullBirdRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Final Response
        |--------------------------------------------------------------------------
        */
        return [
            'filters' => [
                'fromDate' => $fromDate,
                'toDate' => $toDate,
                'type' => $selectedType,
                'defaultDays' => 7,
            ],

            /*
            |--------------------------------------------------------------------------
            | Feed + Chicks Combined Summary
            |--------------------------------------------------------------------------
            */
            'summary' => [
                'previousBalance' => $combinedPreviousBalance,
                'totalDebit' => $totalDebit,
                'totalCredit' => $totalCredit,
                'outstandingBalance' => $outstandingBalance,

                'balanceType' => $this->resolveBalanceType(
                    $outstandingBalance
                ),

                'advanceAmount' => $outstandingBalance < 0
                    ? abs($outstandingBalance)
                    : 0,

                'transactionCount' => $normalizedRows->count(),
            ],

            'dealer' => [
                'id' => $dealer->id,
                'name' => $dealer->tradeName,
                'tradeName' => $dealer->tradeName,
                'dealerCode' => $dealer->dealerCode,
                'dealerGroup' => $dealer->dealerGroup,
                'dealerType' => $dealer->dealerType,
                'contactPerson' => $dealer->contactPerson,
                'phone' => $dealer->phone,

                'dueLimit' => $this->amount(
                    $dealer->dueLimit ?? 0
                ),

                'chartOfHeadId' => $chartOfHeadId,
                'openingBalance' => $openingBalance,
            ],

            /*
            |--------------------------------------------------------------------------
            | Date-wise Feed Data
            |--------------------------------------------------------------------------
            */
            'feed' => $feedData,

            /*
            |--------------------------------------------------------------------------
            | Date-wise Chicks Data
            |--------------------------------------------------------------------------
            */
            'chicks' => $chicksData,

            /*
            |--------------------------------------------------------------------------
            | Date-wise Egg Data
            |--------------------------------------------------------------------------
            */
            'egg' => $eggData,

            /*
            |--------------------------------------------------------------------------
            | Date-wise Fertilizer Data
            |--------------------------------------------------------------------------
            */
            'fertilizer' => $fertilizerData,

            /*
            |--------------------------------------------------------------------------
            | Date-wise Live Bird Data
            |--------------------------------------------------------------------------
            */
            'liveBird' => $liveBirdData,

            /*
            |--------------------------------------------------------------------------
            | Date-wise Cull Bird Data
            |--------------------------------------------------------------------------
            */
            'cullBird' => $cullBirdData,
        ];
    }

    /**
     * Default last seven days.
     */
    private function resolveDateRange(
        ?string $fromDate,
        ?string $toDate
    ): array {
        $to = $toDate
            ? Carbon::parse($toDate)
            : now();

        $from = $fromDate
            ? Carbon::parse($fromDate)
            : $to->copy()->subDays(6);

        if ($from->gt($to)) {
            throw ValidationException::withMessages([
                'toDate' => [
                    'To date must be greater than or equal to from date.',
                ],
            ]);
        }

        return [
            $from->toDateString(),
            $to->toDateString(),
        ];
    }


    private function resolveDealerModules(
        ?string $dealerGroup
    ): array {
        $group = strtolower(
            trim((string) $dealerGroup)
        );

        $feed = str_contains(
            $group,
            'feed'
        );

        $chicks = str_contains(
            $group,
            'chick'
        );

        $egg = str_contains(
            $group,
            'egg'
        );

        $fertilizer = str_contains(
            $group,
            'fertilizer'
        );

        $liveBird =
            str_contains($group, 'live bird')
            || str_contains($group, 'live_bird')
            || str_contains($group, 'livebird');

        $cullBird =
            str_contains($group, 'cull bird')
            || str_contains($group, 'cull_bird')
            || str_contains($group, 'cullbird');

        /*
        |--------------------------------------------------------------------------
        | Empty/old group fallback
        |--------------------------------------------------------------------------
        */
        if (
            !$feed
            && !$chicks
            && !$egg
            && !$fertilizer
            && !$liveBird
            && !$cullBird
        ) {
            $feed = true;
        }

        return [
            'feed' => $feed,
            'chicks' => $chicks,
            'egg' => $egg,
            'fertilizer' => $fertilizer,
            'live_bird' => $liveBird,
            'cull_bird' => $cullBird,

            /*
            |--------------------------------------------------------------------------
            | Currently only Feed And Chicks is a combined dealer group
            |--------------------------------------------------------------------------
            */
            'combined' => $feed && $chicks,
        ];
    }

    /**
     * Requested type resolve.
     */
    private function resolveSelectedType(
        array $modules,
        ?string $requestedType
    ): string {
        $requestedType = strtolower(
            trim((string) $requestedType)
        );


        if ($requestedType === '') {
            if (
                $modules['feed']
                && $modules['chicks']
            ) {
                return 'all';
            }

            if ($modules['live_bird']) {
                return 'live_bird';
            }

            if ($modules['cull_bird']) {
                return 'cull_bird';
            }

            if ($modules['fertilizer']) {
                return 'fertilizer';
            }

            if ($modules['egg']) {
                return 'egg';
            }

            if ($modules['chicks']) {
                return 'chicks';
            }

            return 'feed';
        }

        if (
            !in_array(
                $requestedType,
                [
                    'feed',
                    'chicks',
                    'egg',
                    'fertilizer',
                    'live_bird',
                    'cull_bird',
                    'all',
                ],
                true
            )
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'Type must be feed, chicks, egg, fertilizer, live_bird, cull_bird or all.',
                ],
            ]);
        }

        if (
            $requestedType === 'feed'
            && !$modules['feed']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'This dealer is not a Feed dealer.',
                ],
            ]);
        }

        if (
            $requestedType === 'chicks'
            && !$modules['chicks']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'This dealer is not a Chicks dealer.',
                ],
            ]);
        }

        if (
            $requestedType === 'egg'
            && !$modules['egg']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'This dealer is not an Egg dealer.',
                ],
            ]);
        }

        if (
            $requestedType === 'fertilizer'
            && !$modules['fertilizer']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'This dealer is not a Fertilizer dealer.',
                ],
            ]);
        }

        if (
            $requestedType === 'live_bird'
            && !$modules['live_bird']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'This dealer is not a Live Bird dealer.',
                ],
            ]);
        }

        if (
            $requestedType === 'cull_bird'
            && !$modules['cull_bird']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'This dealer is not a Cull Bird dealer.',
                ],
            ]);
        }

        if (
            $requestedType === 'all'
            && !$modules['combined']
        ) {
            throw ValidationException::withMessages([
                'type' => [
                    'All type is only available for Feed And Chicks dealers.',
                ],
            ]);
        }

        return $requestedType;
    }

    /**
     * Previous balance calculation.
     */
    private function getPreviousBalance(
        int $chartOfHeadId,
        float $openingBalance,
        string $fromDate,
        string $type,
        int $dealerId = 0
    ): float {
        $query = CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $chartOfHeadId)
            ->whereDate('voucherDate', '<', $fromDate);

        $this->applyTypeFilter(
            $query,
            $type
        );

        $this->excludeUnwantedRows(
            $query
        );


        $viewVoucherNos = [];

        if ($this->isBirdType($type)) {
            $viewVoucherNos = (clone $query)
                ->pluck('voucherNo')
                ->filter()
                ->map(fn ($voucherNo) => (string) $voucherNo)
                ->values()
                ->all();
        }

        $transactionBalance = $this->amount(
            (clone $query)
                ->selectRaw('
                    COALESCE(SUM(debit), 0)
                    -
                    COALESCE(SUM(credit), 0)
                    AS balance
                ')
                ->value('balance') ?? 0
        );

        $directSaleBalance = 0;

        if (
            $this->isBirdType($type)
            && $dealerId > 0
        ) {
            $directSaleQuery = DB::table('lb_orders as orders')
                ->whereRaw('orders."dealerId" = ?', [$dealerId])
                ->whereIn(
                    DB::raw('orders."companyId"'),
                    self::LIVE_BIRD_COMPANY_IDS
                )
                ->whereRaw('orders."invoiceDate" < ?', [$fromDate])
                ->whereRaw("
                    LOWER(
                        TRIM(
                            COALESCE(orders.status::text, '')
                        )
                    ) = 'delivered'
                ");

            $this->applyBirdCategoryFilter(
                $directSaleQuery,
                $type,
                'orders'
            );

            if (!empty($viewVoucherNos)) {
                $directSaleQuery->whereNotIn(
                    DB::raw('orders."feedId"'),
                    $viewVoucherNos
                );
            }

            $directSaleBalance = $this->amount(
                $directSaleQuery
                    ->sum(
                        DB::raw(
                            'COALESCE(orders."totalAmount", 0)'
                        )
                    ) ?? 0
            );
        }

        return $this->amount(
            $openingBalance
            + $transactionBalance
            + $directSaleBalance
        );
    }

    /**
     * Date range ledger rows.
     */
    private function getTransactions(
        int $chartOfHeadId,
        string $fromDate,
        string $toDate,
        string $type,
        int $dealerId = 0
    ): Collection {
        $query = CompanyAndDealerBasedTransactionView::query()
            ->where('chartOfHeadId', $chartOfHeadId)
            ->whereDate('voucherDate', '>=', $fromDate)
            ->whereDate('voucherDate', '<=', $toDate);

        $this->applyTypeFilter(
            $query,
            $type
        );

        $this->excludeUnwantedRows(
            $query
        );

        /*
        |--------------------------------------------------------------------------
        | View Ledger Rows
        |--------------------------------------------------------------------------
        */
        $viewRows = $query
            ->orderBy('voucherDate', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        if (
            !$this->isBirdType($type)
            || $dealerId <= 0
        ) {
            return $viewRows;
        }

        /*
        |--------------------------------------------------------------------------
        | Direct Live/Cull Bird Delivered Sales
        |--------------------------------------------------------------------------
        */
        $viewVoucherNos = $viewRows
            ->pluck('voucherNo')
            ->filter()
            ->map(fn ($voucherNo) => (string) $voucherNo)
            ->values()
            ->all();

        $directSaleQuery = DB::table('lb_orders as orders')
            ->whereRaw('orders."dealerId" = ?', [$dealerId])
            ->whereIn(
                DB::raw('orders."companyId"'),
                self::LIVE_BIRD_COMPANY_IDS
            )
            ->whereBetween(
                DB::raw('orders."invoiceDate"'),
                [$fromDate, $toDate]
            )
            ->whereRaw("
                LOWER(
                    TRIM(
                        COALESCE(orders.status::text, '')
                    )
                ) = 'delivered'
            ");

        $this->applyBirdCategoryFilter(
            $directSaleQuery,
            $type,
            'orders'
        );

        if (!empty($viewVoucherNos)) {
            $directSaleQuery->whereNotIn(
                DB::raw('orders."feedId"'),
                $viewVoucherNos
            );
        }

        $moduleName = $type === 'cull_bird'
            ? 'Cull Bird'
            : 'Live Bird';

        $voucherType = $type === 'cull_bird'
            ? 'CullBirdSalesOrder'
            : 'LbSalesOrder';

        $directSaleRows = $directSaleQuery
            ->select([
                'orders.id',
                DB::raw(
                    'orders."companyId" as "companyId"'
                ),
                DB::raw(
                    'orders."dealerId" as "partyId"'
                ),
                DB::raw(
                    'orders."feedId" as "voucherNo"'
                ),
                DB::raw(
                    'orders."invoiceDate" as "voucherDate"'
                ),
                DB::raw(
                    'COALESCE(orders."totalAmount", 0) as debit'
                ),
                DB::raw('0 as credit'),
                'orders.status',
                'orders.created_at',
                'orders.updated_at',
            ])
            ->orderByRaw('orders."invoiceDate" ASC')
            ->orderBy('orders.id', 'asc')
            ->get()
            ->map(function ($row) use (
                $chartOfHeadId,
                $moduleName,
                $voucherType
            ) {
                $row->chartOfHeadId = $chartOfHeadId;
                $row->nameEn = $moduleName;
                $row->voucherType = $voucherType;
                $row->note = $moduleName . ' direct delivered sale';

                return $row;
            });

        return $viewRows
            ->merge($directSaleRows)
            ->sortBy(function ($row) {
                return sprintf(
                    '%s-%012d',
                    (string) ($row->voucherDate ?? ''),
                    (int) ($row->id ?? 0)
                );
            })
            ->values();
    }

    /**
     * Feed/Chicks type filter.
     */
    private function applyTypeFilter(
        $query,
        string $type
    ): void {
        /*
        |--------------------------------------------------------------------------
        | Live Bird / Cull Bird
        |--------------------------------------------------------------------------
        */
        if ($this->isBirdType($type)) {
            $query->whereIn(
                'companyId',
                self::LIVE_BIRD_COMPANY_IDS
            );

            return;
        }

        /*
        |--------------------------------------------------------------------------
        | Fertilizer / Demo Fertilizer
        |--------------------------------------------------------------------------
        */
        if ($type === 'fertilizer') {
            $query->where(function ($where) {
                $where
                    ->where(
                        'companyId',
                        self::FERTILIZER_COMPANY_ID
                    )
                    ->orWhere(function ($fallback) {
                        $fallback
                            ->whereNull('companyId')
                            ->where(function ($voucher) {
                                $voucher
                                    ->whereNull('voucherType')
                                    ->orWhere(
                                        'voucherType',
                                        'not ilike',
                                        'Chicks%'
                                    );
                            });
                    });
            });

            return;
        }

        /*
        |--------------------------------------------------------------------------
        | Egg / Fair Farms
        |--------------------------------------------------------------------------
        */
        if ($type === 'egg') {
            $query->where(
                'companyId',
                self::EGG_COMPANY_ID
            );

            return;
        }

        if ($type === 'feed') {
            $query->where(function ($where) {
                $where
                    ->where(
                        'companyId',
                        self::FEED_COMPANY_ID
                    )
                    ->orWhere(function ($fallback) {
                        $fallback
                            ->whereNull('companyId')
                            ->where(function ($voucher) {
                                $voucher
                                    ->whereNull('voucherType')
                                    ->orWhere(
                                        'voucherType',
                                        'not ilike',
                                        'Chicks%'
                                    );
                            });
                    });
            });

            return;
        }

        if ($type === 'chicks') {
            $query->where(function ($where) {
                $where
                    ->where(
                        'companyId',
                        self::CHICKS_COMPANY_ID
                    )
                    ->orWhere(function ($fallback) {
                        $fallback
                            ->whereNull('companyId')
                            ->where(
                                'voucherType',
                                'ilike',
                                'Chicks%'
                            );
                    });
            });

            return;
        }

        /*
        |--------------------------------------------------------------------------
        | Feed And Chicks
        |--------------------------------------------------------------------------
        */
        $query->where(function ($where) {
            $where
                ->whereIn(
                    'companyId',
                    [
                        self::FEED_COMPANY_ID,
                        self::CHICKS_COMPANY_ID,
                    ]
                )
                ->orWhereNull('companyId');
        });
    }

    private function excludeUnwantedRows(
        $query
    ): void {
        $query->where(function ($where) {
            $where
                ->whereNull('voucherType')
                ->orWhereNotIn(
                    'voucherType',
                    self::EXCLUDED_VOUCHER_TYPES
                );
        });
    }

    /**
     * Product details batch load.
     */
    private function loadProductMap(
        Collection $transactions,
        ?string $forcedModule = null
    ): array {
        $feedOrderVouchers = [];
        $feedReturnVouchers = [];
        $chicksOrderVouchers = [];
        $eggOrderVouchers = [];
        $fertilizerOrderVouchers = [];
        $fertilizerReturnVouchers = [];
        $liveBirdOrderVouchers = [];
        $cullBirdOrderVouchers = [];

        foreach ($transactions as $transaction) {
            $voucherNo = trim(
                (string) ($transaction->voucherNo ?? '')
            );

            if ($voucherNo === '') {
                continue;
            }

            $module = $this->detectModule(
                transaction: $transaction,
                forcedModule: $forcedModule
            );

            $entryType = $this->detectEntryType(
                (string) ($transaction->voucherType ?? '')
            );

            if (
                $module === 'feed'
                && $entryType === 'order'
            ) {
                $feedOrderVouchers[] = $voucherNo;
            }

            if (
                $module === 'feed'
                && $entryType === 'return'
            ) {
                $feedReturnVouchers[] = $voucherNo;
            }

            if (
                $module === 'chicks'
                && $entryType === 'order'
            ) {
                $chicksOrderVouchers[] = $voucherNo;
            }

            if (
                $module === 'egg'
                && $entryType === 'order'
            ) {
                $eggOrderVouchers[] = $voucherNo;
            }

            if (
                $module === 'fertilizer'
                && $entryType === 'order'
            ) {
                $fertilizerOrderVouchers[] = $voucherNo;
            }

            if (
                $module === 'fertilizer'
                && $entryType === 'return'
            ) {
                $fertilizerReturnVouchers[] = $voucherNo;
            }

            if (
                $module === 'live_bird'
                && $entryType === 'order'
            ) {
                $liveBirdOrderVouchers[] = $voucherNo;
            }

            if (
                $module === 'cull_bird'
                && $entryType === 'order'
            ) {
                $cullBirdOrderVouchers[] = $voucherNo;
            }
        }

        $feedOrderVouchers = array_values(
            array_unique($feedOrderVouchers)
        );

        $feedReturnVouchers = array_values(
            array_unique($feedReturnVouchers)
        );

        $chicksOrderVouchers = array_values(
            array_unique($chicksOrderVouchers)
        );

        $eggOrderVouchers = array_values(
            array_unique($eggOrderVouchers)
        );

        $fertilizerOrderVouchers = array_values(
            array_unique($fertilizerOrderVouchers)
        );

        $fertilizerReturnVouchers = array_values(
            array_unique($fertilizerReturnVouchers)
        );

        $liveBirdOrderVouchers = array_values(
            array_unique($liveBirdOrderVouchers)
        );

        $cullBirdOrderVouchers = array_values(
            array_unique($cullBirdOrderVouchers)
        );

        $map = [];

        /*
        |--------------------------------------------------------------------------
        | Feed Order Products
        |--------------------------------------------------------------------------
        */
        if (!empty($feedOrderVouchers)) {
            $rows = DB::table('feed_orders as orders')
                ->join(
                    'feed_order_details as details',
                    'orders.id',
                    '=',
                    'details.feedId'
                )
                ->leftJoin(
                    'products as products',
                    'products.id',
                    '=',
                    'details.productId'
                )
                ->leftJoin(
                    'units as units',
                    'units.id',
                    '=',
                    'details.unitId'
                )
                ->whereIn(
                    'orders.feedId',
                    $feedOrderVouchers
                )
                ->whereNull(
                    'orders.deleted_at'
                )
                ->get([
                    'orders.feedId as voucherNo',
                    'details.productId',
                    'products.productName',
                    'products.shortName',
                    'products.sizeOrWeight',
                    'details.qty',
                    'details.salePrice',
                    'details.unitBatchNo as batchNo',
                    'units.name as unitName',
                ]);

            foreach (
                $rows->groupBy('voucherNo')
                as $voucherNo => $items
            ) {
                $map["feed|{$voucherNo}"] =
                    $this->normalizeFeedProducts(
                        $items,
                        false
                    );
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Feed Return Products
        |--------------------------------------------------------------------------
        */
        if (!empty($feedReturnVouchers)) {
            $rows = DB::table(
                'feed_sales_returns as returns'
            )
                ->join(
                    'feed_sales_return_details as details',
                    'returns.id',
                    '=',
                    'details.saleReturnId'
                )
                ->leftJoin(
                    'products as products',
                    'products.id',
                    '=',
                    'details.productId'
                )
                ->leftJoin(
                    'units as units',
                    'units.id',
                    '=',
                    'details.unitId'
                )
                ->whereIn(
                    'returns.saleReturnId',
                    $feedReturnVouchers
                )
                ->whereNull(
                    'returns.deleted_at'
                )
                ->get([
                    'returns.saleReturnId as voucherNo',
                    'details.productId',
                    'products.productName',
                    'products.shortName',
                    'products.sizeOrWeight',
                    'details.qty',
                    'details.rQty',
                    'details.salePrice',
                    'units.name as unitName',
                ]);

            foreach (
                $rows->groupBy('voucherNo')
                as $voucherNo => $items
            ) {
                $map["feed|{$voucherNo}"] =
                    $this->normalizeFeedProducts(
                        $items,
                        true
                    );
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Chicks Order Products
        |--------------------------------------------------------------------------
        */
        if (!empty($chicksOrderVouchers)) {
            $rows = DB::table('chicks_sales as sales')
                ->join(
                    'chicks_sale_details as details',
                    'sales.id',
                    '=',
                    'details.chicksId'
                )
                ->leftJoin(
                    'products as products',
                    'products.id',
                    '=',
                    'details.pId'
                )
                ->whereIn(
                    'sales.chicksId',
                    $chicksOrderVouchers
                )
                ->whereNull(
                    'sales.deleted_at'
                )
                ->get([
                    'sales.chicksId as voucherNo',
                    'details.pId as productId',
                    'products.productName',
                    'products.shortName',
                    'details.saleQty',
                    'details.salePrice',
                    'details.batchNo',
                ]);

            foreach (
                $rows->groupBy('voucherNo')
                as $voucherNo => $items
            ) {
                $map["chicks|{$voucherNo}"] =
                    $this->normalizeChicksProducts(
                        $items
                    );
            }
        }


        /*
        |--------------------------------------------------------------------------
        | Egg Order Products
        |--------------------------------------------------------------------------
        */
        if (!empty($eggOrderVouchers)) {
            foreach ($eggOrderVouchers as $voucherNo) {
                try {
                    $details = $this
                        ->eggSalesOrderService
                        ->getSalesOrderDetailsWithProducts(
                            $voucherNo,
                            'SalesOrder'
                        );

                    $map["egg|{$voucherNo}"] =
                        $this->normalizeEggProducts(
                            $details
                        );

                } catch (\Throwable $e) {
                    Log::warning(
                        'Egg overview product loading failed.',
                        [
                            'voucherNo' => $voucherNo,
                            'error' => $e->getMessage(),
                        ]
                    );

                    $map["egg|{$voucherNo}"] = [];
                }
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Fertilizer Order Products
        |--------------------------------------------------------------------------
        */
        $this->appendFeedLikeOrderProducts(
            map: $map,
            voucherNos: $fertilizerOrderVouchers,
            module: 'fertilizer'
        );

        /*
        |--------------------------------------------------------------------------
        | Fertilizer Return Products
        |--------------------------------------------------------------------------
        */
        $this->appendFeedLikeReturnProducts(
            map: $map,
            voucherNos: $fertilizerReturnVouchers,
            module: 'fertilizer'
        );

        /*
        |--------------------------------------------------------------------------
        | Live Bird Order Products
        |--------------------------------------------------------------------------
        */
        $this->appendBirdOrderProducts(
            map: $map,
            voucherNos: $liveBirdOrderVouchers,
            module: 'live_bird'
        );

        /*
        |--------------------------------------------------------------------------
        | Cull Bird Order Products
        |--------------------------------------------------------------------------
        */
        $this->appendBirdOrderProducts(
            map: $map,
            voucherNos: $cullBirdOrderVouchers,
            module: 'cull_bird'
        );

        return $map;
    }

    /**
     * Feed/Fertilizer order product loader.
     */
    private function appendFeedLikeOrderProducts(
        array &$map,
        array $voucherNos,
        string $module
    ): void {
        if (empty($voucherNos)) {
            return;
        }

        $rows = DB::table('feed_orders as orders')
            ->join(
                'feed_order_details as details',
                'orders.id',
                '=',
                'details.feedId'
            )
            ->leftJoin(
                'products as products',
                'products.id',
                '=',
                'details.productId'
            )
            ->leftJoin(
                'units as units',
                'units.id',
                '=',
                'details.unitId'
            )
            ->whereIn(
                'orders.feedId',
                $voucherNos
            )
            ->whereNull(
                'orders.deleted_at'
            )
            ->get([
                'orders.feedId as voucherNo',
                'details.productId',
                'products.productName',
                'products.shortName',
                'products.sizeOrWeight',
                'details.qty',
                'details.salePrice',
                'details.unitBatchNo as batchNo',
                'units.name as unitName',
            ]);

        foreach (
            $rows->groupBy('voucherNo')
            as $voucherNo => $items
        ) {
            $map["{$module}|{$voucherNo}"] =
                $this->normalizeFeedProducts(
                    $items,
                    false
                );
        }
    }

    /**
     * Feed/Fertilizer return product loader.
     */
    private function appendFeedLikeReturnProducts(
        array &$map,
        array $voucherNos,
        string $module
    ): void {
        if (empty($voucherNos)) {
            return;
        }

        $rows = DB::table(
            'feed_sales_returns as returns'
        )
            ->join(
                'feed_sales_return_details as details',
                'returns.id',
                '=',
                'details.saleReturnId'
            )
            ->leftJoin(
                'products as products',
                'products.id',
                '=',
                'details.productId'
            )
            ->leftJoin(
                'units as units',
                'units.id',
                '=',
                'details.unitId'
            )
            ->whereIn(
                'returns.saleReturnId',
                $voucherNos
            )
            ->whereNull(
                'returns.deleted_at'
            )
            ->get([
                'returns.saleReturnId as voucherNo',
                'details.productId',
                'products.productName',
                'products.shortName',
                'products.sizeOrWeight',
                'details.qty',
                'details.rQty',
                'details.salePrice',
                'units.name as unitName',
            ]);

        foreach (
            $rows->groupBy('voucherNo')
            as $voucherNo => $items
        ) {
            $map["{$module}|{$voucherNo}"] =
                $this->normalizeFeedProducts(
                    $items,
                    true
                );
        }
    }

    /**
     * Live Bird / Cull Bird order product loader.
     */
    private function appendBirdOrderProducts(
        array &$map,
        array $voucherNos,
        string $module
    ): void {
        if (empty($voucherNos)) {
            return;
        }

        $categoryId = $module === 'cull_bird'
            ? self::CULL_BIRD_CATEGORY_ID
            : self::LIVE_BIRD_CATEGORY_ID;

        /*
        |--------------------------------------------------------------------------
        | lb_order_details.feedId = lb_orders.id
        |--------------------------------------------------------------------------
        */
        $rows = DB::table('lb_orders as orders')
            ->join(
                'lb_order_details as details',
                'orders.id',
                '=',
                'details.feedId'
            )
            ->leftJoin(
                'products as products',
                'products.id',
                '=',
                'details.productId'
            )
            ->leftJoin(
                'units as units',
                'units.id',
                '=',
                'details.unitId'
            )
            ->whereIn(
                'orders.feedId',
                $voucherNos
            )
            ->whereIn(
                'orders.companyId',
                self::LIVE_BIRD_COMPANY_IDS
            )
            ->whereRaw(
                'COALESCE(orders."saleCategoryId", 2) = ?',
                [$categoryId]
            )
            ->get([
                'orders.feedId as voucherNo',
                'details.productId',
                'products.productName',
                'products.shortName',
                'details.qty',
                'details.pcsQty',
                'details.tradePrice',
                'details.salePrice',
                DB::raw(
                    'COALESCE(NULLIF(details.qty::text, \'\')::numeric, 0)
                    * COALESCE(details."salePrice", 0)
                    as "subTotal"'
                ),
                'details.unitBatchNo as batchNo',
                'units.name as unitName',
            ]);

        foreach (
            $rows->groupBy('voucherNo')
            as $voucherNo => $items
        ) {
            $map["{$module}|{$voucherNo}"] =
                $this->normalizeBirdProducts(
                    rows: $items,
                    module: $module
                );
        }
    }

    /**
     * Live Bird / Cull Bird products normalize.
     */
    private function normalizeBirdProducts(
        Collection $rows,
        string $module
    ): array {
        $defaultProductName = $module === 'cull_bird'
            ? 'Cull Bird'
            : 'Live Bird';

        return $rows
            ->groupBy(function ($row) {
                return implode('|', [
                    $row->productId ?? 0,
                    $row->salePrice ?? 0,
                    $row->batchNo ?? '',
                ]);
            })
            ->map(function (
                Collection $items
            ) use ($defaultProductName) {
                $first = $items->first();

                $kgQuantity = $items->sum(
                    fn ($item) => abs(
                        (float) ($item->qty ?? 0)
                    )
                );

                $pcsQuantity = $items->sum(
                    fn ($item) => abs(
                        (float) ($item->pcsQty ?? 0)
                    )
                );

                $salePrice = $this->amount(
                    $first->salePrice ?? 0
                );

                $lineAmount = $this->amount(
                    $items->sum(function ($item) use ($salePrice) {
                        $subTotal = (float) (
                            $item->subTotal ?? 0
                        );

                        if ($subTotal != 0) {
                            return $subTotal;
                        }

                        return (float) (
                            $item->qty ?? 0
                        ) * $salePrice;
                    })
                );

                return [
                    'productId' => $first->productId ?? null,

                    'productName' =>
                        $first->shortName
                        ?: (
                            $first->productName
                            ?: $defaultProductName
                        ),

                    'quantity' => round(
                        $kgQuantity,
                        2
                    ),

                    'quantityLabel' => 'KG',

                    'pcsQuantity' => round(
                        $pcsQuantity,
                        2
                    ),

                    'pcsQuantityLabel' => 'PCS',

                    'quantityText' =>
                        number_format($kgQuantity, 2)
                        . ' KG / '
                        . number_format($pcsQuantity, 0)
                        . ' PCS',

                    'tradePrice' => $this->amount(
                        $first->tradePrice ?? 0
                    ),

                    'salePrice' => $salePrice,

                    'lineAmount' => $lineAmount,

                    'batchNo' => $first->batchNo ?? null,

                    'unitName' => $first->unitName ?? 'KG',
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Feed products normalize.
     */
    private function normalizeFeedProducts(
        Collection $rows,
        bool $isReturn
    ): array {
        return $rows
            ->groupBy(function ($row) {
                return implode('|', [
                    $row->productId ?? 0,
                    $row->salePrice ?? 0,
                ]);
            })
            ->map(function (
                Collection $items
            ) use ($isReturn) {
                $first = $items->first();

                $rawQuantity = $items->sum(
                    function ($item) use ($isReturn) {
                        if ($isReturn) {
                            return abs(
                                (float) (
                                    $item->rQty
                                    ?? $item->qty
                                    ?? 0
                                )
                            );
                        }

                        return abs(
                            (float) (
                                $item->qty ?? 0
                            )
                        );
                    }
                );

                $sizeOrWeight = (float) (
                    $first->sizeOrWeight ?? 0
                );

                $displayQuantity = $sizeOrWeight > 0
                    ? $rawQuantity / $sizeOrWeight
                    : $rawQuantity;

                $salePrice = $this->amount(
                    $first->salePrice ?? 0
                );

                return [
                    'productId' => $first->productId,

                    'productName' =>
                        $first->shortName
                        ?: $first->productName,

                    'quantity' => round(
                        $displayQuantity,
                        2
                    ),

                    'quantityLabel' => $sizeOrWeight > 0
                        ? 'bag'
                        : (
                            $first->unitName ?? 'qty'
                        ),

                    'salePrice' => $salePrice,

                    'lineAmount' => $this->amount(
                        $displayQuantity * $salePrice
                    ),

                    'batchNo' => $first->batchNo ?? null,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Chicks products normalize.
     */
    private function normalizeChicksProducts(
        Collection $rows
    ): array {
        return $rows
            ->groupBy(function ($row) {
                return implode('|', [
                    $row->productId ?? 0,
                    $row->salePrice ?? 0,
                    $row->batchNo ?? '',
                ]);
            })
            ->map(function (Collection $items) {
                $first = $items->first();

                $quantity = $items->sum(
                    fn ($item) => (float) (
                        $item->saleQty ?? 0
                    )
                );

                $salePrice = $this->amount(
                    $first->salePrice ?? 0
                );

                return [
                    'productId' => $first->productId,

                    'productName' =>
                        $first->shortName
                        ?: $first->productName,

                    'quantity' => round(
                        $quantity,
                        2
                    ),

                    'quantityLabel' => 'pcs',

                    'salePrice' => $salePrice,

                    'lineAmount' => $this->amount(
                        $quantity * $salePrice
                    ),

                    'batchNo' => $first->batchNo ?? null,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Egg products normalize.
     */
    private function normalizeEggProducts(
        mixed $details
    ): array {
        if (
            $details
            instanceof \Illuminate\Http\JsonResponse
        ) {
            $details = $details->getData(true);
        }

        if ($details instanceof Collection) {
            $payload = $details->all();
        } elseif (is_object($details)) {
            $payload = json_decode(
                json_encode($details),
                true
            );
        } else {
            $payload = $details;
        }

        $rows = $this->extractEggProductRows(
            $payload
        );

        return collect($rows)
            ->map(function ($row) {
                if (is_object($row)) {
                    $row = json_decode(
                        json_encode($row),
                        true
                    );
                }

                if (!is_array($row)) {
                    return null;
                }

                $productId = data_get(
                    $row,
                    'productId',
                    data_get(
                        $row,
                        'pId',
                        data_get(
                            $row,
                            'product_id'
                        )
                    )
                );

                $productName = data_get(
                    $row,
                    'productName',
                    data_get(
                        $row,
                        'shortName',
                        data_get(
                            $row,
                            'product_name',
                            data_get(
                                $row,
                                'productname',
                                data_get(
                                    $row,
                                    'name',
                                    'Egg Product'
                                )
                            )
                        )
                    )
                );

                $quantity = (float) data_get(
                    $row,
                    'qty',
                    data_get(
                        $row,
                        'saleQty',
                        data_get(
                            $row,
                            'quantity',
                            data_get(
                                $row,
                                'salesQty',
                                0
                            )
                        )
                    )
                );

                $salePrice = $this->amount(
                    data_get(
                        $row,
                        'salePrice',
                        data_get(
                            $row,
                            'salesPrice',
                            data_get(
                                $row,
                                'unitPrice',
                                data_get(
                                    $row,
                                    'price',
                                    0
                                )
                            )
                        )
                    )
                );

                $lineAmount = $this->amount(
                    data_get(
                        $row,
                        'lineAmount',
                        data_get(
                            $row,
                            'totalPrice',
                            data_get(
                                $row,
                                'totalAmount',
                                data_get(
                                    $row,
                                    'amount',
                                    $quantity * $salePrice
                                )
                            )
                        )
                    )
                );

                $unitName = data_get(
                    $row,
                    'unitName',
                    data_get(
                        $row,
                        'unit',
                        data_get(
                            $row,
                            'unit_name',
                            'pcs'
                        )
                    )
                );

                return [
                    'productId' => $productId,
                    'productName' => $productName,
                    'quantity' => round(
                        $quantity,
                        2
                    ),
                    'quantityLabel' => $unitName,
                    'salePrice' => $salePrice,
                    'lineAmount' => $lineAmount,
                    'batchNo' => data_get(
                        $row,
                        'batchNo',
                        data_get(
                            $row,
                            'batch_no'
                        )
                    ),
                ];
            })
            ->filter()
            ->values()
            ->all();
    }

    private function extractEggProductRows(
        mixed $payload
    ): array {
        if ($payload instanceof Collection) {
            $payload = $payload->all();
        }

        if (is_object($payload)) {
            $payload = json_decode(
                json_encode($payload),
                true
            );
        }

        if (!is_array($payload)) {
            return [];
        }

        /*
        |--------------------------------------------------------------------------
        | Common wrapper keys
        |--------------------------------------------------------------------------
        */
        foreach (
            [
                'salesOrderDetails',
                'sales_order_details',
                'sale_order_details',
                'products',
                'details',
                'orderDetails',
                'saleDetails',
            ] as $key
        ) {
            if (
                isset($payload[$key])
                && is_array($payload[$key])
            ) {
                return $payload[$key];
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Nested data wrapper
        |--------------------------------------------------------------------------
        */
        if (
            isset($payload['data'])
            && is_array($payload['data'])
        ) {
            return $this->extractEggProductRows(
                $payload['data']
            );
        }


        if (array_is_list($payload)) {
            return $payload;
        }

        return [];
    }


    /**
     * Ledger transaction normalize.
     */
    private function normalizeTransaction(
        object $transaction,
        array $productMap,
        ?string $forcedModule = null
    ): array {
        $voucherNo = trim(
            (string) ($transaction->voucherNo ?? '')
        );

        $voucherType = trim(
            (string) ($transaction->voucherType ?? '')
        );

        $module = $this->detectModule(
            transaction: $transaction,
            forcedModule: $forcedModule
        );

        $type = $this->detectEntryType(
            $voucherType
        );

        $debit = $this->amount(
            $transaction->debit ?? 0
        );

        $credit = $this->amount(
            $transaction->credit ?? 0
        );

        $amount = $debit > 0
            ? $debit
            : $credit;

        $products = $productMap[
            "{$module}|{$voucherNo}"
        ] ?? [];

        $productText = $this->makeProductText(
            $products
        );

        $date = !empty($transaction->voucherDate)
            ? Carbon::parse(
                $transaction->voucherDate
            )->toDateString()
            : null;

        return [
            'id' => $transaction->id,
            'date' => $date,

            'formattedDate' => $date
                ? Carbon::parse($date)
                    ->format('d M, Y')
                : null,

            'time' => $this->extractTime(
                $transaction
            ),

            'module' => $module,
            'type' => $type,

            'title' => $this->makeTitle(
                $module,
                $type
            ),

            'voucherNo' => $voucherNo,
            'voucherType' => $voucherType,

            'companyName' =>
                $transaction->nameEn ?? null,

            'debit' => $debit,
            'credit' => $credit,
            'amount' => $amount,

            'direction' => $debit > 0
                ? 'debit'
                : (
                    $credit > 0
                        ? 'credit'
                        : 'none'
                ),

            'note' => $transaction->note ?? null,

            'productText' => $productText,
            'products' => $products,

            'description' => $this->makeDescription(
                module: $module,
                type: $type,
                amount: $amount,
                note: $transaction->note ?? null,
                productText: $productText
            ),
        ];
    }

    /**
     * Module-wise running balance.
     */
    private function addRunningBalance(
        Collection $rows,
        float $previousBalance
    ): Collection {
        $runningBalance = $previousBalance;

        return $rows
            ->sortBy(function ($row) {
                return sprintf(
                    '%s-%012d',
                    $row['date'] ?? '',
                    (int) ($row['id'] ?? 0)
                );
            })
            ->map(function ($row) use (&$runningBalance) {
                $beforeBalance = $runningBalance;

                $runningBalance = $this->amount(
                    $runningBalance
                    + (float) ($row['debit'] ?? 0)
                    - (float) ($row['credit'] ?? 0)
                );

                $row['beforeBalance'] =
                    $beforeBalance;

                $row['balance'] =
                    $runningBalance;

                return $row;
            })
            ->values();
    }

    /**
     * Date-wise grouping.
     */
    private function makeDateWiseData(
        Collection $rows
    ): array {
        if ($rows->isEmpty()) {
            return [];
        }

        return $rows
            ->groupBy('date')
            ->map(function (
                Collection $items,
                string $date
            ) {
                $items = $items
                    ->sortBy('id')
                    ->values();

                $first = $items->first();
                $last = $items->last();

                return [
                    'date' => $date,

                    'formattedDate' => Carbon::parse(
                        $date
                    )->format('d M, Y'),

                    'summary' => [
                        'openingBalance' => $this->amount(
                            $first['beforeBalance'] ?? 0
                        ),

                        'totalDebit' => $this->amount(
                            $items->sum(
                                fn ($row) => (float) (
                                    $row['debit'] ?? 0
                                )
                            )
                        ),

                        'totalCredit' => $this->amount(
                            $items->sum(
                                fn ($row) => (float) (
                                    $row['credit'] ?? 0
                                )
                            )
                        ),

                        'closingBalance' => $this->amount(
                            $last['balance'] ?? 0
                        ),

                        'transactionCount' =>
                            $items->count(),
                    ],

                    'entries' => $items->all(),
                ];
            })
            /*
            |--------------------------------------------------------------------------
            | Latest date first
            |--------------------------------------------------------------------------
            */
            ->sortByDesc('date')
            ->values()
            ->all();
    }

    /**
     * Feed/Chicks module detection.
     */
    private function detectModule(
        object $transaction,
        ?string $forcedModule = null
    ): string {

        if (
            in_array(
                $forcedModule,
                [
                    'feed',
                    'chicks',
                    'egg',
                    'fertilizer',
                    'live_bird',
                    'cull_bird',
                ],
                true
            )
        ) {
            return $forcedModule;
        }

        $companyId = (int) (
            $transaction->companyId ?? 0
        );

        $voucherType = strtolower(
            (string) (
                $transaction->voucherType ?? ''
            )
        );

        $voucherNo = strtolower(
            (string) (
                $transaction->voucherNo ?? ''
            )
        );

        /*
        |--------------------------------------------------------------------------
        | Cull Bird
        |--------------------------------------------------------------------------
        */
        if (
            str_contains($voucherType, 'cullbird')
            || str_contains($voucherType, 'cull bird')
            || str_contains($voucherNo, 'cull')
        ) {
            return 'cull_bird';
        }

        /*
        |--------------------------------------------------------------------------
        | Live Bird
        |--------------------------------------------------------------------------
        */
        if (
            str_contains($voucherType, 'livebird')
            || str_contains($voucherType, 'live bird')
            || str_contains($voucherType, 'lbsales')
            || str_contains($voucherType, 'lb sales')
            || str_starts_with($voucherNo, 'lfo')
            || str_starts_with($voucherNo, 'lb')
        ) {
            return 'live_bird';
        }

        /*
        |--------------------------------------------------------------------------
        | Fertilizer / Demo Fertilizer
        |--------------------------------------------------------------------------
        */
        if (
            $companyId === self::FERTILIZER_COMPANY_ID
            || str_contains($voucherType, 'fertilizer')
        ) {
            return 'fertilizer';
        }

        /*
        |--------------------------------------------------------------------------
        | Egg / Fair Farms
        |--------------------------------------------------------------------------
        */
        if (
            $companyId === self::EGG_COMPANY_ID
            || str_contains($voucherType, 'egg')
            || str_starts_with($voucherNo, 'eso')
        ) {
            return 'egg';
        }

        if (
            $companyId === self::CHICKS_COMPANY_ID
            || str_contains($voucherType, 'chicks')
        ) {
            return 'chicks';
        }

        return 'feed';
    }

    /**
     * Order, payment, journal, return.
     */
    private function detectEntryType(
        string $voucherType
    ): string {
        $type = strtolower(
            trim($voucherType)
        );

        if (
            str_contains($type, 'paymentreceive')
        ) {
            return 'payment';
        }

        if (
            str_contains($type, 'journal')
        ) {
            return 'journal';
        }

        if (
            str_contains($type, 'return')
        ) {
            return 'return';
        }

        if (
            str_contains($type, 'salesorder')
            || str_contains($type, 'salesdelivery')
        ) {
            return 'order';
        }

        return 'other';
    }

    /**
     * Human-readable title.
     */
    private function makeTitle(
        string $module,
        string $type
    ): string {
        $moduleName = match ($module) {
            'chicks' => 'Chicks',
            'egg' => 'Egg',
            'fertilizer' => 'Fertilizer',
            'live_bird' => 'Live Bird',
            'cull_bird' => 'Cull Bird',
            default => 'Feed',
        };

        return match ($type) {
            'order' =>
                "{$moduleName} Order",

            'payment' =>
                "{$moduleName} Payment Received",

            'journal' =>
                'Journal Entry',

            'return' =>
                "{$moduleName} Sales Return",

            default =>
                "{$moduleName} Transaction",
        };
    }

    /**
     * Product short description.
     */
    private function makeProductText(
        array $products
    ): ?string {
        if (empty($products)) {
            return null;
        }

        return collect($products)
            ->map(function ($product) {
                $quantityText = $product['quantityText']
                    ?? sprintf(
                        '%s %s',
                        $product['quantity'] ?? 0,
                        $product['quantityLabel'] ?? ''
                    );

                return sprintf(
                    '%s - %s',
                    $product['productName']
                        ?? 'Product',
                    trim($quantityText)
                );
            })
            ->implode(', ');
    }

    /**
     * Timeline description.
     */
    private function makeDescription(
        string $module,
        string $type,
        float $amount,
        ?string $note,
        ?string $productText
    ): string {
        $moduleName = match ($module) {
            'chicks' => 'Chicks',
            'egg' => 'Egg',
            'fertilizer' => 'Fertilizer',
            'live_bird' => 'Live Bird',
            'cull_bird' => 'Cull Bird',
            default => 'Feed',
        };

        $formattedAmount = number_format(
            $amount,
            2
        );

        if ($type === 'order') {
            $description =
                "{$moduleName} order amount ৳{$formattedAmount}.";

            if ($productText) {
                $description .= " {$productText}.";
            }

            return $description;
        }

        if ($type === 'payment') {
            return "{$moduleName} payment received ৳{$formattedAmount}.";
        }

        if ($type === 'journal') {
            return $note
                ? "{$note}. Amount ৳{$formattedAmount}."
                : "Journal entry amount ৳{$formattedAmount}.";
        }

        if ($type === 'return') {
            return "{$moduleName} sales return amount ৳{$formattedAmount}.";
        }

        return $note
            ?: "{$moduleName} transaction amount ৳{$formattedAmount}.";
    }

    /**
     * Transaction time.
     */
    private function extractTime(
        object $transaction
    ): ?string {
        $dateTime = $transaction->created_at
            ?? $transaction->updated_at
            ?? null;

        if (!$dateTime) {
            return null;
        }

        try {
            return Carbon::parse(
                $dateTime
            )->format('h:i:s A');
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Live Bird / Cull Bird type check.
     */
    private function isBirdType(
        string $type
    ): bool {
        return in_array(
            $type,
            [
                'live_bird',
                'cull_bird',
            ],
            true
        );
    }

    private function applyBirdCategoryFilter(
        $query,
        string $type,
        string $tableAlias = 'orders'
    ): void {
        $categoryId = $type === 'cull_bird'
            ? self::CULL_BIRD_CATEGORY_ID
            : self::LIVE_BIRD_CATEGORY_ID;

        $query->whereRaw(
            'COALESCE('
            . $tableAlias
            . '."saleCategoryId", 2) = ?',
            [$categoryId]
        );
    }

    /**
     * Balance type.
     */
    private function resolveBalanceType(
        float $balance
    ): string {
        if ($balance > 0) {
            return 'outstanding';
        }

        if ($balance < 0) {
            return 'advance';
        }

        return 'settled';
    }

    /**
     * Amount normalize.
     */
    private function amount(
        mixed $value
    ): float {
        return round(
            (float) ($value ?? 0),
            2
        );
    }
}