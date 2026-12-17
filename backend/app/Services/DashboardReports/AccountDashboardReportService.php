<?php

namespace App\Services\DashboardReports;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AccountDashboardReportService
{
    public function index(array $request): array
    {
        $f = $this->filters($request);

        $paymentDateWise = $this->paymentReceiveDateWiseRows($f);
        $paymentForWisePayments = $this->paymentForWisePayments($f);

        $paymentSummary  = $this->paymentReceiveSummary($f);
        $bankSummary     = $this->bankAccountSummary($f);
        $dealerSummary   = $this->dealerAccountSummary($f);
        $coaSummary      = $this->chartOfAccountSummary($f);
        $txnSummary      = $this->transactionSummary($f);

        $summary = [
            'paymentReceiveCount'      => (int) ($paymentSummary['paymentReceiveCount'] ?? 0),
            'paymentReceiveAmount'     => $this->num($paymentSummary['paymentReceiveAmount'] ?? 0),
            'paymentDealerCount'       => (int) ($paymentSummary['paymentDealerCount'] ?? 0),

            'bankAccountCount'         => (int) ($bankSummary['bankAccountCount'] ?? 0),
            'bankCurrentBalance'       => $this->num($bankSummary['bankCurrentBalance'] ?? 0),
            'bankOpeningBalance'       => $this->num($bankSummary['bankOpeningBalance'] ?? 0),

            'dealerAccountCount'       => (int) ($dealerSummary['dealerAccountCount'] ?? 0),
            'dealerCurrentBalance'     => $this->num($dealerSummary['dealerCurrentBalance'] ?? 0),
            'dealerChicksBalance'      => $this->num($dealerSummary['dealerChicksBalance'] ?? 0),
            'dealerOthersBalance'      => $this->num($dealerSummary['dealerOthersBalance'] ?? 0),

            'chartOfHeadCount'         => (int) ($coaSummary['chartOfHeadCount'] ?? 0),
            'chartOfHeadCurrentBalance'=> $this->num($coaSummary['chartOfHeadCurrentBalance'] ?? 0),
            'chartOfHeadOpeningBalance'=> $this->num($coaSummary['chartOfHeadOpeningBalance'] ?? 0),

            'transactionCount'         => (int) ($txnSummary['transactionCount'] ?? 0),
            'transactionAmount'        => $this->num($txnSummary['transactionAmount'] ?? 0),
        ];

        $bankAccounts          = $f['withBreakdowns'] ? $this->bankAccountRows($f) : [];
        $dealerAccounts        = $f['withBreakdowns'] ? $this->dealerAccountRows($f) : [];
        $chartOfAccounts       = $f['withBreakdowns'] ? $this->chartOfAccountRows($f) : [];
        $paymentReceiveDetails = $f['withBreakdowns'] ? $this->paymentReceiveDetails($f) : [];
        $transactionDetails    = $f['withBreakdowns'] ? $this->transactionDetails($f) : [];

        $topDealerPayments     = $this->topDealerPayments($f, 10);
        $highestBalanceDealers = $this->highestBalanceDealers($f, 10);
        $topBankBalances       = $this->topBankBalances($f, 10);

        $last10Payments        = $this->last10Payments($f);
        $last10Transactions    = $this->last10Transactions($f);

        return [
            'filters' => [
                'startDate'      => $f['start'],
                'endDate'        => $f['end'],
                'start_date'     => $f['start'],
                'end_date'       => $f['end'],

                'companyIds'     => $f['companyIds'],
                'dealerIds'      => $f['dealerIds'],
                'bankIds'        => $f['bankIds'],
                'chartOfHeadIds' => $f['chartOfHeadIds'],
                'partyTypes'     => $f['partyTypes'],

                'paymentFor'     => $f['paymentFor'],
                'invoiceType'    => $f['invoiceType'],
                'paymentMode'    => $f['paymentMode'],
                'paymentType'    => $f['paymentType'],

                'paymentReceiveStatus' => $f['paymentReceiveStatus'],

                'limit'          => $f['limit'],
                'groupBy'        => $f['groupBy'],
                'withBreakdowns' => $f['withBreakdowns'],
            ],

            'accountDashboard' => [
                'cards'            => $this->accountDashboardCards($summary),
                'financialSummary' => $this->accountFinancialSummary($summary),
            ],

            'paymentReceiveSummary' => [
                'cards' => $this->paymentReceiveCards($summary),
                'chart' => $this->paymentReceiveChart($paymentDateWise),
                'table' => $paymentDateWise,

                // 'paymentForWisePayments' => [
                //     'chart' => $this->paymentForWiseChart($paymentForWisePayments),
                //     'table' => $paymentForWisePayments,
                // ],
            ],

            'paymentForWisePayments' => [
                'chart' => $this->paymentForWiseChart($paymentForWisePayments),
                'table' => $paymentForWisePayments,
            ],

            'bankAccountSummary' => [
                'cards' => $this->bankAccountCards($summary),
                'table' => $bankAccounts,
            ],

            'dealerAccountSummary' => [
                'cards' => $this->dealerAccountCards($summary),
                'table' => $dealerAccounts,
            ],

            'chartOfAccountsSummary' => [
                'cards' => $this->chartOfAccountCards($summary),
                'table' => $chartOfAccounts,
            ],

            'transactionsSummary' => [
                'cards' => $this->transactionCards($summary),
                'table' => $transactionDetails,
            ],

            'topPerformers' => [
                'topDealerPayments'     => $topDealerPayments,
                'highestBalanceDealers' => $highestBalanceDealers,
                'topBankBalances'       => $topBankBalances,
            ],

            'recentActivities' => [
                'last10Payments'     => $last10Payments,
                'last10Transactions' => $last10Transactions,
            ],

            'breakdowns' => [
                'bankAccounts'          => $bankAccounts,
                'dealerAccounts'        => $dealerAccounts,
                'chartOfAccounts'       => $chartOfAccounts,
                'paymentReceiveDetails' => $paymentReceiveDetails,
                'paymentForWisePayments'=> $paymentForWisePayments,
                'transactionDetails'    => $transactionDetails,

                // 'topDealerPayments'     => $topDealerPayments,
                // 'highestBalanceDealers' => $highestBalanceDealers,
                // 'topBankBalances'       => $topBankBalances,
            ],

            'summary' => $summary,
            'data'    => $paymentDateWise,
        ];
    }

