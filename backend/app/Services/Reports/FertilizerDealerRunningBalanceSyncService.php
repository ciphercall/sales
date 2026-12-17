<?php

namespace App\Services\Reports;

use App\Models\AccountLedgerName;
use Illuminate\Support\Facades\DB;

class FertilizerDealerRunningBalanceSyncService
{
    public function __construct(
        private FertilizerDealerSaleReportService $reportService
    ) {}

    public function sync(
        ?string $startDate = null,
        ?string $endDate = null,
        array $dealerIds = [],
        array $depotIds = []
    ): array {
        $report = $this->reportService->getSummary(
            $startDate,
            $endDate,
            $dealerIds,
            $depotIds
        );

        $rows = collect($report['rows'] ?? []);

        $eligibleRows = $rows->filter(function ($row) {
            return (int) ($row['chartOfHeadId'] ?? 0) > 0;
        })->values();

        $changeRows = $eligibleRows->filter(function ($row) {
            $current = round((float) ($row['currentBalance'] ?? 0), 2);
            $running = round((float) ($row['ledgerRunningBalance'] ?? 0), 2);

            return $current !== $running;
        })->values();

        $sameRows = $eligibleRows->filter(function ($row) {
            $current = round((float) ($row['currentBalance'] ?? 0), 2);
            $running = round((float) ($row['ledgerRunningBalance'] ?? 0), 2);

            return $current === $running;
        })->values();

        $updatedRows = [];

        DB::transaction(function () use ($changeRows, &$updatedRows) {
            foreach ($changeRows as $row) {
                $chartOfHeadId = (int) ($row['chartOfHeadId'] ?? 0);
                if ($chartOfHeadId <= 0) {
                    continue;
                }

                $ledger = AccountLedgerName::lockForUpdate()->find($chartOfHeadId);
                if (!$ledger) {
                    continue;
                }

                $oldBalance = round((float) ($ledger->current_balance ?? 0), 2);
                $newBalance = round((float) ($row['ledgerRunningBalance'] ?? 0), 2);

                if ($oldBalance === $newBalance) {
                    continue;
                }

                $ledger->current_balance = $newBalance;
                $ledger->save();

                $updatedRows[] = [
                    'dealerId'              => (int) ($row['dealerId'] ?? 0),
                    'tradeName'             => (string) ($row['tradeName'] ?? ''),
                    'chartOfHeadId'         => $chartOfHeadId,
                    'oldCurrentBalance'     => $oldBalance,
                    'ledgerRunningBalance'  => $newBalance,
                    'updatedCurrentBalance' => $newBalance,
                ];
            }
        });

        return [
            'totalRows'    => $rows->count(),
            'eligibleRows' => $eligibleRows->count(),
            'changeCount'  => $changeRows->count(),
            'updatedCount' => count($updatedRows),
            'sameCount'    => $sameRows->count(),
            'skippedCount' => $changeRows->count() - count($updatedRows),
            'updatedRows'  => $updatedRows,
        ];
    }
}
