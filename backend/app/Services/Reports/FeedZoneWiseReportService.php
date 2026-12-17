<?php

namespace App\Services\Reports;

use App\Models\Dealer;
use App\Models\CompanyAndDealerBasedTransactionView;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class FeedZoneWiseReportService
{
    // Confirm with commission_products data: yearlyTargetQuantity is assumed to be in tonnes.
    private const YEARLY_TARGET_UNIT = 'ton';

    public function __construct(private readonly FeedDealerCommissionSummaryService $dealerSummary) {}

    public function getReport(string $startDate, string $endDate, ?int $zoneId = null, ?int $dealerId = null): array
    {
        // The business zone is the dealer's current zone (not the order's sales/depot point).
        $dealerQuery = Dealer::query()->select('id', 'zoneId', 'tradeName', 'dealerCode', 'phone');
        if ($zoneId !== null) $dealerQuery->where('zoneId', $zoneId);
        if ($dealerId !== null) $dealerQuery->where('id', $dealerId);
        $dealers = $dealerQuery->get()->keyBy('id');
        $dealerIds = $dealers->keys()->map(fn ($id) => (int) $id)->all();

        if (!$dealerIds) return $this->emptyResult($startDate, $endDate, $zoneId, $dealerId);

        // Preserve the current feed commission report's approved-order, category 5,
        // quantity, bag, sale amount, cash-back, and ledger balance calculations.
        $summary = $this->dealerSummary->getSummary($startDate, $endDate, $dealerIds, [], 5);
        $saleRows = collect($summary['rows'] ?? [])->map(fn ($row) => (array) $row);

        $zoneNames = $this->zoneNames();
        $zones = [];
        foreach ($dealers as $dealer) {
            $key = $this->zoneKey($dealer->zoneId);
            if (!isset($zones[$key])) {
                $zones[$key] = $this->baseZone($dealer->zoneId, $zoneNames);
            }
            $zones[$key]['registeredDealerCount']++;
        }

        // Match existing sale-based commission report: only selling dealers contribute to zone YT.
        $targetMap = $this->dealerTargets($dealerIds);

        $ledgerIds = $saleRows->pluck('chartOfHeadId')->filter()->unique()->values()->all();
        $commissions = $this->ledgerCommission($ledgerIds, $startDate, $endDate);

        $sellingDealerIds = [];

        foreach ($saleRows as $row) {
            $dealer = $dealers->get((int) ($row['dealerId'] ?? 0));
            if (!$dealer) continue;
            $sellingDealerIds[(int) $dealer->id] = true;
            $key = $this->zoneKey($dealer->zoneId);
            $zone = &$zones[$key];
            $ledger = $commissions->get((int) ($row['chartOfHeadId'] ?? 0));
            $credit = (float) ($ledger->commission_credit ?? 0);
            $debit = (float) ($ledger->commission_debit ?? 0);
            $received = collect($row['companyWiseReceived'] ?? [])->sum(function ($company) {
                $entry = (array) $company;
                return (int) ($entry['companyId'] ?? 0) === 2 ? (float) ($entry['amount'] ?? 0) : 0;
            });
            $sale = (float) ($row['totalSaleAmount'] ?? 0);
            $qty = (float) ($row['totalSaleQtyKg'] ?? 0);
            $bag = (float) ($row['totalSaleQtyBag'] ?? 0);

            $dealerMonthlyTarget = (float) ($targetMap[(int) $dealer->id]['monthly'] ?? 0);
            $yearlyTargetRaw = (float) ($targetMap[(int) $dealer->id]['yearly'] ?? 0);
            $zone['monthlyTargetQuantity'] += $dealerMonthlyTarget;
            $zone['yearlyTargetQuantity'] += $yearlyTargetRaw;
            if ($dealerMonthlyTarget > 0 || $yearlyTargetRaw > 0) $zone['targetDealerCount']++;
            $yearlyTargetRaw = (float) ($targetMap[(int) $dealer->id]['yearly'] ?? 0);
            $yearlyTargetTon = $this->annualTargetTon($yearlyTargetRaw);
            $dealerSaleTon = $qty / 1000;

            $dealerLine = array_merge($row, [
                'hasSales' => true,
                'zoneId' => $dealer->zoneId === null ? null : (int) $dealer->zoneId,
                'zoneName' => $zone['zoneName'],
                'totalSaleQtyTon' => round($qty / 1000, 3),
                'monthlyTargetQuantity' => (float) ($targetMap[(int) $dealer->id]['monthly'] ?? 0),
                'yearlyTargetQuantity' => $yearlyTargetRaw,
                'yearlyTargetTon' => round($yearlyTargetTon, 3),
                'periodTargetQuantity' => round($yearlyTargetTon, 3),
                'achievementPercent' => $yearlyTargetTon > 0 ? round($dealerSaleTon / $yearlyTargetTon * 100, 2) : null,
                'remainingTargetQuantity' => round($dealerSaleTon - $yearlyTargetTon, 3),
                'companyWiseReceived' => collect($row['companyWiseReceived'] ?? [])
                    ->filter(fn ($c) => (int) (((array) $c)['companyId'] ?? 0) === 2)->values()->all(),
                'companyWiseReceivedTotal' => round($received, 2),
                'dueAmount' => round($sale - $received, 2),
                'commissionCredit' => round($credit, 2),
                'commissionDebit' => round($debit, 2),
                'commissionTotal' => round($credit - $debit, 2),
            ]);
            $zone['dealers'][] = $dealerLine;
            $zone['sellingDealerCount']++;
            foreach (['totalSaleQtyKg' => $qty, 'totalSaleQtyBag' => $bag, 'totalSaleAmount' => $sale,
                      'companyWiseReceivedTotal' => $received, 'dueAmount' => $sale - $received,
                      'commissionCredit' => $credit, 'commissionDebit' => $debit,
                      'commissionTotal' => $credit - $debit] as $column => $value) {
                $zone[$column] += $value;
            }
            foreach (['dueLimit', 'currentBalance', 'ledgerRunningBalance',
                      'currentProductAmount', 'incentiveCashBack', 'productCount'] as $column) {
                $zone[$column] += (float) ($row[$column] ?? 0);
            }
            unset($zone);
        }

        // All zone dealers must appear, even when they have no feed sales in the date range.
        // Financial balances for these no-sale dealers are NOT available from the sale-based
        // getSummary() API, so return null rather than falsely reporting a zero balance.
        foreach ($dealers as $dealer) {
            $did = (int) $dealer->id;
            if (isset($sellingDealerIds[$did])) continue;

            $key = $this->zoneKey($dealer->zoneId);
            $target = $targetMap[$did] ?? ['monthly' => 0, 'yearly' => 0];
            $zones[$key]['dealers'][] = [
                'dealerId' => $did,
                'tradeName' => $dealer->tradeName,
                'dealerCode' => $dealer->dealerCode,
                'phone' => $dealer->phone,
                'zoneId' => $dealer->zoneId === null ? null : (int) $dealer->zoneId,
                'zoneName' => $zones[$key]['zoneName'],
                'hasSales' => false,
                'salesPersons' => [],
                'reportDate' => null,
                'totalSaleQtyKg' => 0,
                'totalSaleQtyTon' => 0,
                'totalSaleQtyBag' => 0,
                'totalSaleAmount' => 0,
                'monthlyTargetQuantity' => (float) $target['monthly'],
                'yearlyTargetQuantity' => (float) $target['yearly'],
                'yearlyTargetTon' => round($this->annualTargetTon((float) $target['yearly']), 3),
                'periodTargetQuantity' => round($this->annualTargetTon((float) $target['yearly']), 3),
                'achievementPercent' => (float) $target['yearly'] > 0 ? 0.0 : null,
                'remainingTargetQuantity' => round(-$this->annualTargetTon((float) $target['yearly']), 3),
                'companyWiseReceived' => [],
                'companyWiseReceivedTotal' => null,
                'dueAmount' => null,
                'dueLimit' => null,
                'currentBalance' => null,
                'ledgerRunningBalance' => null,
                'commissionCredit' => null,
                'commissionDebit' => null,
                'commissionTotal' => null,
                'incentiveCashBack' => null,
                'currentProductAmount' => null,
                'productCount' => 0,
            ];
        }

        foreach ($zones as &$zone) {
            $zone['yearlyTargetTon'] = round($this->annualTargetTon((float) $zone['yearlyTargetQuantity']), 3);
            $zone['periodTargetQuantity'] = $zone['yearlyTargetTon']; // legacy frontend key
            $target = $zone['yearlyTargetTon'];
            $actual = $zone['totalSaleQtyKg'] / 1000;
            $zone['achievementPercent'] = $target > 0 ? round($actual / $target * 100, 2) : null;
            $zone['remainingTargetQuantity'] = round($actual - $target, 3);
            $zone['totalSaleQtyTon'] = round($actual, 3);
            $zone['averageSalePricePerBag'] = $zone['totalSaleQtyBag'] > 0
                ? round($zone['totalSaleAmount'] / $zone['totalSaleQtyBag'], 2) : null;
            $zone['averageSalePricePerKg'] = $zone['totalSaleQtyKg'] > 0
                ? round($zone['totalSaleAmount'] / $zone['totalSaleQtyKg'], 4) : null;
            $zone['dealers'] = collect($zone['dealers'])
                ->sortBy([['totalSaleAmount', 'desc'], ['tradeName', 'asc']])
                ->values()->all();
            foreach (['totalSaleQtyKg', 'totalSaleQtyBag', 'totalSaleAmount', 'dueAmount',
                      'companyWiseReceivedTotal', 'commissionTotal', 'commissionCredit', 'commissionDebit',
                      'dueLimit', 'currentBalance', 'ledgerRunningBalance', 'currentProductAmount',
                      'incentiveCashBack'] as $field) $zone[$field] = round($zone[$field], 2);
        }
        unset($zone);

        $rows = collect(array_values($zones))->sortByDesc('totalSaleAmount')->values();
        $totals = ['zones' => $rows->count()];
        foreach (['registeredDealerCount', 'sellingDealerCount', 'targetDealerCount', 'totalSaleQtyKg',
                  'totalSaleQtyBag', 'totalSaleAmount', 'companyWiseReceivedTotal', 'dueAmount',
                  'commissionCredit', 'commissionDebit', 'commissionTotal', 'monthlyTargetQuantity',
                  'yearlyTargetQuantity', 'periodTargetQuantity', 'remainingTargetQuantity',
                  'dueLimit', 'currentBalance', 'ledgerRunningBalance', 'currentProductAmount',
                  'incentiveCashBack'] as $field) {
            $totals[$field] = round((float) $rows->sum($field), 2);
        }
        $totals['totalSaleQtyTon'] = round($totals['totalSaleQtyKg'] / 1000, 3);
        $totals['yearlyTargetTon'] = round($this->annualTargetTon((float) $totals['yearlyTargetQuantity']), 3);
        $totals['periodTargetQuantity'] = $totals['yearlyTargetTon'];
        $totals['remainingTargetQuantity'] = round($totals['totalSaleQtyTon'] - $totals['yearlyTargetTon'], 3);
        $totals['achievementPercent'] = $totals['yearlyTargetTon'] > 0
            ? round($totals['totalSaleQtyTon'] / $totals['yearlyTargetTon'] * 100, 2) : null;
        $totals['averageSalePricePerBag'] = $totals['totalSaleQtyBag'] > 0
            ? round($totals['totalSaleAmount'] / $totals['totalSaleQtyBag'], 2) : null;

        $sold = $rows->filter(fn ($z) => $z['sellingDealerCount'] > 0);
        $max = $sold->sortByDesc('totalSaleAmount')->first();
        $min = $sold->sortBy('totalSaleAmount')->first();
        $leader = fn ($z) => $z ? [
            'zoneId' => $z['zoneId'], 'zoneName' => $z['zoneName'],
            'totalSaleAmount' => $z['totalSaleAmount'], 'totalSaleQtyKg' => $z['totalSaleQtyKg'],
            'totalSaleQtyTon' => $z['totalSaleQtyTon'],
        ] : null;

        return [
            'filters' => ['startDate' => $startDate, 'endDate' => $endDate,
                          'zoneId' => $zoneId ?? 'all', 'dealerId' => $dealerId ?? 'all', 'categoryId' => 5],
            'targetMethod' => 'Latest approved commission YT (full annual target) vs selected date-range feed sales. Target unit: '.self::YEARLY_TARGET_UNIT.'.',
            'targetUnit' => 'Ton',
            'targetScope' => 'sellingDealers',
            'rankedBy' => 'totalSaleAmount',
            'totals' => $totals,
            'ranking' => ['maxSaleZone' => $leader($max), 'minSaleZone' => $leader($min)],
            'data' => $rows->all(),
        ];
    }

    private function annualTargetTon(float $value): float
    {
        return self::YEARLY_TARGET_UNIT === 'kg' ? $value / 1000 : $value;
    }

    private function dealerTargets(array $dealerIds): array
    {
        // Separate target query prevents loss of zones/dealers that made zero sales.
        $records = DB::table('commissions as c')
            ->join('commission_products as cp', 'cp.commissionId', '=', 'c.id')
            ->whereIn('c.dealerId', $dealerIds)
            ->whereRaw('LOWER(TRIM(c.status::text)) = ?', ['approved'])
            ->whereRaw('c.id = (SELECT MAX(c2.id) FROM commissions c2 WHERE c2."dealerId" = c."dealerId" AND LOWER(TRIM(c2.status::text)) = ?)', ['approved'])
            ->whereRaw("COALESCE(LOWER(NULLIF(TRIM(to_jsonb(cp)->>'productStatus'), '')), 'active') IN ('active','approved','valid','1','2')")
            ->selectRaw('c."dealerId" AS dealer_id')
            ->selectRaw("SUM(COALESCE(NULLIF(to_jsonb(cp)->>'monthlyTargetQuantity','')::numeric,0)) AS monthly")
            ->selectRaw("SUM(COALESCE(NULLIF(to_jsonb(cp)->>'yearlyTargetQuantity','')::numeric,0)) AS yearly")
            ->groupBy('c.dealerId')->get();

        return $records->mapWithKeys(fn ($r) => [(int) $r->dealer_id => [
            'monthly' => (float) $r->monthly, 'yearly' => (float) $r->yearly,
        ]])->all();
    }

    private function ledgerCommission(array $ledgerIds, string $start, string $end): Collection
    {
        if (!$ledgerIds) return collect();
        return CompanyAndDealerBasedTransactionView::query()
            ->whereIn('chartOfHeadId', $ledgerIds)
            ->whereIn('voucherType', ['FeedSaleCommission', 'FeedSaleCommissionReturnAdjust'])
            ->whereDate('voucherDate', '>=', $start)
            ->whereDate('voucherDate', '<=', $end)
            ->where(fn ($q) => $q->where('companyId', 2)->orWhereNull('companyId'))
            ->selectRaw('"chartOfHeadId", SUM(CASE WHEN "voucherType" = ? THEN COALESCE(credit,0) ELSE 0 END) AS commission_credit, SUM(CASE WHEN "voucherType" = ? THEN COALESCE(debit,0) ELSE 0 END) AS commission_debit',
                ['FeedSaleCommission', 'FeedSaleCommissionReturnAdjust'])
            ->groupBy('chartOfHeadId')->get()->keyBy('chartOfHeadId');
    }

    private function zoneNames(): array
    {
        if (!Schema::hasTable('zones')) return [];
        $nameColumn = collect(['name', 'zoneName', 'nameEn'])->first(fn ($col) => Schema::hasColumn('zones', $col));
        if (!$nameColumn) return [];
        return DB::table('zones')->pluck($nameColumn, 'id')->all();
    }

    private function baseZone(mixed $id, array $names): array
    {
        $zoneId = $id === null ? null : (int) $id;
        $row = ['zoneId' => $zoneId, 'zoneName' => $zoneId === null ? 'Unassigned' : ($names[$zoneId] ?? 'Zone '.$zoneId), 'dealers' => []];
        foreach (['registeredDealerCount','sellingDealerCount','targetDealerCount','productCount',
                  'totalSaleQtyKg','totalSaleQtyBag','totalSaleAmount','companyWiseReceivedTotal',
                  'dueAmount','commissionCredit','commissionDebit','commissionTotal','monthlyTargetQuantity',
                  'yearlyTargetQuantity','dueLimit','currentBalance','ledgerRunningBalance',
                  'currentProductAmount','incentiveCashBack'] as $key) $row[$key] = 0;
        return $row;
    }

    private function zoneKey(mixed $id): string { return $id === null ? 'unassigned' : (string) $id; }

    private function emptyResult(string $start, string $end, ?int $zone, ?int $dealer): array
    {
        return ['filters' => ['startDate' => $start, 'endDate' => $end,
                'zoneId' => $zone ?? 'all', 'dealerId' => $dealer ?? 'all', 'categoryId' => 5],
                'totals' => ['zones' => 0], 'ranking' => ['maxSaleZone' => null, 'minSaleZone' => null], 'data' => []];
    }
}