    private function accountDashboardCards(array $summary): array
    {
        return [
            [
                'key'   => 'paymentReceiveAmount',
                'label' => 'Payment Receive',
                'value' => $this->num($summary['paymentReceiveAmount'] ?? 0),
            ],
            [
                'key'   => 'bankCurrentBalance',
                'label' => 'Bank Current Balance',
                'value' => $this->num($summary['bankCurrentBalance'] ?? 0),
            ],
            [
                'key'   => 'dealerCurrentBalance',
                'label' => 'Dealer Current Balance',
                'value' => $this->num($summary['dealerCurrentBalance'] ?? 0),
            ],
            [
                'key'   => 'chartOfHeadCurrentBalance',
                'label' => 'Chart Of Head Balance',
                'value' => $this->num($summary['chartOfHeadCurrentBalance'] ?? 0),
            ],
            [
                'key'   => 'transactionAmount',
                'label' => 'Transaction Amount',
                'value' => $this->num($summary['transactionAmount'] ?? 0),
            ],
            [
                'key'   => 'transactionCount',
                'label' => 'Transaction Count',
                'value' => (int) ($summary['transactionCount'] ?? 0),
            ],
        ];
    }

    private function accountFinancialSummary(array $summary): array
    {
        return [
            'paymentReceiveAmount'      => $this->num($summary['paymentReceiveAmount'] ?? 0),
            'bankCurrentBalance'        => $this->num($summary['bankCurrentBalance'] ?? 0),
            'dealerCurrentBalance'      => $this->num($summary['dealerCurrentBalance'] ?? 0),
            'chartOfHeadCurrentBalance' => $this->num($summary['chartOfHeadCurrentBalance'] ?? 0),
            'transactionAmount'         => $this->num($summary['transactionAmount'] ?? 0),

            'chart' => [
                ['label' => 'Payment Receive', 'value' => $this->num($summary['paymentReceiveAmount'] ?? 0)],
                ['label' => 'Bank Balance', 'value' => $this->num($summary['bankCurrentBalance'] ?? 0)],
                ['label' => 'Dealer Balance', 'value' => $this->num($summary['dealerCurrentBalance'] ?? 0)],
                ['label' => 'Chart Of Head Balance', 'value' => $this->num($summary['chartOfHeadCurrentBalance'] ?? 0)],
                ['label' => 'Transaction Amount', 'value' => $this->num($summary['transactionAmount'] ?? 0)],
            ],
        ];
    }

    private function paymentReceiveCards(array $summary): array
    {
        return [
            [
                'key'   => 'paymentReceiveCount',
                'label' => 'Payment Receive Count',
                'value' => (int) ($summary['paymentReceiveCount'] ?? 0),
            ],
            [
                'key'   => 'paymentDealerCount',
                'label' => 'Payment Dealer Count',
                'value' => (int) ($summary['paymentDealerCount'] ?? 0),
            ],
            [
                'key'   => 'paymentReceiveAmount',
                'label' => 'Payment Receive Amount',
                'value' => $this->num($summary['paymentReceiveAmount'] ?? 0),
            ],
        ];
    }

    private function bankAccountCards(array $summary): array
    {
        return [
            [
                'key'   => 'bankAccountCount',
                'label' => 'Bank Account Count',
                'value' => (int) ($summary['bankAccountCount'] ?? 0),
            ],
            [
                'key'   => 'bankOpeningBalance',
                'label' => 'Bank Opening Balance',
                'value' => $this->num($summary['bankOpeningBalance'] ?? 0),
            ],
            [
                'key'   => 'bankCurrentBalance',
                'label' => 'Bank Current Balance',
                'value' => $this->num($summary['bankCurrentBalance'] ?? 0),
            ],
        ];
    }

