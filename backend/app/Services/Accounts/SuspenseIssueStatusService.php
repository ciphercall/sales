<?php

namespace App\Services\Accounts;

use App\Models\SuspenseIssue;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SuspenseIssueStatusService
{
    private const VOUCHER_TYPE = 'SalesSuspenseIssue';

    public function updateStatus(int $id, array $payload): array
    {
        return DB::transaction(function () use ($id, $payload) {

            // 1. Lock Suspense Issue
            $data = SuspenseIssue::query()
                ->lockForUpdate()
                ->findOrFail($id);

            $oldStatus = $this->normalizeStatus($data->status);
            $newStatus = $this->normalizeStatus($payload['status']);

            // 2. Only Pending Records Can Transition
            if ($oldStatus !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => [
                        'Only pending suspense issues can change status.'
                    ],
                ]);
            }

            if (!in_array($newStatus, ['pending', 'approved', 'declined'], true)) {
                throw ValidationException::withMessages([
                    'status' => ['Invalid suspense issue status.'],
                ]);
            }

            // Pending -> Pending: No Change
            if ($newStatus === 'pending') {
                $data->load($this->relationships());

                return ['data' => $data];
            }

            // Block if any settlement exists
            if (
                DB::table('suspense_settlements')
                    ->where('suspense_id', $data->id)
                    ->exists()
            ) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Suspense issue has settlement records and cannot change status.'
                    ],
                ]);
            }

            if (
                (float) $data->settled_amount > 0 ||
                $data->settled_at !== null ||
                $data->paid_at !== null
            ) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Paid or settled suspense issue cannot change status.'
                    ],
                ]);
            }

            // 3. Decline
            if ($newStatus === 'declined') {

                $reason = trim(
                    (string) ($payload['rejection_reason'] ?? '')
                );

                if ($reason === '') {
                    throw ValidationException::withMessages([
                        'rejection_reason' => [
                            'Rejection reason is required.'
                        ],
                    ]);
                }

                $data->status = 'declined';
                $data->approved_amount = 0;
                $data->app_by = null;
                $data->approved_at = null;
                $data->paid_at = null;

                $data->rejected_at = now();
                $data->rejection_reason = $reason;

                $data->settled_amount = 0;
                $data->remaining_amount = 0;
                $data->settled_at = null;

                $data->save();

                $data->load($this->relationships());

                return ['data' => $data];
            }

            // ==========================================
            // 4. Approval Validation
            // ==========================================

            $approvedAmount = $payload['approved_amount'] ?? null;

            if (
                $approvedAmount === null ||
                !is_numeric($approvedAmount) ||
                (float) $approvedAmount <= 0
            ) {
                throw ValidationException::withMessages([
                    'approved_amount' => [
                        'Approved amount must be greater than zero.'
                    ],
                ]);
            }

            if (
                (float) $approvedAmount >
                (float) $data->requested_amount
            ) {
                throw ValidationException::withMessages([
                    'approved_amount' => [
                        'Approved amount cannot exceed requested amount.'
                    ],
                ]);
            }

            if (empty($data->company_id)) {
                throw ValidationException::withMessages([
                    'company_id' => [
                        'Company is required for approval.'
                    ],
                ]);
            }

            if (empty($data->sales_employee_id)) {
                throw ValidationException::withMessages([
                    'sales_employee_id' => [
                        'Sales employee is required.'
                    ],
                ]);
            }

            if (empty($data->receive_account_head_id)) {
                throw ValidationException::withMessages([
                    'receive_account_head_id' => [
                        'Employee suspense ledger is required.'
                    ],
                ]);
            }

            $paymentHeadId = $payload['payment_head_id']
                ?? $data->payment_head_id;

            if (empty($paymentHeadId)) {
                throw ValidationException::withMessages([
                    'payment_head_id' => [
                        'Payment head ledger is required.'
                    ],
                ]);
            }

            // ==========================================
            // 5. Validate Accounting Ledgers
            // ==========================================

            $receiveLedgerId = (int) $data->receive_account_head_id;
            $paymentLedgerId = (int) $paymentHeadId;

            if ($receiveLedgerId === $paymentLedgerId) {
                throw ValidationException::withMessages([
                    'payment_head_id' => [
                        'Employee ledger and payment ledger cannot be same.'
                    ],
                ]);
            }

            // Lock in consistent order to reduce deadlocks
            $ledgers = DB::table('account_ledger_name')
                ->whereIn('id', [
                    $receiveLedgerId,
                    $paymentLedgerId
                ])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $employeeLedger = $ledgers->get($receiveLedgerId);
            $paymentLedger = $ledgers->get($paymentLedgerId);

            if (
                !$employeeLedger ||
                $employeeLedger->partyType !== 'E' ||
                (string) $employeeLedger->partyId !==
                    (string) $data->sales_employee_id
            ) {
                throw ValidationException::withMessages([
                    'receive_account_head_id' => [
                        'Invalid sales employee suspense ledger.'
                    ],
                ]);
            }

            // Existing Transport accounting rule:
            // Payment ledger must be bank ledger (partyType B).
            if (
                !$paymentLedger ||
                $paymentLedger->partyType !== 'B'
            ) {
                throw ValidationException::withMessages([
                    'payment_head_id' => [
                        'Selected payment head must be a bank ledger.'
                    ],
                ]);
            }

            // ==========================================
            // 6. Prevent Duplicate Accounting Posting
            // ==========================================

            $existingTransactions = DB::table('transactions')
                ->where('voucherNo', $data->voucher_number)
                ->where('voucherType', self::VOUCHER_TYPE)
                ->exists();

            if ($existingTransactions) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Accounting transaction already exists for this voucher.'
                    ],
                ]);
            }

            // ==========================================
            // 7. Update Suspense Issue
            // ==========================================

            $userId = auth()->id();
            $now = now();

            $amount = (float) $approvedAmount;

            $data->approved_amount = $approvedAmount;

            if (array_key_exists('payment_method', $payload)) {
                $data->payment_method = $payload['payment_method'];
            }

            $data->payment_head_id = $paymentLedgerId;

            if (array_key_exists('payment_reference', $payload)) {
                $data->payment_reference =
                    $payload['payment_reference'];
            }

            $data->status = 'approved';

            $data->app_by = $userId;
            $data->approved_at = $now;

            // Approval here also confirms disbursement
            $data->paid_at = $now;

            $data->rejected_at = null;
            $data->rejection_reason = null;

            $data->settled_amount = 0;
            $data->remaining_amount = $approvedAmount;
            $data->settled_at = null;

            $data->save();

            // ==========================================
            // 8. Create Double Entry Transactions
            // ==========================================

            $note = 'Sales Suspense Issue'
                . ' | Employee ID: ' . $data->sales_employee_id
                . ' | Voucher: ' . $data->voucher_number;

            $common = [
                'companyId' => $data->company_id,
                'voucherNo' => $data->voucher_number,
                'voucherType' => self::VOUCHER_TYPE,
                'voucherDate' => $data->issue_date,
                'status' => 1,
                'createdBy' => $userId,
                'modifiedBy' => $userId,
                'created_at' => $now,
                'updated_at' => $now,
            ];

            DB::table('transactions')->insert([

                // Debit Employee Suspense Ledger
                array_merge($common, [
                    'chartOfHeadId' => $receiveLedgerId,
                    'note' => $note . ' | DR employee advance',
                    'debit' => $amount,
                    'credit' => 0,
                ]),

                // Credit Bank Ledger
                array_merge($common, [
                    'chartOfHeadId' => $paymentLedgerId,
                    'note' => $note . ' | CR bank',
                    'debit' => 0,
                    'credit' => $amount,
                ]),
            ]);

            // ==========================================
            // 9. Update Ledger Balances
            // ==========================================

            DB::table('account_ledger_name')
                ->where('id', $receiveLedgerId)
                ->increment('current_balance', $amount);

            DB::table('account_ledger_name')
                ->where('id', $paymentLedgerId)
                ->decrement('current_balance', $amount);

            // ==========================================
            // 10. Return Updated Record
            // ==========================================

            $data->load($this->relationships());

            return ['data' => $data];

        }, 3);
    }

    private function normalizeStatus(?string $status): string
    {
        return strtolower(trim((string) $status));
    }

    private function relationships(): array
    {
        return [
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ];
    }
}
