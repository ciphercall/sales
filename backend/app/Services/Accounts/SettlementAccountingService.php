<?php

namespace App\Services\Accounts;

use App\Models\SuspenseIssue;
use App\Models\SuspenseSettlement;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SettlementAccountingService
{
    private const VOUCHER_TYPE = 'SalesSuspenseSettlement';

    /** Must be called inside the same DB transaction that locks issue and settlement. */
    public function postOnSettled(SuspenseSettlement $settlement): void
    {
        $issue = SuspenseIssue::query()->lockForUpdate()->findOrFail($settlement->suspense_id);
        $details = $settlement->details()->get();
        $companyId = (int) $issue->company_id;
        $employeeLedgerId = (int) $issue->receive_account_head_id;
        $date = $settlement->settlement_date->format('Y-m-d');
        $voucherNo = 'SSS' . str_pad((string) $settlement->id, 8, '0', STR_PAD_LEFT);

        if ($issue->paid_at === null || !in_array($issue->status, ['approved', 'partially_settled'], true)) {
            throw ValidationException::withMessages(['suspense_id' => ['Issue must be approved and paid before settlement.']]);
        }
        if (!$companyId || !$employeeLedgerId) {
            throw ValidationException::withMessages(['suspense_id' => ['Issue company and employee advance ledger are required.']]);
        }
        if ((int) $settlement->company_id !== $companyId ||
            (int) $settlement->sales_employee_id !== (int) $issue->sales_employee_id ||
            (int) $settlement->sector_id !== (int) $issue->sector_id) {
            throw ValidationException::withMessages(['suspense_id' => ['Settlement and issue ownership do not match.']]);
        }

        $expenseCents = $details->where('source_type', 'sales_expense')
            ->sum(fn ($d) => $this->cents($d->amount));
        $availableCents = $this->cents($issue->remaining_amount);
        $snapshotCents = $this->cents($settlement->advance_amount);
        $cashReturnCents = $this->cents($settlement->cash_return_received);
        $cashPaidCents = $this->cents($settlement->cash_paid_to_employee);
        $expenseCleared = min($expenseCents, $snapshotCents);
        $payableCents = max($expenseCents - $snapshotCents, 0);
        $returnExpected = max($snapshotCents - $expenseCents, 0);

        if ($snapshotCents <= 0 || $snapshotCents > $availableCents) {
            throw ValidationException::withMessages(['advance_amount' => ['Settlement allocation exceeds current outstanding advance.']]);
        }
        if ($cashReturnCents > $returnExpected || $cashPaidCents > $payableCents) {
            throw ValidationException::withMessages(['amount' => ['Cash return/payment exceeds the respective expected amount.']]);
        }
        if ($expenseCents === 0 && $cashReturnCents === 0) {
            throw ValidationException::withMessages(['details' => ['Add an expense or actual cash return to settle.']]);
        }
        if (DB::table('transactions')->where('voucherNo', $voucherNo)
            ->where('voucherType', self::VOUCHER_TYPE)->exists()) {
            throw ValidationException::withMessages(['status' => ['Settlement accounting was already posted.']]);
        }

        $expenseHead = (int) $settlement->expense_head_id;
        $payableHead = (int) $settlement->payable_id;
        $returnHead = (int) $settlement->receivable_id;
        $paymentHead = (int) $settlement->payment_head_id;
        if ($expenseCents > 0 && !$expenseHead) {
            throw ValidationException::withMessages(['expense_head_id' => ['Expense ledger required.']]);
        }
        if ($payableCents > 0 && !$payableHead) {
            throw ValidationException::withMessages(['payable_id' => ['Employee payable ledger required for expenses above advance.']]);
        }
        if ($cashReturnCents > 0 && !$returnHead) {
            throw ValidationException::withMessages(['receivable_id' => ['Cash/bank receipt ledger required for return.']]);
        }
        if ($cashPaidCents > 0 && !$paymentHead) {
            throw ValidationException::withMessages(['payment_head_id' => ['Cash/bank payment ledger required for reimbursement.']]);
        }

        // Ledger IDs exist; lock in stable order. Do not assume a ledger ID belongs to the correct company.
        $ids = array_values(array_unique(array_filter([
            $employeeLedgerId, $expenseHead, $payableHead, $returnHead, $paymentHead,
        ])));
        sort($ids);
        $ledgers = DB::table('account_ledger_name')->whereIn('id', $ids)
            ->orderBy('id')->lockForUpdate()->get()->keyBy('id');
        if ($ledgers->count() !== count($ids)) {
            throw ValidationException::withMessages(['ledger' => ['One or more accounting ledgers do not exist.']]);
        }
        foreach ($ids as $ledgerId) {
            $ledger = $ledgers->get($ledgerId);
            if (isset($ledger->company_id) && $ledger->company_id !== null &&
                (int) $ledger->company_id !== $companyId) {
                throw ValidationException::withMessages(['ledger' => ['A ledger belongs to another company.']]);
            }
        }
        $employee = $ledgers->get($employeeLedgerId);
        if (($employee->partyType ?? null) !== 'E' ||
            (string) ($employee->partyId ?? '') !== (string) $issue->sales_employee_id) {
            throw ValidationException::withMessages(['receive_account_head_id' => ['Employee ledger mismatch.']]);
        }

        // Do not book the same referenced expense in two final settlements.
        $expenseIds = $details->where('source_type', 'sales_expense')->pluck('source_id')->filter()->values();
        if ($expenseIds->count() !== $expenseIds->unique()->count()) {
            throw ValidationException::withMessages(['details' => ['Repeated expense source in settlement.']]);
        }
        if ($expenseIds->isNotEmpty()) {
            $reused = DB::table('suspense_settlement_details as d')
                ->join('suspense_settlements as s', 's.id', '=', 'd.settlement_id')
                ->where('d.source_type', 'sales_expense')
                ->whereIn('d.source_id', $expenseIds->all())
                ->where('s.status', 'settled')->exists();
            if ($reused) {
                throw ValidationException::withMessages(['details' => ['An expense is already included in another settled voucher.']]);
            }
        }

        $entries = [];
        $add = function (int $ledgerId, int $debit, int $credit, string $note) use (&$entries, $companyId, $voucherNo, $date) {
            if (!$debit && !$credit) return;
            $entries[] = [
                'chartOfHeadId' => $ledgerId, 'companyId' => $companyId,
                'voucherNo' => $voucherNo, 'voucherType' => self::VOUCHER_TYPE,
                'voucherDate' => $date, 'note' => $note,
                'debit' => $this->amount($debit), 'credit' => $this->amount($credit),
                'status' => 1, 'createdBy' => auth()->id(), 'modifiedBy' => auth()->id(),
                'created_at' => now(), 'updated_at' => now(),
            ];
        };
        $base = 'Sales Suspense Settlement #' . $settlement->id;
        $add($expenseHead, $expenseCents, 0, $base . ' | DR expenses');
        $add($employeeLedgerId, 0, $expenseCleared, $base . ' | CR employee advance (expenses)');
        $add($payableHead, 0, $payableCents, $base . ' | CR employee payable');
        $add($returnHead, $cashReturnCents, 0, $base . ' | DR cash/bank received');
        $add($employeeLedgerId, 0, $cashReturnCents, $base . ' | CR employee advance (return)');
        $add($payableHead, $cashPaidCents, 0, $base . ' | DR employee payable paid');
        $add($paymentHead, 0, $cashPaidCents, $base . ' | CR cash/bank paid');

        $debits = array_sum(array_map(fn ($e) => $this->cents($e['debit']), $entries));
        $credits = array_sum(array_map(fn ($e) => $this->cents($e['credit']), $entries));
        if ($debits !== $credits) {
            throw ValidationException::withMessages(['amount' => ['Accounting journal is not balanced.']]);
        }
        DB::table('transactions')->insert($entries);

        // Matches the balance convention of the supplied issue status service.
        // Remove these updates if a transaction observer already maintains balances.
        foreach ($entries as $entry) {
            $net = $this->cents($entry['debit']) - $this->cents($entry['credit']);
            if ($net > 0) DB::table('account_ledger_name')->where('id', $entry['chartOfHeadId'])->increment('current_balance', $this->amount($net));
            if ($net < 0) DB::table('account_ledger_name')->where('id', $entry['chartOfHeadId'])->decrement('current_balance', $this->amount(-$net));
        }

        $cleared = $expenseCleared + $cashReturnCents;
        $issue->settled_amount = $this->amount($this->cents($issue->settled_amount) + $cleared);
        $issue->remaining_amount = $this->amount($availableCents - $cleared);
        if ($availableCents - $cleared === 0) {
            $issue->status = 'settled';
            $issue->settled_at = now();
        } else {
            $issue->status = 'partially_settled';
            $issue->settled_at = null;
        }
        $issue->save();
    }

    private function cents($value): int
    {
        return (int) round(((float) $value) * 100);
    }

    private function amount(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }
}