    private function dealerAccountCards(array $summary): array
    {
        return [
            [
                'key'   => 'dealerAccountCount',
                'label' => 'Dealer Account Count',
                'value' => (int) ($summary['dealerAccountCount'] ?? 0),
            ],
            [
                'key'   => 'dealerCurrentBalance',
                'label' => 'Dealer Current Balance',
                'value' => $this->num($summary['dealerCurrentBalance'] ?? 0),
            ],
            [
                'key'   => 'dealerChicksBalance',
                'label' => 'Dealer Chicks Balance',
                'value' => $this->num($summary['dealerChicksBalance'] ?? 0),
            ],
            [
                'key'   => 'dealerOthersBalance',
                'label' => 'Dealer Others Balance',
                'value' => $this->num($summary['dealerOthersBalance'] ?? 0),
            ],
        ];
    }

    private function chartOfAccountCards(array $summary): array
    {
        return [
            [
                'key'   => 'chartOfHeadCount',
                'label' => 'Chart Of Head Count',
                'value' => (int) ($summary['chartOfHeadCount'] ?? 0),
            ],
            [
                'key'   => 'chartOfHeadOpeningBalance',
                'label' => 'Opening Balance',
                'value' => $this->num($summary['chartOfHeadOpeningBalance'] ?? 0),
            ],
            [
                'key'   => 'chartOfHeadCurrentBalance',
                'label' => 'Current Balance',
                'value' => $this->num($summary['chartOfHeadCurrentBalance'] ?? 0),
            ],
        ];
    }

    private function transactionCards(array $summary): array
    {
        return [
            [
                'key'   => 'transactionCount',
                'label' => 'Transaction Count',
                'value' => (int) ($summary['transactionCount'] ?? 0),
            ],
            [
                'key'   => 'transactionAmount',
                'label' => 'Transaction Amount',
                'value' => $this->num($summary['transactionAmount'] ?? 0),
            ],
        ];
    }

    private function paymentReceiveChart(array $rows): array
{
    return collect($rows)
        ->map(function ($row) {
            $amount = $this->num($row['amount'] ?? 0);

            return [
                'label'       => $row['date'],
                'value'       => $amount,

                // extra data
                'count'       => (int) ($row['count'] ?? 0),
                'amount'      => $amount,
                'dealerCount' => (int) ($row['dealerCount'] ?? 0),
            ];
        })
        ->values()
        ->toArray();
}

