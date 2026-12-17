<?php

namespace App\Services\Accounts;

use Carbon\Carbon;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class BalanceSheetService
{
    /*
    |--------------------------------------------------------------------------
       transaction table mapping
    |--------------------------------------------------------------------------
    */

    private const TRANSACTION_DATE_COLUMN = 'voucherDate';

    private const TRANSACTION_LEDGER_COLUMN = 'chartOfHeadId';

    private const TRANSACTION_COMPANY_COLUMN = 'companyId';

    private const APPROVED_STATUS = 1;

    /**
     * Generate Balance Sheet.
     */
    public function generate(array $filters): array
    {
        $fromDate = Carbon::parse(
            $filters['from_date']
        )->toDateString();

        $toDate = Carbon::parse(
            $filters['to_date']
        )->toDateString();

        /*
        |--------------------------------------------------------------------------
        | All ledger balances
        |--------------------------------------------------------------------------
        */

        $ledgerBalances = $this->getLedgerBalances(
            filters: $filters,
            fromDate: $fromDate,
            toDate: $toDate
        );

        /*
        |--------------------------------------------------------------------------
        | Separate ledgers by accounting class
        |--------------------------------------------------------------------------
        */

        $assetLedgers = $ledgerBalances
            ->where('section', 'assets')
            ->values();

        $liabilityLedgers = $ledgerBalances
            ->where('section', 'liabilities')
            ->values();

        $equityLedgers = $ledgerBalances
            ->where('section', 'equity')
            ->values();

        $revenueLedgers = $ledgerBalances
            ->where('section', 'revenue')
            ->values();

        $expenseLedgers = $ledgerBalances
            ->where('section', 'expense')
            ->values();

        $unclassifiedLedgers = $ledgerBalances
            ->where('section', 'unclassified')
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Profit calculations
        |--------------------------------------------------------------------------
        */

        $currentPeriodRevenue = $this->roundMoney(
            $revenueLedgers->sum('during_period')
        );

        $currentPeriodExpense = $this->roundMoney(
            $expenseLedgers->sum('during_period')
        );

        $currentPeriodNetIncome = $this->roundMoney(
            $currentPeriodRevenue
            - $currentPeriodExpense
        );

        /*
        |--------------------------------------------------------------------------
        | Before From Date accumulated profit
        |--------------------------------------------------------------------------
        */

        $priorRevenue = $this->roundMoney(
            $revenueLedgers->sum('opening')
        );

        $priorExpense = $this->roundMoney(
            $expenseLedgers->sum('opening')
        );

        $priorProfit = $this->roundMoney(
            $priorRevenue - $priorExpense
        );

        /*
        |--------------------------------------------------------------------------
        | Build Assets
        |--------------------------------------------------------------------------
        */

        $assetRows = $this->buildSectionRows(
            $assetLedgers
        );

        /*
        |--------------------------------------------------------------------------
        | Build Liabilities
        |--------------------------------------------------------------------------
        */

        $liabilityRows = $this->buildSectionRows(
            $liabilityLedgers
        );

        /*
        |--------------------------------------------------------------------------
        | Build Owner's Equity
        |--------------------------------------------------------------------------
        */

        $equityRows = $this->buildSectionRows(
            $equityLedgers
        );

        $equityRows = $this->appendEquityAdjustments(
            rows: $equityRows,
            priorProfit: (
                $filters['include_prior_profit'] ?? true
            ) ? $priorProfit : 0,
            currentNetIncome: $currentPeriodNetIncome,
            includeZero: $filters['include_zero'] ?? false
        );

        /*
        |--------------------------------------------------------------------------
        | Remove zero rows
        |--------------------------------------------------------------------------
        */

        if (!($filters['include_zero'] ?? false)) {
            $assetRows = $this->removeZeroRows(
                $assetRows
            );

            $liabilityRows = $this->removeZeroRows(
                $liabilityRows
            );

            $equityRows = $this->removeZeroRows(
                $equityRows
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Section response
        |--------------------------------------------------------------------------
        */

        $assets = $this->makeSection(
            key: 'assets',
            title: 'Assets',
            rows: $assetRows
        );

        $liabilities = $this->makeSection(
            key: 'liabilities',
            title: 'Liabilities',
            rows: $liabilityRows
        );

        $equity = $this->makeSection(
            key: 'equity',
            title: "Owner's Equity",
            rows: $equityRows
        );

        /*
        |--------------------------------------------------------------------------
        | Balance Sheet equation
        |--------------------------------------------------------------------------
        */

        $totalAssetsOpening = $assets['total']['opening'];
        $totalAssetsDuring = $assets['total']['during_period'];
        $totalAssetsClosing = $assets['total']['closing'];

        $totalLiabilityEquityOpening = $this->roundMoney(
            $liabilities['total']['opening']
            + $equity['total']['opening']
        );

        $totalLiabilityEquityDuring = $this->roundMoney(
            $liabilities['total']['during_period']
            + $equity['total']['during_period']
        );

        $totalLiabilityEquityClosing = $this->roundMoney(
            $liabilities['total']['closing']
            + $equity['total']['closing']
        );

        $openingDifference = $this->roundMoney(
            $totalAssetsOpening
            - $totalLiabilityEquityOpening
        );

        $duringDifference = $this->roundMoney(
            $totalAssetsDuring
            - $totalLiabilityEquityDuring
        );

        $closingDifference = $this->roundMoney(
            $totalAssetsClosing
            - $totalLiabilityEquityClosing
        );

        $isBalanced = (
            abs($closingDifference) < 0.005
        );

        /*
        |--------------------------------------------------------------------------
        | Financial ratios
        |--------------------------------------------------------------------------
        */

        $ratios = $this->makeFinancialRatios(
            ledgerBalances: $ledgerBalances,
            totalLiabilities: $liabilities['total']['closing'],
            totalEquity: $equity['total']['closing']
        );

        return [
            'report' => [
                'title' => 'Balance Sheet',

                'from_date' => $fromDate,

                'to_date' => $toDate,

                'company_id' =>
                    $filters['company_id'] ?? null,

                'sector_id' =>
                    $filters['sector_id'] ?? null,

                'currency' => 'BDT',

                'currency_symbol' => '৳',

                'decimal_places' => 2,

                'negative_format' =>
                    'parentheses',
            ],

            'assets' => $assets,

            'liabilities' => $liabilities,

            'equity' => $equity,

            'profit_summary' => [
                'prior_period_revenue' =>
                    $priorRevenue,

                'prior_period_expense' =>
                    $priorExpense,

                'prior_profit_or_loss' =>
                    $priorProfit,

                'current_period_revenue' =>
                    $currentPeriodRevenue,

                'current_period_expense' =>
                    $currentPeriodExpense,

                'current_period_net_income' =>
                    $currentPeriodNetIncome,
            ],

            'summary' => [
                'total_assets' => [
                    'opening' =>
                        $totalAssetsOpening,

                    'during_period' =>
                        $totalAssetsDuring,

                    'closing' =>
                        $totalAssetsClosing,
                ],

                'total_liabilities' =>
                    $liabilities['total'],

                'total_equity' =>
                    $equity['total'],

                'total_liabilities_and_equity' => [
                    'opening' =>
                        $totalLiabilityEquityOpening,

                    'during_period' =>
                        $totalLiabilityEquityDuring,

                    'closing' =>
                        $totalLiabilityEquityClosing,
                ],

                'difference' => [
                    'opening' =>
                        $openingDifference,

                    'during_period' =>
                        $duringDifference,

                    'closing' =>
                        $closingDifference,
                ],

                'is_balanced' => $isBalanced,

                'status_message' => $isBalanced
                    ? 'Balance Sheet is balanced.'
                    : 'Balance Sheet is out of balance — check entries.',
            ],

            'ratios' => $ratios,

            'diagnostics' => [
                'unclassified_ledger_count' =>
                    $unclassifiedLedgers->count(),

                'unclassified_ledgers' =>
                    $unclassifiedLedgers
                        ->take(100)
                        ->map(function ($ledger) {
                            return [
                                'id' => $ledger->id,
                                'code' => $ledger->code,
                                'name' => $ledger->name,
                                'class_name' =>
                                    $ledger->class_name,
                                'group_name' =>
                                    $ledger->group_name,
                                'sub_group_name' =>
                                    $ledger->sub_group_name,
                                'closing' =>
                                    $ledger->closing,
                            ];
                        })
                        ->values()
                        ->all(),
            ],
        ];
    }

    /**
     * Calculate every ledger balance.
     */
    private function getLedgerBalances(
        array $filters,
        string $fromDate,
        string $toDate
    ): Collection {
        /*
        |--------------------------------------------------------------------------
        | Master chart of accounts
        |--------------------------------------------------------------------------
        */

        $ledgerQuery = DB::table(
            'chartof_account_view as ledger'
        )
            ->select([
                'ledger.id',
                'ledger.code',
                'ledger.name',
                'ledger.opening_balance',

                'ledger.classId as class_id',
                'ledger.groupId as group_id',
                'ledger.subGroupId as sub_group_id',

                'ledger.className as class_name',
                'ledger.groupName as group_name',
                'ledger.subGroupName as sub_group_name',
            ]);

        /*
        |--------------------------------------------------------------------------
        | Optional opening DR/CR column
        |--------------------------------------------------------------------------
        */

        $openingTypeColumn = $this->detectColumn(
            'account_ledger_name',
            [
                'opening_balance_type',
                'openingBalanceType',
                'opening_balance_dr_cr',
                'openingBalanceDrCr',
                'dr_cr',
            ]
        );

        if ($openingTypeColumn) {
            $ledgerQuery->addSelect(
                'ledger.' . $openingTypeColumn
                . ' as opening_balance_type'
            );
        } else {
            $ledgerQuery->selectRaw(
                'NULL AS opening_balance_type'
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Ignore deleted ledger
        |--------------------------------------------------------------------------
        */

        if (
            Schema::hasColumn(
                'account_ledger_name',
                'deleted_at'
            )
        ) {
            $ledgerQuery->whereNull(
                'ledger.deleted_at'
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Active ledger filter
        |--------------------------------------------------------------------------
        */

        if (
            Schema::hasColumn(
                'account_ledger_name',
                'is_active'
            )
        ) {
            $ledgerQuery->where(function (
                Builder $query
            ) {
                $query
                    ->whereNull('ledger.is_active')
                    ->orWhere(
                        'ledger.is_active',
                        true
                    );
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Company-wise ledger filter
        |--------------------------------------------------------------------------
        */

        $ledgerCompanyColumn = $this->detectColumn(
            'account_ledger_name',
            [
                'companyId',
                'company_id',
            ]
        );

        if (
            !empty($filters['company_id'])
            && $ledgerCompanyColumn
        ) {
            $ledgerQuery->where(
                'ledger.' . $ledgerCompanyColumn,
                (int) $filters['company_id']
            );
        }

        $ledgers = $ledgerQuery
            ->orderBy('ledger.classId')
            ->orderBy('ledger.groupId')
            ->orderBy('ledger.subGroupId')
            ->orderBy('ledger.code')
            ->orderBy('ledger.name')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | Transactions before From Date
        |--------------------------------------------------------------------------
        */

        $previousTransactions =
            $this->aggregateTransactions(
                filters: $filters,
                dateCallback: function (
                    Builder $query
                ) use ($fromDate) {
                    $query->whereDate(
                        'transaction.'
                        . self::TRANSACTION_DATE_COLUMN,
                        '<',
                        $fromDate
                    );
                }
            );

        /*
        |--------------------------------------------------------------------------
        | Transactions during selected period
        |--------------------------------------------------------------------------
        */

        $periodTransactions =
            $this->aggregateTransactions(
                filters: $filters,
                dateCallback: function (
                    Builder $query
                ) use (
                    $fromDate,
                    $toDate
                ) {
                    $query
                        ->whereDate(
                            'transaction.'
                            . self::TRANSACTION_DATE_COLUMN,
                            '>=',
                            $fromDate
                        )
                        ->whereDate(
                            'transaction.'
                            . self::TRANSACTION_DATE_COLUMN,
                            '<=',
                            $toDate
                        );
                }
            );

        return $ledgers
            ->map(function ($ledger) use (
                $previousTransactions,
                $periodTransactions
            ) {
                $ledgerId = (int) $ledger->id;

                $previous =
                    $previousTransactions->get(
                        $ledgerId
                    );

                $period =
                    $periodTransactions->get(
                        $ledgerId
                    );

                $section = $this->classifySection(
                    className:
                        $ledger->class_name,

                    groupName:
                        $ledger->group_name,

                    subGroupName:
                        $ledger->sub_group_name,

                    ledgerName:
                        $ledger->name
                );

                /*
                |--------------------------------------------------------------------------
                | Opening balance raw signed value
                |--------------------------------------------------------------------------
                |
                | Debit  = positive
                | Credit = negative
                |
                */

                $masterOpeningRaw =
                    $this->resolveOpeningBalance(
                        amount:
                            $ledger->opening_balance,

                        type:
                            $ledger
                                ->opening_balance_type
                                ?? null
                    );

                $previousDebit = (float) (
                    $previous->debit ?? 0
                );

                $previousCredit = (float) (
                    $previous->credit ?? 0
                );

                $periodDebit = (float) (
                    $period->debit ?? 0
                );

                $periodCredit = (float) (
                    $period->credit ?? 0
                );

                /*
                |--------------------------------------------------------------------------
                | Raw accounting balance
                |--------------------------------------------------------------------------
                */

                $openingRaw =
                    $masterOpeningRaw
                    + $previousDebit
                    - $previousCredit;

                $duringRaw =
                    $periodDebit
                    - $periodCredit;

                $closingRaw =
                    $openingRaw
                    + $duringRaw;

                /*
                |--------------------------------------------------------------------------
                | Presentation multiplier
                |--------------------------------------------------------------------------
                |
                | Assets/Expense:
                |     Debit - Credit
                |
                | Liability/Equity/Revenue:
                |     Credit - Debit
                |
                */

                $multiplier =
                    $this->presentationMultiplier(
                        $section
                    );

                return (object) [
                    'id' => $ledgerId,

                    'code' => $ledger->code,

                    'name' => $ledger->name,

                    'class_id' => (int) (
                        $ledger->class_id ?? 0
                    ),

                    'class_name' =>
                        $ledger->class_name,

                    'group_id' => (int) (
                        $ledger->group_id ?? 0
                    ),

                    'group_name' =>
                        $ledger->group_name
                        ?: 'Unclassified Group',

                    'sub_group_id' => (int) (
                        $ledger->sub_group_id ?? 0
                    ),

                    'sub_group_name' =>
                        $ledger->sub_group_name
                        ?: null,

                    'section' => $section,

                    'opening' =>
                        $this->roundMoney(
                            $openingRaw
                            * $multiplier
                        ),

                    'period_debit' =>
                        $this->roundMoney(
                            $periodDebit
                        ),

                    'period_credit' =>
                        $this->roundMoney(
                            $periodCredit
                        ),

                    'during_period' =>
                        $this->roundMoney(
                            $duringRaw
                            * $multiplier
                        ),

                    'closing' =>
                        $this->roundMoney(
                            $closingRaw
                            * $multiplier
                        ),
                ];
            })
            ->values();
    }

    /**
     * Transaction aggregate by ledger.
     */
    private function aggregateTransactions(
        array $filters,
        callable $dateCallback
    ): Collection {
        $ledgerColumn =
            self::TRANSACTION_LEDGER_COLUMN;

        $query = DB::table(
            'transactions as transaction'
        )
            ->selectRaw(
                'transaction."'
                . $ledgerColumn
                . '" AS ledger_id'
            )

            ->selectRaw(
                'COALESCE(
                    SUM(transaction.debit),
                    0
                ) AS debit'
            )

            ->selectRaw(
                'COALESCE(
                    SUM(transaction.credit),
                    0
                ) AS credit'
            )

            ->whereNull(
                'transaction.deleted_at'
            )

            ->where(
                'transaction.status',
                self::APPROVED_STATUS
            );

        /*
        |--------------------------------------------------------------------------
        | Company filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['company_id'])) {
            $query->where(
                'transaction.'
                . self::TRANSACTION_COMPANY_COLUMN,
                (int) $filters['company_id']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Optional sector filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['sector_id'])) {
            $sectorColumn = $this->detectColumn(
                'transactions',
                [
                    'sectorId',
                    'sector_id',
                ]
            );

            if ($sectorColumn) {
                $query->where(
                    'transaction.' . $sectorColumn,
                    (int) $filters['sector_id']
                );
            }
        }

        $dateCallback($query);

        return $query
            ->groupBy(
                'transaction.'
                . self::TRANSACTION_LEDGER_COLUMN
            )
            ->get()
            ->keyBy(
                fn ($row) =>
                    (int) $row->ledger_id
            );
    }

    /**
     * Detect an existing table column.
     */
    private function detectColumn(
        string $table,
        array $columns
    ): ?string {
        foreach ($columns as $column) {
            if (
                Schema::hasColumn(
                    $table,
                    $column
                )
            ) {
                return $column;
            }
        }

        return null;
    }

    /**
     * Convert opening balance into raw signed balance.
     *
     * Debit  = positive
     * Credit = negative
     */
    private function resolveOpeningBalance(
        mixed $amount,
        mixed $type
    ): float {
        $amount = (float) ($amount ?? 0);

        $type = strtolower(
            trim((string) ($type ?? ''))
        );

        if (
            in_array(
                $type,
                [
                    'cr',
                    'credit',
                    'c',
                ],
                true
            )
        ) {
            return -abs($amount);
        }

        if (
            in_array(
                $type,
                [
                    'dr',
                    'debit',
                    'd',
                ],
                true
            )
        ) {
            return abs($amount);
        }

        /*
        |--------------------------------------------------------------------------
        | No DR/CR column
        |--------------------------------------------------------------------------
        */

        return $amount;
    }

    /**
     * Classify account.
     */
    private function classifySection(
        mixed $className,
        mixed $groupName,
        mixed $subGroupName,
        mixed $ledgerName
    ): string {
        $classText = strtolower(
            trim((string) $className)
        );

        /*
        |--------------------------------------------------------------------------
        | First priority: account class
        |--------------------------------------------------------------------------
        */

        if (
            $this->containsAny(
                $classText,
                ['liabil']
            )
        ) {
            return 'liabilities';
        }

        if (
            $this->containsAny(
                $classText,
                [
                    'equity',
                    'capital',
                    'owner',
                ]
            )
        ) {
            return 'equity';
        }

        if (
            $this->containsAny(
                $classText,
                [
                    'revenue',
                    'income',
                    'sales',
                ]
            )
        ) {
            return 'revenue';
        }

        if (
            $this->containsAny(
                $classText,
                [
                    'expense',
                    'cost',
                    'cogs',
                    'expenditure',
                ]
            )
        ) {
            return 'expense';
        }

        if (
            $this->containsAny(
                $classText,
                ['asset']
            )
        ) {
            return 'assets';
        }

        /*
        |--------------------------------------------------------------------------
        | Fallback: group/subgroup/ledger name
        |--------------------------------------------------------------------------
        */

        $fullText = strtolower(
            implode(' ', [
                (string) $className,
                (string) $groupName,
                (string) $subGroupName,
                (string) $ledgerName,
            ])
        );

        if (
            $this->containsAny(
                $fullText,
                ['liabil', 'payable', 'loan']
            )
        ) {
            return 'liabilities';
        }

        if (
            $this->containsAny(
                $fullText,
                [
                    'equity',
                    'capital',
                    'retained earning',
                    'drawing',
                    'owner',
                ]
            )
        ) {
            return 'equity';
        }

        if (
            $this->containsAny(
                $fullText,
                [
                    'revenue',
                    'income',
                    'sales',
                ]
            )
        ) {
            return 'revenue';
        }

        if (
            $this->containsAny(
                $fullText,
                [
                    'expense',
                    'cost',
                    'purchase',
                    'cogs',
                ]
            )
        ) {
            return 'expense';
        }

        if (
            $this->containsAny(
                $fullText,
                [
                    'asset',
                    'cash',
                    'bank',
                    'receivable',
                    'inventory',
                    'stock',
                ]
            )
        ) {
            return 'assets';
        }

        return 'unclassified';
    }

    /**
     * Presentation direction.
     */
    private function presentationMultiplier(
        string $section
    ): int {
        return in_array(
            $section,
            [
                'liabilities',
                'equity',
                'revenue',
            ],
            true
        )
            ? -1
            : 1;
    }

    /**
     * Build account tree:
     *
     * Group
     *   Sub Group
     *     Ledger
     */
    private function buildSectionRows(
        Collection $ledgers
    ): Collection {
        $rows = collect();

        $groups = $ledgers
            ->groupBy(function ($ledger) {
                return (
                    $ledger->group_id
                    . '|'
                    . $ledger->group_name
                );
            });

        foreach ($groups as $groupLedgers) {
            $firstGroupLedger =
                $groupLedgers->first();

            $groupName =
                $firstGroupLedger->group_name
                ?: 'Unclassified Group';

            $groupChildren = collect();

            $subGroups = $groupLedgers
                ->groupBy(function ($ledger) {
                    return (
                        $ledger->sub_group_id
                        . '|'
                        . (
                            $ledger->sub_group_name
                            ?: ''
                        )
                    );
                });

            foreach ($subGroups as $subGroupLedgers) {
                $firstSubGroupLedger =
                    $subGroupLedgers->first();

                $subGroupName =
                    trim(
                        (string)
                        $firstSubGroupLedger
                            ->sub_group_name
                    );

                $hasSeparateSubGroup = (
                    $subGroupName !== ''
                    && strtolower($subGroupName)
                        !== strtolower($groupName)
                );

                if ($hasSeparateSubGroup) {
                    $ledgerNodes =
                        $subGroupLedgers
                            ->sortBy(function (
                                $ledger
                            ) {
                                return (
                                    ($ledger->code ?? '')
                                    . '-'
                                    . ($ledger->name ?? '')
                                );
                            })
                            ->map(
                                fn ($ledger) =>
                                    $this->makeLedgerNode(
                                        $ledger,
                                        2
                                    )
                            )
                            ->values();

                    $groupChildren->push(
                        $this->makeGroupNode(
                            id:
                                'sub-group-'
                                . $firstSubGroupLedger
                                    ->sub_group_id,

                            referenceId:
                                $firstSubGroupLedger
                                    ->sub_group_id,

                            type: 'sub_group',

                            name: $subGroupName,

                            level: 1,

                            children: $ledgerNodes
                        )
                    );
                } else {
                    $ledgerNodes =
                        $subGroupLedgers
                            ->sortBy(function (
                                $ledger
                            ) {
                                return (
                                    ($ledger->code ?? '')
                                    . '-'
                                    . ($ledger->name ?? '')
                                );
                            })
                            ->map(
                                fn ($ledger) =>
                                    $this->makeLedgerNode(
                                        $ledger,
                                        1
                                    )
                            );

                    $groupChildren =
                        $groupChildren->concat(
                            $ledgerNodes
                        );
                }
            }

            $rows->push(
                $this->makeGroupNode(
                    id:
                        'group-'
                        . $firstGroupLedger
                            ->group_id,

                    referenceId:
                        $firstGroupLedger
                            ->group_id,

                    type: 'group',

                    name: $groupName,

                    level: 0,

                    children:
                        $groupChildren->values()
                )
            );
        }

        return $rows
            ->sortBy('name')
            ->values();
    }

    /**
     * Ledger response node.
     */
    private function makeLedgerNode(
        object $ledger,
        int $level
    ): array {
        return [
            'id' => 'ledger-' . $ledger->id,

            'reference_id' => $ledger->id,

            'type' => 'ledger',

            'code' => $ledger->code,

            'name' => $ledger->name,

            'label' => trim(
                (
                    $ledger->code
                        ? $ledger->code . ': '
                        : ''
                )
                . $ledger->name
            ),

            'level' => $level,

            'has_children' => false,

            'opening' => $ledger->opening,

            'period_debit' =>
                $ledger->period_debit,

            'period_credit' =>
                $ledger->period_credit,

            'during_period' =>
                $ledger->during_period,

            'closing' => $ledger->closing,

            'children' => [],
        ];
    }

    /**
     * Group response node.
     */
    private function makeGroupNode(
        string $id,
        mixed $referenceId,
        string $type,
        string $name,
        int $level,
        Collection $children
    ): array {
        return [
            'id' => $id,

            'reference_id' => $referenceId,

            'type' => $type,

            'code' => null,

            'name' => $name,

            'label' => $name,

            'level' => $level,

            'has_children' =>
                $children->isNotEmpty(),

            'opening' =>
                $this->roundMoney(
                    $children->sum('opening')
                ),

            'period_debit' =>
                $this->roundMoney(
                    $children->sum(
                        'period_debit'
                    )
                ),

            'period_credit' =>
                $this->roundMoney(
                    $children->sum(
                        'period_credit'
                    )
                ),

            'during_period' =>
                $this->roundMoney(
                    $children->sum(
                        'during_period'
                    )
                ),

            'closing' =>
                $this->roundMoney(
                    $children->sum('closing')
                ),

            'children' =>
                $children->values()->all(),
        ];
    }

    /**
     * Add retained profit and current net income to equity.
     */
    private function appendEquityAdjustments(
        Collection $rows,
        float $priorProfit,
        float $currentNetIncome,
        bool $includeZero
    ): Collection {
        $adjustments = collect();

        if (
            $includeZero
            || abs($priorProfit) >= 0.005
        ) {
            $adjustments->push(
                $this->makeSyntheticNode(
                    id:
                        'synthetic-prior-profit',

                    name:
                        'Accumulated Profit/Loss Before Period',

                    opening:
                        $priorProfit,

                    duringPeriod:
                        0,

                    closing:
                        $priorProfit,

                    level: 1
                )
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Current Net Income always useful on Balance Sheet
        |--------------------------------------------------------------------------
        */

        if (
            $includeZero
            || abs($currentNetIncome) >= 0.005
        ) {
            $adjustments->push(
                $this->makeSyntheticNode(
                    id:
                        'synthetic-current-net-income',

                    name:
                        'Net Income (Current Period)',

                    opening: 0,

                    duringPeriod:
                        $currentNetIncome,

                    closing:
                        $currentNetIncome,

                    level: 1
                )
            );
        }

        if ($adjustments->isEmpty()) {
            return $rows;
        }

        /*
        |--------------------------------------------------------------------------
        | Find Owner's Equity / Capital group
        |--------------------------------------------------------------------------
        */

        $targetIndex = null;

        foreach ($rows as $index => $row) {
            $name = strtolower(
                (string) ($row['name'] ?? '')
            );

            if (
                $this->containsAny(
                    $name,
                    [
                        'equity',
                        'capital',
                        'retained',
                        'owner',
                    ]
                )
            ) {
                $targetIndex = $index;
                break;
            }
        }

        /*
        |--------------------------------------------------------------------------
        | No equity group found
        |--------------------------------------------------------------------------
        */

        if ($targetIndex === null) {
            $rows->push(
                $this->makeGroupNode(
                    id: 'group-owner-equity',

                    referenceId: null,

                    type: 'group',

                    name: "Owner's Equity",

                    level: 0,

                    children: $adjustments
                )
            );

            return $rows->values();
        }

        /*
        |--------------------------------------------------------------------------
        | Append into existing equity group
        |--------------------------------------------------------------------------
        */

        $targetRow = $rows->get(
            $targetIndex
        );

        $children = collect(
            $targetRow['children'] ?? []
        );

        $children = $children->concat(
            $adjustments
        );

        $targetRow['children'] =
            $children->values()->all();

        $targetRow['has_children'] = true;

        $targetRow =
            $this->recalculateNode(
                $targetRow
            );

        $rows->put(
            $targetIndex,
            $targetRow
        );

        return $rows->values();
    }

    /**
     * Synthetic Equity row.
     */
    private function makeSyntheticNode(
        string $id,
        string $name,
        float $opening,
        float $duringPeriod,
        float $closing,
        int $level
    ): array {
        return [
            'id' => $id,

            'reference_id' => null,

            'type' => 'synthetic',

            'code' => null,

            'name' => $name,

            'label' => $name,

            'level' => $level,

            'has_children' => false,

            'opening' =>
                $this->roundMoney(
                    $opening
                ),

            'period_debit' => 0,

            'period_credit' => 0,

            'during_period' =>
                $this->roundMoney(
                    $duringPeriod
                ),

            'closing' =>
                $this->roundMoney(
                    $closing
                ),

            'children' => [],
        ];
    }

    /**
     * Recalculate a parent node.
     */
    private function recalculateNode(
        array $node
    ): array {
        $children = collect(
            $node['children'] ?? []
        );

        $node['opening'] =
            $this->roundMoney(
                $children->sum('opening')
            );

        $node['period_debit'] =
            $this->roundMoney(
                $children->sum(
                    'period_debit'
                )
            );

        $node['period_credit'] =
            $this->roundMoney(
                $children->sum(
                    'period_credit'
                )
            );

        $node['during_period'] =
            $this->roundMoney(
                $children->sum(
                    'during_period'
                )
            );

        $node['closing'] =
            $this->roundMoney(
                $children->sum('closing')
            );

        return $node;
    }

    /**
     * Remove all-zero rows.
     */
    private function removeZeroRows(
        Collection $rows
    ): Collection {
        return $rows
            ->map(function (array $row) {
                $children =
                    $this->removeZeroRows(
                        collect(
                            $row['children']
                            ?? []
                        )
                    );

                $row['children'] =
                    $children->values()->all();

                $row['has_children'] =
                    $children->isNotEmpty();

                if ($children->isNotEmpty()) {
                    return $this
                        ->recalculateNode(
                            $row
                        );
                }

                return $this->hasAmount($row)
                    ? $row
                    : null;
            })
            ->filter()
            ->values();
    }

    /**
     * Check amount.
     */
    private function hasAmount(
        array $row
    ): bool {
        foreach (
            [
                'opening',
                'during_period',
                'closing',
            ]
            as $field
        ) {
            if (
                abs(
                    (float)
                    ($row[$field] ?? 0)
                ) >= 0.005
            ) {
                return true;
            }
        }

        return false;
    }

    /**
     * Format section response.
     */
    private function makeSection(
        string $key,
        string $title,
        Collection $rows
    ): array {
        return [
            'key' => $key,

            'title' => $title,

            'rows' =>
                $rows->values()->all(),

            'total' => [
                'opening' =>
                    $this->roundMoney(
                        $rows->sum('opening')
                    ),

                'during_period' =>
                    $this->roundMoney(
                        $rows->sum(
                            'during_period'
                        )
                    ),

                'closing' =>
                    $this->roundMoney(
                        $rows->sum('closing')
                    ),
            ],
        ];
    }

    /**
     * Common Balance Sheet ratios.
     */
    private function makeFinancialRatios(
        Collection $ledgerBalances,
        float $totalLiabilities,
        float $totalEquity
    ): array {
        $currentAssets = $ledgerBalances
            ->filter(function ($ledger) {
                if (
                    $ledger->section
                    !== 'assets'
                ) {
                    return false;
                }

                $text = strtolower(
                    implode(' ', [
                        $ledger->group_name,
                        $ledger->sub_group_name,
                    ])
                );

                return $this->containsAny(
                    $text,
                    ['current asset']
                );
            })
            ->sum('closing');

        $currentLiabilities =
            $ledgerBalances
                ->filter(function ($ledger) {
                    if (
                        $ledger->section
                        !== 'liabilities'
                    ) {
                        return false;
                    }

                    $text = strtolower(
                        implode(' ', [
                            $ledger->group_name,
                            $ledger
                                ->sub_group_name,
                        ])
                    );

                    return $this->containsAny(
                        $text,
                        [
                            'current liabil',
                            'short term liabil',
                            'short-term liabil',
                        ]
                    );
                })
                ->sum('closing');

        $inventory = $ledgerBalances
            ->filter(function ($ledger) {
                if (
                    $ledger->section
                    !== 'assets'
                ) {
                    return false;
                }

                $text = strtolower(
                    implode(' ', [
                        $ledger->name,
                        $ledger->group_name,
                        $ledger->sub_group_name,
                    ])
                );

                return $this->containsAny(
                    $text,
                    [
                        'inventory',
                        'stock',
                    ]
                );
            })
            ->sum('closing');

        $currentAssets =
            $this->roundMoney(
                $currentAssets
            );

        $currentLiabilities =
            $this->roundMoney(
                $currentLiabilities
            );

        $inventory =
            $this->roundMoney(
                $inventory
            );

        $quickAssets =
            $this->roundMoney(
                $currentAssets
                - $inventory
            );

        $workingCapital =
            $this->roundMoney(
                $currentAssets
                - $currentLiabilities
            );

        return [
            'current_ratio' => [
                'value' =>
                    $this->safeDivide(
                        $currentAssets,
                        $currentLiabilities
                    ),

                'formula' =>
                    'Current Assets / Current Liabilities',
            ],

            'quick_ratio' => [
                'value' =>
                    $this->safeDivide(
                        $quickAssets,
                        $currentLiabilities
                    ),

                'formula' =>
                    '(Current Assets - Inventory) / Current Liabilities',
            ],

            'debt_to_equity' => [
                'value' =>
                    $this->safeDivide(
                        $totalLiabilities,
                        $totalEquity
                    ),

                'formula' =>
                    'Total Liabilities / Total Equity',
            ],

            'working_capital' => [
                'value' =>
                    $workingCapital,

                'formula' =>
                    'Current Assets - Current Liabilities',
            ],

            'inputs' => [
                'current_assets' =>
                    $currentAssets,

                'current_liabilities' =>
                    $currentLiabilities,

                'inventory' =>
                    $inventory,

                'quick_assets' =>
                    $quickAssets,

                'total_liabilities' =>
                    $this->roundMoney(
                        $totalLiabilities
                    ),

                'total_equity' =>
                    $this->roundMoney(
                        $totalEquity
                    ),
            ],
        ];
    }

    /**
     * Safe division.
     */
    private function safeDivide(
        float $numerator,
        float $denominator
    ): ?float {
        if (abs($denominator) < 0.005) {
            return null;
        }

        return round(
            $numerator / $denominator,
            2
        );
    }

    /**
     * String matching.
     */
    private function containsAny(
        string $text,
        array $keywords
    ): bool {
        foreach ($keywords as $keyword) {
            if (
                str_contains(
                    $text,
                    strtolower($keyword)
                )
            ) {
                return true;
            }
        }

        return false;
    }

    private function roundMoney(
        float|int|string|null $amount
    ): float {
        return round(
            (float) ($amount ?? 0),
            2
        );
    }
}