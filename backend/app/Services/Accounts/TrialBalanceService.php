<?php

namespace App\Services\Accounts;

use Carbon\Carbon;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class TrialBalanceService
{
    /**
     * Generate Trial Balance Report.
     */
    public function generate(array $filters): array
    {
        $fromDate = Carbon::parse($filters['from_date'])
            ->toDateString();

        $toDate = Carbon::parse($filters['to_date'])
            ->toDateString();

        $ledgerBalances = $this->getLedgerBalances(
            $filters,
            $fromDate,
            $toDate
        );

        $rows = $this->buildTree($ledgerBalances);

        if (!($filters['include_zero'] ?? false)) {
            $rows = $this->removeZeroRows($rows);
        }

        return [
            'report' => [
                'title' => 'Trial Balance',
                'from_date' => $fromDate,
                'to_date' => $toDate,
                'company_id' => $filters['company_id'] ?? null,
                'sector_id' => $filters['sector_id'] ?? null,
                'currency' => 'BDT',
                'currency_symbol' => '৳',
                'decimal_places' => 2,
                'negative_format' => 'parentheses',
            ],

            'rows' => $rows->values()->all(),

            'summary' => $this->makeSummary($ledgerBalances),
        ];
    }

    /**
     * Get every ledger with:
     *
     * Beginning Balance
     * Period Debit
     * Period Credit
     * Net Activity
     * Ending Balance
     */
    private function getLedgerBalances(
        array $filters,
        string $fromDate,
        string $toDate
    ): Collection {
        /*
        |--------------------------------------------------------------------------
        | Ledger master from your existing chartof_account_view
        |--------------------------------------------------------------------------
        */

        $ledgerQuery = DB::table('chartof_account_view as ledger')
            ->select([
                'ledger.id',
                'ledger.code',
                'ledger.name',
                'ledger.nature',
                'ledger.opening_balance',
                'ledger.company_id',

                'ledger.classId',
                'ledger.groupId',
                'ledger.subGroupId',

                'ledger.className',
                'ledger.groupName',
                'ledger.subGroupName',
            ])
            ->whereNull('ledger.deleted_at')
            ->where(function (Builder $query) {
                $query
                    ->whereNull('ledger.is_active')
                    ->orWhere('ledger.is_active', true);
            });

        /*
        |--------------------------------------------------------------------------
        | Company-wise ledger filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['company_id'])) {
            $ledgerQuery->where(
                'ledger.company_id',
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

        $previousTransactions = $this->aggregateTransactions(
            $filters,
            function (Builder $query) use ($fromDate) {
                $query->whereDate(
                    'transaction.voucherDate',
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

        $periodTransactions = $this->aggregateTransactions(
            $filters,
            function (Builder $query) use (
                $fromDate,
                $toDate
            ) {
                $query
                    ->whereDate(
                        'transaction.voucherDate',
                        '>=',
                        $fromDate
                    )
                    ->whereDate(
                        'transaction.voucherDate',
                        '<=',
                        $toDate
                    );
            }
        );

        return $ledgers->map(function ($ledger) use (
            $previousTransactions,
            $periodTransactions
        ) {
            $ledgerId = (int) $ledger->id;

            $previous = $previousTransactions->get($ledgerId);

            $period = $periodTransactions->get($ledgerId);

            $masterOpeningBalance =
                $this->getSignedOpeningBalance(
                    $ledger->opening_balance,
                    $ledger->nature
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
            | Balance calculation
            |--------------------------------------------------------------------------
            |
            | Beginning = Opening + Previous Debit - Previous Credit
            | Net Activity = Period Debit - Period Credit
            | Ending = Beginning + Net Activity
            |
            */

            $beginningBalance =
                $masterOpeningBalance
                + $previousDebit
                - $previousCredit;

            $netActivity =
                $periodDebit
                - $periodCredit;

            $endingBalance =
                $beginningBalance
                + $netActivity;

            return (object) [
                'id' => $ledgerId,

                'code' => $ledger->code,
                'name' => $ledger->name,
                'nature' => $ledger->nature,

                'class_id' => $ledger->classId !== null
                    ? (int) $ledger->classId
                    : 0,

                'class_name' =>
                    $ledger->className
                    ?: 'Unclassified',

                'group_id' => $ledger->groupId !== null
                    ? (int) $ledger->groupId
                    : 0,

                'group_name' =>
                    $ledger->groupName
                    ?: 'Unclassified Group',

                'sub_group_id' =>
                    $ledger->subGroupId !== null
                        ? (int) $ledger->subGroupId
                        : 0,

                'sub_group_name' =>
                    $ledger->subGroupName
                    ?: 'Unclassified Sub Group',

                'beginning_balance' =>
                    $this->roundMoney(
                        $beginningBalance
                    ),

                'debit' =>
                    $this->roundMoney(
                        $periodDebit
                    ),

                'credit' =>
                    $this->roundMoney(
                        $periodCredit
                    ),

                'net_activity' =>
                    $this->roundMoney(
                        $netActivity
                    ),

                'ending_balance' =>
                    $this->roundMoney(
                        $endingBalance
                    ),
            ];
        });
    }

    /**
     * Aggregate transactions ledger-wise.
     */
    private function aggregateTransactions(
        array $filters,
        callable $dateCallback
    ): Collection {
        $query = DB::table('transactions as transaction')
            ->selectRaw(
                'transaction."chartOfHeadId" AS ledger_id'
            )
            ->selectRaw(
                'COALESCE(SUM(transaction.debit), 0) AS debit'
            )
            ->selectRaw(
                'COALESCE(SUM(transaction.credit), 0) AS credit'
            )
            ->whereNull('transaction.deleted_at')

            /*
            |--------------------------------------------------------------------------
            | Your posted/approved transaction status
            |--------------------------------------------------------------------------
            */

            ->where('transaction.status', 1);

        /*
        |--------------------------------------------------------------------------
        | Company filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['company_id'])) {
            $query->where(
                'transaction.companyId',
                (int) $filters['company_id']
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Optional sector filter
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['sector_id'])) {
            if (
                Schema::hasColumn(
                    'transactions',
                    'sectorId'
                )
            ) {
                $query->where(
                    'transaction.sectorId',
                    (int) $filters['sector_id']
                );
            } elseif (
                Schema::hasColumn(
                    'transactions',
                    'sector_id'
                )
            ) {
                $query->where(
                    'transaction.sector_id',
                    (int) $filters['sector_id']
                );
            }
        }

        $dateCallback($query);

        return $query
            ->groupBy('transaction.chartOfHeadId')
            ->get()
            ->keyBy(
                fn ($row) => (int) $row->ledger_id
            );
    }

    /**
     * Opening balance signed value.
     *
     * Debit  = Positive
     * Credit = Negative
     */
    private function getSignedOpeningBalance(
        mixed $amount,
        mixed $nature
    ): float {
        $amount = (float) ($amount ?? 0);


        if ($amount < 0) {
            return $amount;
        }

        $nature = strtolower(
            trim((string) ($nature ?? 'debit'))
        );

        $creditNatures = [
            'credit',
            'cr',
            'c',
        ];

        return in_array(
            $nature,
            $creditNatures,
            true
        )
            ? -abs($amount)
            : abs($amount);
    }

    /**
     * Build hierarchy:
     *
     * Class
     *   Group
     *     Sub Group
     *       Ledger
     */
    private function buildTree(
        Collection $ledgerBalances
    ): Collection {
        $rows = collect();

        $classGroups = $ledgerBalances
            ->groupBy('class_id');

        foreach ($classGroups as $classId => $classLedgers) {
            $groupNodes = collect();

            $accountGroups = $classLedgers
                ->groupBy('group_id');

            foreach ($accountGroups as $groupId => $groupLedgers) {
                $subGroupNodes = collect();

                $accountSubGroups = $groupLedgers
                    ->groupBy('sub_group_id');

                foreach (
                    $accountSubGroups
                    as $subGroupId => $subGroupLedgers
                ) {
                    $ledgerNodes = $subGroupLedgers
                        ->sortBy(function ($ledger) {
                            return sprintf(
                                '%s-%s',
                                $ledger->code ?? '',
                                $ledger->name ?? ''
                            );
                        })
                        ->map(function ($ledger) {
                            return [
                                'id' =>
                                    'ledger-' . $ledger->id,

                                'reference_id' =>
                                    $ledger->id,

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

                                'nature' => $ledger->nature,

                                'level' => 3,

                                'has_children' => false,

                                'beginning_balance' =>
                                    $ledger->beginning_balance,

                                'debit' =>
                                    $ledger->debit,

                                'credit' =>
                                    $ledger->credit,

                                'net_activity' =>
                                    $ledger->net_activity,

                                'ending_balance' =>
                                    $ledger->ending_balance,

                                'children' => [],
                            ];
                        })
                        ->values();

                    $firstSubGroupLedger =
                        $subGroupLedgers->first();

                    $subGroupNodes->push(
                        $this->makeGroupNode(
                            id: 'sub-group-' . $subGroupId,
                            referenceId: (int) $subGroupId,
                            type: 'sub_group',
                            name:
                                $firstSubGroupLedger
                                    ->sub_group_name,
                            level: 2,
                            children: $ledgerNodes
                        )
                    );
                }

                $firstGroupLedger =
                    $groupLedgers->first();

                $groupNodes->push(
                    $this->makeGroupNode(
                        id: 'group-' . $groupId,
                        referenceId: (int) $groupId,
                        type: 'group',
                        name:
                            $firstGroupLedger
                                ->group_name,
                        level: 1,
                        children: $subGroupNodes
                    )
                );
            }

            $firstClassLedger =
                $classLedgers->first();

            $rows->push(
                $this->makeGroupNode(
                    id: 'class-' . $classId,
                    referenceId: (int) $classId,
                    type: 'class',
                    name:
                        $firstClassLedger
                            ->class_name,
                    level: 0,
                    children: $groupNodes
                )
            );
        }

        return $rows;
    }

    /**
     * Make Class, Group or Sub Group node.
     */
    private function makeGroupNode(
        string $id,
        int $referenceId,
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

            'beginning_balance' =>
                $this->roundMoney(
                    $children->sum(
                        'beginning_balance'
                    )
                ),

            'debit' =>
                $this->roundMoney(
                    $children->sum('debit')
                ),

            'credit' =>
                $this->roundMoney(
                    $children->sum('credit')
                ),

            'net_activity' =>
                $this->roundMoney(
                    $children->sum(
                        'net_activity'
                    )
                ),

            'ending_balance' =>
                $this->roundMoney(
                    $children->sum(
                        'ending_balance'
                    )
                ),

            'children' =>
                $children->values()->all(),
        ];
    }

    /**
     * Remove rows with all zero values.
     */
    private function removeZeroRows(
        Collection $rows
    ): Collection {
        return $rows
            ->map(function (array $row) {
                $children = $this->removeZeroRows(
                    collect($row['children'] ?? [])
                );

                $row['children'] =
                    $children->values()->all();

                $row['has_children'] =
                    $children->isNotEmpty();

                if ($children->isNotEmpty()) {
                    return $row;
                }

                return $this->hasAmount($row)
                    ? $row
                    : null;
            })
            ->filter()
            ->values();
    }

    /**
     * Check whether row contains any balance.
     */
    private function hasAmount(array $row): bool
    {
        $amountFields = [
            'beginning_balance',
            'debit',
            'credit',
            'net_activity',
            'ending_balance',
        ];

        foreach ($amountFields as $field) {
            if (
                abs(
                    (float) ($row[$field] ?? 0)
                ) >= 0.005
            ) {
                return true;
            }
        }

        return false;
    }

    /**
     * Trial Balance footer totals.
     */
    private function makeSummary(
        Collection $ledgerBalances
    ): array {
        /*
        |--------------------------------------------------------------------------
        | Beginning totals
        |--------------------------------------------------------------------------
        */

        $beginningDebit = $ledgerBalances
            ->filter(
                fn ($ledger) =>
                    $ledger->beginning_balance > 0
            )
            ->sum('beginning_balance');

        $beginningCredit = abs(
            $ledgerBalances
                ->filter(
                    fn ($ledger) =>
                        $ledger->beginning_balance < 0
                )
                ->sum('beginning_balance')
        );

        /*
        |--------------------------------------------------------------------------
        | During-period totals
        |--------------------------------------------------------------------------
        */

        $periodDebit =
            $ledgerBalances->sum('debit');

        $periodCredit =
            $ledgerBalances->sum('credit');

        $periodNetActivity =
            $periodDebit - $periodCredit;

        /*
        |--------------------------------------------------------------------------
        | Ending totals
        |--------------------------------------------------------------------------
        */

        $endingDebit = $ledgerBalances
            ->filter(
                fn ($ledger) =>
                    $ledger->ending_balance > 0
            )
            ->sum('ending_balance');

        $endingCredit = abs(
            $ledgerBalances
                ->filter(
                    fn ($ledger) =>
                        $ledger->ending_balance < 0
                )
                ->sum('ending_balance')
        );

        $beginningDebit =
            $this->roundMoney($beginningDebit);

        $beginningCredit =
            $this->roundMoney($beginningCredit);

        $periodDebit =
            $this->roundMoney($periodDebit);

        $periodCredit =
            $this->roundMoney($periodCredit);

        $periodNetActivity =
            $this->roundMoney($periodNetActivity);

        $endingDebit =
            $this->roundMoney($endingDebit);

        $endingCredit =
            $this->roundMoney($endingCredit);

        $beginningMismatch =
            $this->roundMoney(
                abs(
                    $beginningDebit
                    - $beginningCredit
                )
            );

        $periodMismatch =
            $this->roundMoney(
                abs(
                    $periodDebit
                    - $periodCredit
                )
            );

        $endingMismatch =
            $this->roundMoney(
                abs(
                    $endingDebit
                    - $endingCredit
                )
            );

        return [
            'total_debit' => [
                'beginning_balance' =>
                    $beginningDebit,

                'debit' =>
                    $periodDebit,

                'credit' => null,

                'net_activity' =>
                    $periodNetActivity > 0
                        ? $periodNetActivity
                        : 0,

                'ending_balance' =>
                    $endingDebit,
            ],

            'total_credit' => [
                'beginning_balance' =>
                    $beginningCredit,

                'debit' => null,

                'credit' =>
                    $periodCredit,

                'net_activity' =>
                    $periodNetActivity < 0
                        ? abs($periodNetActivity)
                        : 0,

                'ending_balance' =>
                    $endingCredit,
            ],

            'mismatch' => [
                'beginning_balance' =>
                    $beginningMismatch,

                'debit' =>
                    $periodMismatch,

                'credit' =>
                    $periodMismatch,

                'net_activity' =>
                    $this->roundMoney(
                        $periodDebit
                        - $periodCredit
                    ),

                'ending_balance' =>
                    $endingMismatch,
            ],

            'is_balanced' =>
                $beginningMismatch < 0.005
                && $periodMismatch < 0.005
                && $endingMismatch < 0.005,
        ];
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