    private function paymentReceiveDateWiseRows(array $f): array
    {
        $amount = $this->sqlNum('p.amount');

        return DB::table('view_payment_receive_infos as p')
            ->selectRaw('p."recDate"::date as report_date')
            ->selectRaw('COUNT(DISTINCT p.id) as count')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as amount")
            ->selectRaw('COUNT(DISTINCT p."chartOfHeadId") as dealer_count')
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn('p.paymentType', $f['bankIds']))
            ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->when($f['paymentMode'], fn ($q) => $q->whereIn('p.paymentMode', $f['paymentMode']))
            ->when($f['paymentType'], fn ($q) => $q->whereIn('p.paymentType', $f['paymentType']))
            ->groupBy(DB::raw('p."recDate"::date'))
            ->orderBy(DB::raw('p."recDate"::date'))
            ->get()
            ->map(fn ($row) => [
                'date'        => $row->report_date,
                'count'       => (int) $row->count,
                'amount'      => $this->num($row->amount),
                'dealerCount' => (int) $row->dealer_count,
            ])
            ->values()
            ->toArray();
    }

    private function paymentReceiveSummary(array $f): array
    {
        $amount = $this->sqlNum('p.amount');

        $row = DB::table('view_payment_receive_infos as p')
            ->selectRaw('COUNT(DISTINCT p.id) as payment_receive_count')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as payment_receive_amount")
            ->selectRaw('COUNT(DISTINCT p."chartOfHeadId") as payment_dealer_count')
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn('p.paymentType', $f['bankIds']))
            ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->when($f['paymentMode'], fn ($q) => $q->whereIn('p.paymentMode', $f['paymentMode']))
            ->when($f['paymentType'], fn ($q) => $q->whereIn('p.paymentType', $f['paymentType']))
            ->first();

        return [
            'paymentReceiveCount'  => (int) ($row->payment_receive_count ?? 0),
            'paymentReceiveAmount' => $this->num($row->payment_receive_amount ?? 0),
            'paymentDealerCount'   => (int) ($row->payment_dealer_count ?? 0),
        ];
    }

    private function paymentReceiveDetails(array $f): array
    {
        $amount = $this->sqlNum('p.amount');

        return DB::table('view_payment_receive_infos as p')
            ->selectRaw('p.id')
            ->selectRaw('p."voucherNo" as voucher_no')
            ->selectRaw('p."companyId" as company_id')
            ->selectRaw('p.companyname as company_name')
            ->selectRaw('p."recType" as rec_type')
            ->selectRaw('p."chartOfHeadId" as dealer_id')
            ->selectRaw('p.chartofheadname as dealer_name')
            ->selectRaw("{$amount} as amount")
            ->selectRaw('p."recDate"::date as rec_date')
            ->selectRaw('p."paymentType" as payment_type')
            ->selectRaw('p.bankname as bank_name')
            ->selectRaw('p.shortname as short_name')
            ->selectRaw('p."paymentMode" as payment_mode')
            ->selectRaw('p."paymentFor" as payment_for')
            ->selectRaw('p.paymentforname as payment_for_name')
            ->selectRaw('p."invoiceType" as invoice_type')
            ->selectRaw('p."checkNo" as check_no')
            ->selectRaw('p."checkDate" as check_date')
            ->selectRaw('p."trxId" as trx_id')
            ->selectRaw('p.ref')
            ->selectRaw('p.status')
            ->selectRaw('p."createdBy" as created_by')
            ->selectRaw('p.createdbyname as created_by_name')
            ->selectRaw('p."appBy" as app_by')
            ->selectRaw('p.appbyname as app_by_name')
            ->selectRaw('p.note')
            ->selectRaw('p.created_at')
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn('p.paymentType', $f['bankIds']))
            ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->when($f['paymentMode'], fn ($q) => $q->whereIn('p.paymentMode', $f['paymentMode']))
            ->when($f['paymentType'], fn ($q) => $q->whereIn('p.paymentType', $f['paymentType']))
            ->orderByDesc(DB::raw('p."recDate"::date'))
            ->orderByDesc('p.id')
            ->limit($f['limit'])
            ->get()
            ->map(fn ($row) => [
                'id'             => (int) $row->id,
                'voucherNo'      => $row->voucher_no,
                'companyId'      => (int) ($row->company_id ?? 0),
                'companyName'    => $row->company_name,
                'recType'        => $row->rec_type,
                'dealerId'       => (int) ($row->dealer_id ?? 0),
                'dealerName'     => $row->dealer_name ?? 'N/A',
                'amount'         => $this->num($row->amount),
                'recDate'        => $row->rec_date,
                'paymentType'    => $row->payment_type,
                'bankName'       => $row->bank_name,
                'shortName'      => $row->short_name,
                'paymentMode'    => $row->payment_mode,
                'paymentFor'     => $row->payment_for,
                'paymentForName' => $row->payment_for_name,
                'invoiceType'    => $row->invoice_type,
                'checkNo'        => $row->check_no,
                'checkDate'      => $row->check_date,
                'trxId'          => $row->trx_id,
                'ref'            => $row->ref,
                'status'         => $row->status,
                'createdBy'      => $row->created_by,
                'createdByName'  => $row->created_by_name,
                'appBy'          => $row->app_by,
                'appByName'      => $row->app_by_name,
                'note'           => $row->note,
                'createdAt'      => $row->created_at,
            ])
            ->values()
            ->toArray();
    }

    private function bankAccountSummary(array $f): array
    {
        $opening = $this->sqlNum('b.opening_balance');
        $current = $this->sqlNum('b.current_balance');

        $row = DB::table('bank_account_ledger_view as b')
            ->selectRaw('COUNT(DISTINCT b."bankListId") as bank_account_count')
            ->selectRaw("COALESCE(SUM({$opening}), 0) as bank_opening_balance")
            ->selectRaw("COALESCE(SUM({$current}), 0) as bank_current_balance")
            ->when($f['companyIds'], fn ($q) => $q->whereIn(DB::raw('b."companyId"'), $f['companyIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn(DB::raw('b."bankListId"'), $f['bankIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn(DB::raw('b."chartOfHeadId"'), $f['chartOfHeadIds']))
            ->first();

        return [
            'bankAccountCount'   => (int) ($row->bank_account_count ?? 0),
            'bankOpeningBalance' => $this->num($row->bank_opening_balance ?? 0),
            'bankCurrentBalance' => $this->num($row->bank_current_balance ?? 0),
        ];
    }

    private function bankAccountRows(array $f): array
    {
        return DB::table('bank_account_ledger_view as b')
            ->selectRaw('b."bankListId" as bank_list_id')
            ->selectRaw('b."bankName" as bank_name')
            ->selectRaw('b."shortName" as short_name')
            ->selectRaw('b."accountNo" as account_no')
            ->selectRaw('b."companyId" as company_id')
            ->selectRaw('b."companyNameEn" as company_name')
            ->selectRaw('b."bankaAccountType" as bank_account_type')
            ->selectRaw('b.opening_balance')
            ->selectRaw('b.current_balance')
            ->selectRaw('b."chicksCurrentBalance" as chicks_current_balance')
            ->selectRaw('b."othersPCurrentBalance" as others_current_balance')
            ->selectRaw('b."chartOfHeadId" as chart_of_head_id')
            ->when($f['companyIds'], fn ($q) => $q->whereIn(DB::raw('b."companyId"'), $f['companyIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn(DB::raw('b."bankListId"'), $f['bankIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn(DB::raw('b."chartOfHeadId"'), $f['chartOfHeadIds']))
            ->orderBy('b.bankName')
            ->limit($f['limit'])
            ->get()
            ->map(fn ($row) => [
                'bankListId'           => (int) $row->bank_list_id,
                'bankName'             => $row->bank_name,
                'shortName'            => $row->short_name,
                'accountNo'            => $row->account_no,
                'companyId'            => (int) ($row->company_id ?? 0),
                'companyName'          => $row->company_name,
                'bankAccountType'      => $row->bank_account_type,
                'openingBalance'       => $this->num($row->opening_balance),
                'currentBalance'       => $this->num($row->current_balance),
                'chicksCurrentBalance' => $this->num($row->chicks_current_balance),
                'othersCurrentBalance' => $this->num($row->others_current_balance),
                'chartOfHeadId'        => (int) ($row->chart_of_head_id ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function dealerAccountSummary(array $f): array
    {
        $current = $this->sqlNum('d.current_balance');
        $chicks  = $this->sqlNum('d."chicksCurrentBalance"');
        $others  = $this->sqlNum('d."othersPCurrentBalance"');

        $row = DB::table('dealer_account_ledger_view as d')
            ->selectRaw('COUNT(DISTINCT d."dealerId") as dealer_account_count')
            ->selectRaw("COALESCE(SUM({$current}), 0) as dealer_current_balance")
            ->selectRaw("COALESCE(SUM({$chicks}), 0) as dealer_chicks_balance")
            ->selectRaw("COALESCE(SUM({$others}), 0) as dealer_others_balance")
            ->when($f['dealerIds'], fn ($q) => $q->whereIn(DB::raw('d."dealerId"'), $f['dealerIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn(DB::raw('d."chartOfHeadId"'), $f['chartOfHeadIds']))
            ->first();

        return [
            'dealerAccountCount'   => (int) ($row->dealer_account_count ?? 0),
            'dealerCurrentBalance' => $this->num($row->dealer_current_balance ?? 0),
            'dealerChicksBalance'  => $this->num($row->dealer_chicks_balance ?? 0),
            'dealerOthersBalance'  => $this->num($row->dealer_others_balance ?? 0),
        ];
    }

    private function dealerAccountRows(array $f): array
    {
        return DB::table('dealer_account_ledger_view as d')
            ->selectRaw('d."dealerId" as dealer_id')
            ->selectRaw('d."tradeName" as trade_name')
            ->selectRaw('d."dealerCode" as dealer_code')
            ->selectRaw('d."dealerType" as dealer_type')
            ->selectRaw('d."zoneId" as zone_id')
            ->selectRaw('d."dealerGroup" as dealer_group')
            ->selectRaw('d.current_balance')
            ->selectRaw('d."chicksCurrentBalance" as chicks_current_balance')
            ->selectRaw('d."othersPCurrentBalance" as others_current_balance')
            ->selectRaw('d."chartOfHeadId" as chart_of_head_id')
            ->when($f['dealerIds'], fn ($q) => $q->whereIn(DB::raw('d."dealerId"'), $f['dealerIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn(DB::raw('d."chartOfHeadId"'), $f['chartOfHeadIds']))
            ->orderByDesc(DB::raw($this->sqlNum('d.current_balance')))
            ->limit($f['limit'])
            ->get()
            ->map(fn ($row) => [
                'dealerId'             => (int) $row->dealer_id,
                'tradeName'            => $row->trade_name,
                'dealerCode'           => $row->dealer_code,
                'dealerType'           => $row->dealer_type,
                'zoneId'               => $row->zone_id,
                'dealerGroup'          => $row->dealer_group,
                'currentBalance'       => $this->num($row->current_balance),
                'chicksCurrentBalance' => $this->num($row->chicks_current_balance),
                'othersCurrentBalance' => $this->num($row->others_current_balance),
                'chartOfHeadId'        => (int) ($row->chart_of_head_id ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function chartOfAccountSummary(array $f): array
    {
        $opening = $this->sqlNum('c.opening_balance');
        $current = $this->sqlNum('c.current_balance');

        $row = DB::table('chartof_account_view as c')
            ->selectRaw('COUNT(DISTINCT c.id) as chart_of_head_count')
            ->selectRaw("COALESCE(SUM({$opening}), 0) as opening_balance")
            ->selectRaw("COALESCE(SUM({$current}), 0) as current_balance")
            ->when($f['companyIds'], fn ($q) => $q->whereIn('c.company_id', $f['companyIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('c.id', $f['chartOfHeadIds']))
            ->when($f['partyTypes'], fn ($q) => $q->whereIn(DB::raw('c."partyType"'), $f['partyTypes']))
            ->first();

        return [
            'chartOfHeadCount'           => (int) ($row->chart_of_head_count ?? 0),
            'chartOfHeadOpeningBalance'  => $this->num($row->opening_balance ?? 0),
            'chartOfHeadCurrentBalance'  => $this->num($row->current_balance ?? 0),
        ];
    }

    private function chartOfAccountRows(array $f): array
    {
        return DB::table('chartof_account_view as c')
            ->selectRaw('c.id')
            ->selectRaw('c.name')
            ->selectRaw('c.code')
            ->selectRaw('c.company_id as company_id')
            ->selectRaw('c."partyId" as party_id')
            ->selectRaw('c."partyType" as party_type')
            ->selectRaw('c."subGroupId" as sub_group_id')
            ->selectRaw('c."groupId" as group_id')
            ->selectRaw('c."subGroupName" as sub_group_name')
            ->selectRaw('c."groupName" as group_name')
            ->selectRaw('c."className" as class_name')
            ->selectRaw('c.opening_balance')
            ->selectRaw('c.current_balance')

            ->selectRaw('0::numeric as chicks_current_balance')
            ->selectRaw('0::numeric as others_current_balance')

            ->when($f['companyIds'], fn ($q) => $q->whereIn('c.company_id', $f['companyIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('c.id', $f['chartOfHeadIds']))
            ->when($f['partyTypes'], fn ($q) => $q->whereIn(DB::raw('c."partyType"'), $f['partyTypes']))
            ->orderBy('c.name')
            ->limit($f['limit'])
            ->get()
            ->map(fn ($row) => [
                'id'                   => (int) $row->id,
                'name'                 => $row->name,
                'code'                 => $row->code,
                'companyId'            => $row->company_id,
                'partyId'              => $row->party_id,
                'partyType'            => $row->party_type,
                'subGroupId'           => $row->sub_group_id,
                'groupId'              => $row->group_id,
                'subGroupName'         => $row->sub_group_name,
                'groupName'            => $row->group_name,
                'className'            => $row->class_name,
                'openingBalance'       => $this->num($row->opening_balance),
                'currentBalance'       => $this->num($row->current_balance),
                'chicksCurrentBalance' => $this->num($row->chicks_current_balance),
                'othersCurrentBalance' => $this->num($row->others_current_balance),
            ])
            ->values()
            ->toArray();
    }

    private function transactionSummary(array $f): array
    {
        $amount = $this->transactionAmountSql('t');

        $row = DB::table('view_all_chart_of_head_transactions as t')
            ->selectRaw('COUNT(DISTINCT t.id) as transaction_count')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as transaction_amount")
            ->whereBetween(DB::raw('t.created_at::date'), [$f['start'], $f['end']])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('t.companyId', $f['companyIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('t.chartOfHeadId', $f['chartOfHeadIds']))
            ->when($f['partyTypes'], fn ($q) => $q->whereIn('t.partyType', $f['partyTypes']))
            ->first();

        return [
            'transactionCount'  => (int) ($row->transaction_count ?? 0),
            'transactionAmount' => $this->num($row->transaction_amount ?? 0),
        ];
    }

    private function transactionDetails(array $f): array
    {
        $amount = $this->transactionAmountSql('t');

        return DB::table('view_all_chart_of_head_transactions as t')
            ->select('t.*')
            ->selectRaw("{$amount} as transaction_amount")
            ->whereBetween(DB::raw('t.created_at::date'), [$f['start'], $f['end']])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('t.companyId', $f['companyIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('t.chartOfHeadId', $f['chartOfHeadIds']))
            ->when($f['partyTypes'], fn ($q) => $q->whereIn('t.partyType', $f['partyTypes']))
            ->orderByDesc('t.id')
            ->limit($f['limit'])
            ->get()
            ->map(fn ($row) => (array) $row)
            ->values()
            ->toArray();
    }

    private function topDealerPayments(array $f, int $limit = 10): array
    {
        $amount = $this->sqlNum('p.amount');

        return DB::table('view_payment_receive_infos as p')
            ->selectRaw('p."chartOfHeadId" as dealer_id')
            ->selectRaw('MAX(p.chartofheadname) as dealer_name')
            ->selectRaw('COUNT(DISTINCT p.id) as payment_count')
            ->selectRaw("COALESCE(SUM({$amount}), 0) as payment_amount")
            ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
            ->whereNull('p.deleted_at')
            ->whereIn('p.status', $f['paymentReceiveStatus'])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('p.companyId', $f['companyIds']))
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('p.chartOfHeadId', $f['dealerIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn('p.paymentType', $f['bankIds']))
            ->when($f['paymentFor'], fn ($q) => $q->whereIn('p.paymentFor', $f['paymentFor']))
            ->when($f['invoiceType'], fn ($q) => $q->whereIn('p.invoiceType', $f['invoiceType']))
            ->when($f['paymentMode'], fn ($q) => $q->whereIn('p.paymentMode', $f['paymentMode']))
            ->groupBy('p.chartOfHeadId')
            ->orderByDesc(DB::raw("COALESCE(SUM({$amount}), 0)"))
            ->limit($limit)
            ->get()
            ->map(fn ($row, $index) => [
                'rank'          => $index + 1,
                'dealerId'      => (int) ($row->dealer_id ?? 0),
                'dealerName'    => $row->dealer_name ?? 'N/A',
                'paymentCount'  => (int) $row->payment_count,
                'paymentAmount' => $this->num($row->payment_amount),
            ])
            ->values()
            ->toArray();
    }

    private function highestBalanceDealers(array $f, int $limit = 10): array
    {
        return DB::table('dealer_account_ledger_view as d')
            ->selectRaw('d."dealerId" as dealer_id')
            ->selectRaw('d."tradeName" as trade_name')
            ->selectRaw('d."dealerCode" as dealer_code')
            ->selectRaw('d."dealerGroup" as dealer_group')
            ->selectRaw('d.current_balance')
            ->selectRaw('d."chartOfHeadId" as chart_of_head_id')
            ->when($f['dealerIds'], fn ($q) => $q->whereIn('d.dealerId', $f['dealerIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('d.chartOfHeadId', $f['chartOfHeadIds']))
            ->whereRaw($this->sqlNum('d.current_balance') . ' > 0')
            ->orderByDesc(DB::raw($this->sqlNum('d.current_balance')))
            ->limit($limit)
            ->get()
            ->map(fn ($row, $index) => [
                'rank'           => $index + 1,
                'dealerId'       => (int) $row->dealer_id,
                'dealerName'     => $row->trade_name,
                'dealerCode'     => $row->dealer_code,
                'dealerGroup'    => $row->dealer_group,
                'currentBalance' => $this->num($row->current_balance),
                'chartOfHeadId'  => (int) ($row->chart_of_head_id ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function topBankBalances(array $f, int $limit = 10): array
    {
        return DB::table('bank_account_ledger_view as b')
            ->selectRaw('b."bankListId" as bank_list_id')
            ->selectRaw('b."bankName" as bank_name')
            ->selectRaw('b."shortName" as short_name')
            ->selectRaw('b."accountNo" as account_no')
            ->selectRaw('b."companyNameEn" as company_name')
            ->selectRaw('b.current_balance')
            ->selectRaw('b."chartOfHeadId" as chart_of_head_id')
            ->when($f['companyIds'], fn ($q) => $q->whereIn('b.companyId', $f['companyIds']))
            ->when($f['bankIds'], fn ($q) => $q->whereIn('b.bankListId', $f['bankIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('b.chartOfHeadId', $f['chartOfHeadIds']))
            ->orderByDesc(DB::raw($this->sqlNum('b.current_balance')))
            ->limit($limit)
            ->get()
            ->map(fn ($row, $index) => [
                'rank'           => $index + 1,
                'bankListId'     => (int) $row->bank_list_id,
                'bankName'       => $row->bank_name,
                'shortName'      => $row->short_name,
                'accountNo'      => $row->account_no,
                'companyName'    => $row->company_name,
                'currentBalance' => $this->num($row->current_balance),
                'chartOfHeadId'  => (int) ($row->chart_of_head_id ?? 0),
            ])
            ->values()
            ->toArray();
    }

    private function last10Payments(array $f): array
    {
        $oldLimit = $f['limit'];
        $f['limit'] = 10;

        return $this->paymentReceiveDetails($f);
    }

    private function last10Transactions(array $f): array
    {
        $amount = $this->transactionAmountSql('t');

        return DB::table('view_all_chart_of_head_transactions as t')
            ->select('t.*')
            ->selectRaw("{$amount} as transaction_amount")
            ->whereBetween(DB::raw('t.created_at::date'), [$f['start'], $f['end']])
            ->when($f['companyIds'], fn ($q) => $q->whereIn('t.companyId', $f['companyIds']))
            ->when($f['chartOfHeadIds'], fn ($q) => $q->whereIn('t.chartOfHeadId', $f['chartOfHeadIds']))
            ->when($f['partyTypes'], fn ($q) => $q->whereIn('t.partyType', $f['partyTypes']))
            ->orderByDesc('t.id')
            ->limit(10)
            ->get()
            ->map(fn ($row) => (array) $row)
            ->values()
            ->toArray();
    }

    private function filters(array $r): array
    {
        $limit = (int) ($r['limit'] ?? 100);
        $limit = max(1, min($limit, 500));

        return [
            'start' => Carbon::parse(
                $r['start_date'] ?? $r['startDate'] ?? now()->subMonth()->toDateString()
            )->toDateString(),

            'end' => Carbon::parse(
                $r['end_date'] ?? $r['endDate'] ?? now()->toDateString()
            )->toDateString(),

            'companyIds' => $this->ids(
                $r['companyIds']
                ?? $r['companyId']
                ?? $r['company_ids']
                ?? $r['company_id']
                ?? null
            ),

            'dealerIds' => $this->ids(
                $r['dealerIds']
                ?? $r['dealerId']
                ?? $r['dealer_ids']
                ?? $r['dealer_id']
                ?? null
            ),

            'bankIds' => $this->ids(
                $r['bankIds']
                ?? $r['bankId']
                ?? $r['bank_ids']
                ?? $r['bank_id']
                ?? null
            ),

            'chartOfHeadIds' => $this->ids(
                $r['chartOfHeadIds']
                ?? $r['chartOfHeadId']
                ?? $r['chart_of_head_ids']
                ?? $r['chart_of_head_id']
                ?? null
            ),

            'partyTypes' => $this->list(
                $r['partyTypes']
                ?? $r['partyType']
                ?? $r['party_types']
                ?? $r['party_type']
                ?? null
            ),

            'paymentFor' => $this->ids(
                $r['paymentFor']
                ?? $r['payment_for']
                ?? null
            ),

            'invoiceType' => $this->list(
                $r['invoiceType']
                ?? $r['invoice_type']
                ?? null
            ),

            'paymentMode' => $this->list(
                $r['paymentMode']
                ?? $r['payment_mode']
                ?? null
            ),

            'paymentType' => $this->ids(
                $r['paymentType']
                ?? $r['payment_type']
                ?? null
            ),

            'paymentReceiveStatus' => empty($this->ids($r['paymentReceiveStatus'] ?? $r['status'] ?? null))
                ? [1]
                : $this->ids($r['paymentReceiveStatus'] ?? $r['status'] ?? null),

            'limit' => $limit,

            'groupBy' => strtolower((string) ($r['groupBy'] ?? 'all')),

            'withBreakdowns' => filter_var(
                $r['withBreakdowns'] ?? true,
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            ) ?? true,
        ];
    }

    private function list($value): array
    {
        if ($value === null || $value === '' || strtolower((string) $value) === 'all') {
            return [];
        }

        if (is_array($value)) {
            $value = implode(',', $value);
        }

        return array_values(array_filter(array_map('trim', explode(',', (string) $value))));
    }

    private function ids($value): array
    {
        return array_values(array_filter(
            array_map('intval', $this->list($value)),
            fn ($id) => $id > 0
        ));
    }

    private function num($value): float
    {
        return round((float) ($value ?? 0), 2);
    }

    private function sqlNum(string $column): string
    {
        return "CASE
            WHEN NULLIF(TRIM({$column}::text), '') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN ({$column})::numeric
            ELSE 0
        END";
    }

    private function paymentForWisePayments(array $f): array
{
    $amount = $this->sqlNum('p.amount');
    $paymentForIds = array_keys($this->paymentForNames());

    return DB::table('view_payment_receive_infos as p')
        ->selectRaw('p."paymentFor" as payment_for')
        ->selectRaw('MAX(p.paymentforname) as payment_for_name')
        ->selectRaw('COUNT(DISTINCT p.id) as payment_count')
        ->selectRaw('COUNT(DISTINCT p."chartOfHeadId") as dealer_count')
        ->selectRaw("COALESCE(SUM({$amount}), 0) as payment_amount")
        ->whereBetween(DB::raw('p."recDate"::date'), [$f['start'], $f['end']])
        ->whereNull('p.deleted_at')
        ->whereIn('p.status', $f['paymentReceiveStatus'])

        // only business paymentFor gula show korbe
        ->whereIn(DB::raw('p."paymentFor"'), $paymentForIds)

        ->when($f['companyIds'], fn ($q) => $q->whereIn(DB::raw('p."companyId"'), $f['companyIds']))
        ->when($f['dealerIds'], fn ($q) => $q->whereIn(DB::raw('p."chartOfHeadId"'), $f['dealerIds']))
        ->when($f['bankIds'], fn ($q) => $q->whereIn(DB::raw('p."paymentType"'), $f['bankIds']))
        ->when($f['paymentFor'], fn ($q) => $q->whereIn(DB::raw('p."paymentFor"'), $f['paymentFor']))
        ->when($f['invoiceType'], fn ($q) => $q->whereIn(DB::raw('p."invoiceType"'), $f['invoiceType']))
        ->when($f['paymentMode'], fn ($q) => $q->whereIn(DB::raw('p."paymentMode"'), $f['paymentMode']))
        ->when($f['paymentType'], fn ($q) => $q->whereIn(DB::raw('p."paymentType"'), $f['paymentType']))

        ->groupBy(DB::raw('p."paymentFor"'))
        ->orderBy(DB::raw('p."paymentFor"'))
        ->get()
        ->map(function ($row) {
            $paymentFor = (int) ($row->payment_for ?? 0);
            $names = $this->paymentForNames();

            return [
                'paymentFor'     => $paymentFor,
                'paymentForName' => $names[$paymentFor] ?? $row->payment_for_name ?? 'N/A',
                'paymentCount'   => (int) ($row->payment_count ?? 0),
                'dealerCount'    => (int) ($row->dealer_count ?? 0),
                'paymentAmount'  => $this->num($row->payment_amount ?? 0),
            ];
        })
        ->values()
        ->toArray();
}

private function paymentForWiseChart(array $rows): array
{
    return collect($rows)
        ->map(function ($row) {
            $paymentAmount = $this->num($row['paymentAmount'] ?? 0);

            return [
                'label'         => $row['paymentForName'] ?? 'N/A',
                'value'         => $paymentAmount,

                'paymentFor'    => (int) ($row['paymentFor'] ?? 0),
                'paymentCount'  => (int) ($row['paymentCount'] ?? 0),
                'dealerCount'   => (int) ($row['dealerCount'] ?? 0),
                'paymentAmount' => $paymentAmount,
            ];
        })
        ->values()
        ->toArray();
}

private function paymentForNames(): array
{
    return [
        1  => 'Feed',
        2  => 'Chicks',
        3  => 'Live Bird',
        4  => 'Cull Bird',
        5  => 'Egg',
        7  => 'Fertilizer',
        11 => 'Wastage',
    ];
}

    private function transactionAmountSql(string $alias = 't'): string
{
    if (Schema::hasColumn('transactions', 'amount')) {
        return $this->sqlNum($alias . '.amount');
    }

    if (Schema::hasColumn('transactions', 'debit') && Schema::hasColumn('transactions', 'credit')) {
        $debit  = $this->sqlNum($alias . '.debit');
        $credit = $this->sqlNum($alias . '.credit');

        return "({$debit} + {$credit})";
    }

    if (Schema::hasColumn('transactions', 'debit')) {
        return $this->sqlNum($alias . '.debit');
    }

    if (Schema::hasColumn('transactions', 'credit')) {
        return $this->sqlNum($alias . '.credit');
    }

    if (Schema::hasColumn('transactions', 'debitAmount') && Schema::hasColumn('transactions', 'creditAmount')) {
        $debit  = $this->sqlNum($alias . '."debitAmount"');
        $credit = $this->sqlNum($alias . '."creditAmount"');

        return "({$debit} + {$credit})";
    }

    if (Schema::hasColumn('transactions', 'debitAmount')) {
        return $this->sqlNum($alias . '."debitAmount"');
    }

    if (Schema::hasColumn('transactions', 'creditAmount')) {
        return $this->sqlNum($alias . '."creditAmount"');
    }

    return '0';
    }

}
