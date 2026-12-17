<?php

namespace App\Services\Accounts;

use App\Models\SuspenseIssue;
use App\Models\ExpenditureVoucher;
use App\Models\SuspenseSettlement;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class SettlementStatusService
{
    public function __construct(
        private SettlementAccountingService $accountingService
    ) {}

    public function updateStatus(int $settlementId, string $status): SuspenseSettlement
    {
        return DB::transaction(function () use ($settlementId, $status) {
            // Preserve the existing primary-issue -> settlement lock ordering.
            $issueId = SuspenseSettlement::whereKey($settlementId)->value('suspense_id');

            if (!$issueId) {
                SuspenseSettlement::findOrFail($settlementId);
                throw ValidationException::withMessages([
                    'suspense_id' => ['Primary suspense issue is missing.'],
                ]);
            }

            SuspenseIssue::whereKey($issueId)
                ->lockForUpdate()
                ->firstOrFail();

            $settlement = SuspenseSettlement::query()
                ->lockForUpdate()
                ->findOrFail($settlementId);

            if ((int) $settlement->suspense_id !== (int) $issueId) {
                throw ValidationException::withMessages([
                    'suspense_id' => ['Settlement changed; please retry.'],
                ]);
            }

            $from = strtolower(trim((string) $settlement->status));
            $to = strtolower(trim($status));

            if (!in_array($to, ['approved', 'declined', 'settled'], true)) {
                throw ValidationException::withMessages([
                    'status' => ['Invalid target status.'],
                ]);
            }

            // Idempotent: do not repeat financial posting or row updates.
            if ($from === $to) {
                return $settlement->load($this->relations());
            }

            if (
                !in_array($from, ['pending', 'approved'], true) ||
                ($from === 'approved' && $to !== 'settled')
            ) {
                throw ValidationException::withMessages([
                    'status' => ['Status transition is not permitted.'],
                ]);
            }

            if ($to === 'approved' && $from !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => ['Only pending settlements can be approved.'],
                ]);
            }

            if ($to === 'declined' && $from !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => ['Only pending settlements can be declined.'],
                ]);
            }

            if ($to === 'settled') {
                // Existing accounting posting stays exactly once, in the same transaction.
                // If it throws, the status and every source-row update roll back.
                $this->accountingService->postOnSettled($settlement);

                // Only the suspense issues explicitly linked to this settlement.
                // Never mark ALL issues for this company / employee / sector.
                $this->markLinkedSuspenseIssuesAsSettled($settlement);
                $this->markLinkedExpenditureVouchersAsSettled($settlement);
            }

            $settlement->status = $to;
            $settlement->app_by = auth()->id();
            $settlement->approved_at = $to === 'declined' ? null : now();
            $settlement->save();

            return $settlement->load($this->relations());
        }, 3);
    }

    private function markLinkedSuspenseIssuesAsSettled(SuspenseSettlement $settlement): void
    {
        $issueIds = $settlement->details()
            ->where('source_type', 'suspense_issue')
            ->whereNotNull('source_id')
            ->pluck('source_id')
            ->map(fn ($id) => (int) $id)
            ->push((int) $settlement->suspense_id)
            ->filter(fn ($id) => $id > 0)
            ->unique()
            ->sort()
            ->values()
            ->all();

        if (empty($issueIds)) {
            throw ValidationException::withMessages([
                'suspense_ids' => ['No suspense issues linked to this settlement.'],
            ]);
        }

        $issues = SuspenseIssue::query()
            ->whereIn('id', $issueIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($issues->count() !== count($issueIds)) {
            throw ValidationException::withMessages([
                'suspense_ids' => ['One or more linked suspense issues no longer exist.'],
            ]);
        }

        $table = (new SuspenseIssue())->getTable();
        $now = now();
        $userId = auth()->id();

        foreach ($issues as $issue) {
            if (
                (int) $issue->company_id !== (int) $settlement->company_id ||
                (int) $issue->sector_id !== (int) $settlement->sector_id ||
                (int) $issue->sales_employee_id !== (int) $settlement->sales_employee_id
            ) {
                throw ValidationException::withMessages([
                    'suspense_ids' => ["Linked issue {$issue->id} does not match this settlement."],
                ]);
            }

            $oldStatus = strtolower(trim((string) $issue->status));
            if (!in_array($oldStatus, ['approved', 'partially_settled', 'settled'], true)) {
                throw ValidationException::withMessages([
                    'suspense_ids' => ["Issue {$issue->id} has invalid status for settlement."],
                ]);
            }

            if ($oldStatus === 'settled') {
                continue;
            }

            $values = ['status' => 'settled'];

            if (Schema::hasColumn($table, 'settled_at')) {
                $values['settled_at'] = $now;
            }
            if (Schema::hasColumn($table, 'updated_at')) {
                $values['updated_at'] = $now;
            }
            if (Schema::hasColumn($table, 'modifiedBy')) {
                $values['modifiedBy'] = $userId;
            }
            if (Schema::hasColumn($table, 'modified_by')) {
                $values['modified_by'] = $userId;
            }

            DB::table($table)->where('id', $issue->id)->update($values);
        }

    }

    /**
     * Transport trip_expenses-style status propagation for SALES.
     * Only expenses linked to this one settlement may be marked settled.
     */
    private function markLinkedExpenditureVouchersAsSettled(
        SuspenseSettlement $settlement
    ): void {
        $detailIds = $settlement->details()
            ->whereIn('source_type', ['sales_expense', 'expense_voucher'])
            ->whereNotNull('source_id')
            ->pluck('source_id')
            ->map(fn ($id) => (int) $id);

        $linkedIds = ExpenditureVoucher::query()
            ->where('settlement_id', $settlement->id)
            ->pluck('id')
            ->map(fn ($id) => (int) $id);

        $voucherIds = $detailIds->merge($linkedIds)
            ->filter(fn ($id) => $id > 0)
            ->unique()
            ->sort()
            ->values()
            ->all();

        // A settlement can be return-only and have no expense vouchers.
        if (empty($voucherIds)) {
            return;
        }

        $vouchers = ExpenditureVoucher::query()
            ->whereIn('id', $voucherIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($vouchers->count() !== count($voucherIds)) {
            throw ValidationException::withMessages([
                'expenses' => ['One or more linked expense vouchers are missing.'],
            ]);
        }

        $table = (new ExpenditureVoucher())->getTable();
        $now = now();
        $userId = auth()->id();

        foreach ($vouchers as $voucher) {
            if (
                (int) $voucher->companyId !== (int) $settlement->company_id ||
                (
                    $voucher->sectorId !== null &&
                    (int) $voucher->sectorId !== (int) $settlement->sector_id
                )
            ) {
                throw ValidationException::withMessages([
                    'expenses' => ["Expense {$voucher->voucherNo} belongs to another company/sector."],
                ]);
            }

            if (
                $voucher->settlement_id !== null &&
                (int) $voucher->settlement_id !== (int) $settlement->id
            ) {
                throw ValidationException::withMessages([
                    'expenses' => ["Expense {$voucher->voucherNo} is linked to another settlement."],
                ]);
            }

            $oldStatus = strtolower(trim((string) $voucher->status));

            if ($oldStatus === 'settled') {
                continue;
            }

            if ($oldStatus !== 'approved') {
                throw ValidationException::withMessages([
                    'expenses' => ["Expense {$voucher->voucherNo} must be approved before settlement."],
                ]);
            }

            $values = ['status' => 'settled'];

            if (Schema::hasColumn($table, 'settled_at')) {
                $values['settled_at'] = $now;
            }
            if (Schema::hasColumn($table, 'updated_at')) {
                $values['updated_at'] = $now;
            }
            if (Schema::hasColumn($table, 'modifiedBy')) {
                $values['modifiedBy'] = $userId;
            }
            if (Schema::hasColumn($table, 'modified_by')) {
                $values['modified_by'] = $userId;
            }

            DB::table($table)
                ->where('id', $voucher->id)
                ->update($values);
        }
    }

    private function relations(): array
    {
        return [
            'company', 'sector', 'employee', 'suspense', 'details',
            'accountLedgerName', 'bank', 'expenseLedger',
            'payableLedger', 'receivableLedger', 'createdBy', 'approvedBy',
        ];
    }
}
