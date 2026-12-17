<?php

namespace App\Http\Controllers\Api\SuspenseSettlement;

use App\Http\Controllers\Controller;
use App\Http\Resources\SuspenseSettlement\SuspenseSettlementResource;
use App\Models\SuspenseIssue;
use App\Models\ExpenditureVoucher;
use App\Models\SuspenseSettlement;
use App\Models\SuspenseSettlementDetail;
use App\Services\Accounts\SettlementStatusService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SuspenseSettlementController extends Controller
{
    private const RELATIONS = [
        'company', 'sector', 'employee', 'suspense', 'details',
        'details.suspenseIssue', 'expenses.items.ledger', 'expenses.items.employee',
        'accountLedgerName', 'bank', 'expenseLedger',
        'payableLedger', 'receivableLedger', 'createdBy', 'approvedBy',
    ];

    public function index(Request $r)
    {
        $filters = $r->validate([
            'company_id' => ['nullable'],
            'sector_id' => ['nullable'],
            'sales_employee_id' => ['nullable'],
            'suspense_id' => ['nullable', 'integer', 'min:1'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'status' => ['nullable', 'string', Rule::in(['all','pending','approved','declined','settled'])],
            'limit' => ['nullable', 'integer', 'min:1', 'max:500'],
        ]);

        $query = SuspenseSettlement::query();
        foreach (['company_id', 'sector_id', 'sales_employee_id'] as $column) {
            $ids = $this->ids($filters[$column] ?? null);
            if ($ids) $query->whereIn($column, $ids);
        }
        if (!empty($filters['suspense_id'])) $query->where('suspense_id', $filters['suspense_id']);
        if (!empty($filters['start_date'])) $query->whereDate('settlement_date', '>=', $filters['start_date']);
        if (!empty($filters['end_date'])) $query->whereDate('settlement_date', '<=', $filters['end_date']);

        $statusCounts = (clone $query)->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')->pluck('total', 'status')->map(fn ($n) => (int) $n)->all();
        $totalStatus = ['all' => array_sum($statusCounts)] + $statusCounts;
        $summary = (clone $query)->selectRaw('
            COALESCE(SUM(advance_amount),0) AS total_advance_amount,
            COALESCE(SUM(expense_total),0) AS total_expense_amount,
            COALESCE(SUM(used_total),0) AS total_used_amount,
            COALESCE(SUM(return_amount),0) AS total_return_amount,
            COALESCE(SUM(payable_amount),0) AS total_payable_amount,
            COALESCE(SUM(cash_return_received),0) AS total_cash_return_received,
            COALESCE(SUM(cash_paid_to_employee),0) AS total_cash_paid_to_employee
        ')->first();
        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $query->where('status', $filters['status']);
        }
        $rows = $query->with(self::RELATIONS)->orderByDesc('id')
            ->paginate((int) ($filters['limit'] ?? 50))->appends($r->query());

        return SuspenseSettlementResource::collection($rows)->additional([
            'success' => true,
            'meta' => [
                'totalStatus' => $totalStatus,
                'totalAdvanceAmount' => (float) $summary->total_advance_amount,
                'totalExpenseAmount' => (float) $summary->total_expense_amount,
                'totalUsedAmount' => (float) $summary->total_used_amount,
                'totalReturnAmount' => (float) $summary->total_return_amount,
                'totalPayableAmount' => (float) $summary->total_payable_amount,
                'totalCashReturnReceived' => (float) $summary->total_cash_return_received,
                'totalCashPaidToEmployee' => (float) $summary->total_cash_paid_to_employee,
            ],
        ]);
    }


    public function store0000000(Request $r)
{
    $payload = $this->validatedPayload($r);

    $settlement = DB::transaction(function () use ($payload) {

        $issues = SuspenseIssue::query()
            ->whereIn('id', $payload['suspense_ids'])
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($issues->count() !== count($payload['suspense_ids'])) {
            throw ValidationException::withMessages([
                'suspense_ids' => ['Invalid suspense issue selection.'],
            ]);
        }

        foreach ($issues as $issue) {
            $this->assertIssueReady($issue);
        }

        if (
            $issues->pluck('company_id')->unique()->count() !== 1 ||
            $issues->pluck('sector_id')->unique()->count() !== 1 ||
            $issues->pluck('sales_employee_id')->unique()->count() !== 1 ||
            $issues->pluck('receive_account_head_id')->unique()->count() !== 1
        ) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'Selected suspense issues must belong to the same company, sector, employee and suspense ledger.'
                ],
            ]);
        }

        return $this->writeSettlement(null, $issues, $payload);

    }, 3);

    return response()->json([
        'success' => true,
        'message' => 'Suspense settlement created.',
        'data' => new SuspenseSettlementResource(
            $settlement->load(self::RELATIONS)
        ),
    ], 201);
}


public function store(Request $r)
{
    $payload = $this->validatedPayload($r);

    $settlement = DB::transaction(function () use ($payload) {

        // =====================================
        // 1. Lock Selected Suspense Issues
        // =====================================

        $issueIds = collect($payload['suspense_ids'])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $issues = SuspenseIssue::query()
            ->whereIn('id', $issueIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($issues->count() !== count($issueIds)) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'One or more suspense issues were not found.'
                ],
            ]);
        }

        // =====================================
        // 2. Existing Issue Readiness
        // =====================================

        foreach ($issues as $issue) {
            $this->assertIssueReady($issue);
        }

        // =====================================
        // 3. Same Company / Sector / Employee
        // =====================================

        if (
            $issues->pluck('company_id')->unique()->count() !== 1 ||
            $issues->pluck('sector_id')->unique()->count() !== 1 ||
            $issues->pluck('sales_employee_id')->unique()->count() !== 1 ||
            $issues->pluck('receive_account_head_id')->unique()->count() !== 1
        ) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'Selected suspense issues must belong to the same company, sector, employee and suspense ledger.'
                ],
            ]);
        }

        $firstIssue = $issues->first();

        foreach ([
            'company_id',
            'sector_id',
            'sales_employee_id'
        ] as $field) {
            if (
                isset($payload[$field]) &&
                (int) $payload[$field] !==
                    (int) $firstIssue->{$field}
            ) {
                throw ValidationException::withMessages([
                    $field => [
                        'Selected suspense issues do not match the requested company, sector or employee.'
                    ],
                ]);
            }
        }

        // =====================================
        // 4. Duplicate Suspense Validation
        // =====================================

        $usedDetailIssueIds =
            SuspenseSettlementDetail::query()
                ->where('source_type', 'suspense_issue')
                ->whereIn('source_id', $issueIds)
                ->pluck('source_id')
                ->map(fn ($id) => (int) $id)
                ->all();

        // Also protect older settlements which
        // may only have suspense_id in main table.
        $usedMainIssueIds =
            SuspenseSettlement::query()
                ->whereIn('suspense_id', $issueIds)
                ->pluck('suspense_id')
                ->map(fn ($id) => (int) $id)
                ->all();

        $duplicateIssues = array_values(array_unique(
            array_merge(
                $usedDetailIssueIds,
                $usedMainIssueIds
            )
        ));

        if (!empty($duplicateIssues)) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'Already used in another settlement. Suspense IDs: '
                    . implode(', ', $duplicateIssues)
                ],
            ]);
        }

        // =====================================
        // 5. Existing Expense IDs
        // =====================================

        $expenseIds = collect($payload['expenses'] ?? [])
            ->map(fn ($row) =>
                $row['source_id'] ?? $row['id'] ?? null
            )
            ->filter(fn ($id) => !empty($id))
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();

        if (
            count($expenseIds) !==
            count(array_unique($expenseIds))
        ) {
            throw ValidationException::withMessages([
                'expenses' => [
                    'Duplicate expenditure voucher selected.'
                ],
            ]);
        }

        // =====================================
        // 6. Lock Existing Expense Vouchers
        // =====================================

        $vouchers = ExpenditureVoucher::query()
            ->whereIn('id', $expenseIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($vouchers->count() !== count($expenseIds)) {
            throw ValidationException::withMessages([
                'expenses' => [
                    'One or more expense vouchers do not exist.'
                ],
            ]);
        }

        foreach ($vouchers as $voucher) {

            if (
                (int) $voucher->companyId !==
                    (int) $firstIssue->company_id ||
                (int) $voucher->sectorId !==
                    (int) $firstIssue->sector_id ||
                (
                    strtolower((string) $voucher->partyType)
                        === 'employee' &&
                    (int) $voucher->partyId !==
                    (int) $firstIssue->sales_employee_id
                )
            ) {
                throw ValidationException::withMessages([
                    'expenses' => [
                        "Expense {$voucher->voucherNo} does not match company, sector or employee."
                    ],
                ]);
            }

            if ($voucher->settlement_id !== null) {
                throw ValidationException::withMessages([
                    'expenses' => [
                        "Expense {$voucher->voucherNo} is already used in settlement #{$voucher->settlement_id}."
                    ],
                ]);
            }
        }

        // =====================================
        // 7. Duplicate Expense Detail Check
        // =====================================

        if (!empty($expenseIds)) {

            $usedExpenseIds =
                SuspenseSettlementDetail::query()
                    ->whereIn('source_type', [
                        'sales_expense',
                        'expense_voucher'
                    ])
                    ->whereIn('source_id', $expenseIds)
                    ->pluck('source_id')
                    ->map(fn ($id) => (int) $id)
                    ->unique()
                    ->values()
                    ->all();

            if (!empty($usedExpenseIds)) {
                throw ValidationException::withMessages([
                    'expenses' => [
                        'Expense already used in settlement. Voucher IDs: '
                        . implode(', ', $usedExpenseIds)
                    ],
                ]);
            }
        }

        // =====================================
        // 8. Original Settlement Creation
        // =====================================

        return $this->writeSettlement(
            null,
            $issues,
            $payload
        );

    }, 3);

    return response()->json([
        'success' => true,
        'message' => 'Suspense settlement created.',
        'data' => new SuspenseSettlementResource(
            $settlement->load(self::RELATIONS)
        ),
    ], 201);
}



    public function show($id)
    {
        $settlement = SuspenseSettlement::with(self::RELATIONS)->findOrFail($id);
        return new SuspenseSettlementResource($settlement);
    }

   

public function update(Request $r, $id)
{
    $payload = $this->validatedPayload($r);

    $settlement = DB::transaction(function () use ($id, $payload) {

        $settlement = SuspenseSettlement::query()
            ->lockForUpdate()
            ->findOrFail($id);

        if (strtolower((string) $settlement->status) !== 'pending') {
            throw ValidationException::withMessages([
                'status' => ['Only pending settlements can be edited.'],
            ]);
        }

        // Keep the originally linked suspense issues.
        $existingIssueIds = $settlement->details()
            ->where('source_type', 'suspense_issue')
            ->pluck('source_id')
            ->map(fn ($v) => (int) $v)
            ->sort()
            ->values()
            ->all();

        if (empty($existingIssueIds)) {
            $existingIssueIds = [(int) $settlement->suspense_id];
        }

        $requestedIds = collect($payload['suspense_ids'])
            ->map(fn ($v) => (int) $v)
            ->sort()
            ->values()
            ->all();

        if ($requestedIds !== $existingIssueIds) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'Existing suspense issue selection cannot be changed during update.'
                ],
            ]);
        }

        $issues = SuspenseIssue::query()
            ->whereIn('id', $requestedIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        if ($issues->count() !== count($requestedIds)) {
            throw ValidationException::withMessages([
                'suspense_ids' => ['Selected suspense issues not found.'],
            ]);
        }

        $first = $issues->first();

        if (
            $issues->pluck('company_id')->unique()->count() !== 1 ||
            $issues->pluck('sector_id')->unique()->count() !== 1 ||
            $issues->pluck('sales_employee_id')->unique()->count() !== 1 ||
            $issues->pluck('receive_account_head_id')->unique()->count() !== 1
        ) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'Suspense issues must belong to the same company, sector, employee and ledger.'
                ],
            ]);
        }

        if (
            (int) $settlement->company_id !== (int) $first->company_id ||
            (int) $settlement->sector_id !== (int) $first->sector_id ||
            (int) $settlement->sales_employee_id !== (int) $first->sales_employee_id ||
            (int) $settlement->receive_account_head_id !==
                (int) $first->receive_account_head_id
        ) {
            throw ValidationException::withMessages([
                'suspense_ids' => [
                    'Selected issues do not belong to this settlement.'
                ],
            ]);
        }

        foreach ($issues as $issue) {
            if (
                !in_array(
                    strtolower((string) $issue->status),
                    ['approved', 'partially_settled'],
                    true
                ) ||
                !$issue->paid_at
            ) {
                throw ValidationException::withMessages([
                    'suspense_ids' => [
                        'Selected suspense issues must be approved and paid.'
                    ],
                ]);
            }
        }

        return $this->writeSettlement(
            $settlement,
            $issues,
            $payload
        );

    }, 3);

    return response()->json([
        'success' => true,
        'message' => 'Suspense settlement updated.',
        'data' => new SuspenseSettlementResource(
            $settlement->load(self::RELATIONS)
        ),
    ]);
}



    public function updateStatus(Request $r, $id, SettlementStatusService $service)
    {
        $payload = $r->validate([
            'status' => ['required', Rule::in(['approved', 'declined', 'settled'])],
        ]);
        $settlement = $service->updateStatus((int) $id, $payload['status']);
        return response()->json([
            'success' => true, 'message' => 'Settlement status updated.',
            'data' => new SuspenseSettlementResource($settlement->load(self::RELATIONS)),
        ]);
    }

    public function destroy($id)
    {
        DB::transaction(function () use ($id) {
            // read linked issue, then lock issue before settlement
            $issueId = SuspenseSettlement::whereKey($id)->value('suspense_id');
            if (!$issueId) SuspenseSettlement::findOrFail($id);
            SuspenseIssue::whereKey($issueId)->lockForUpdate()->firstOrFail();
            $settlement = SuspenseSettlement::query()->lockForUpdate()->findOrFail($id);
            if ($settlement->status !== 'pending') {
                throw ValidationException::withMessages(['status' => ['Only pending settlements can be deleted.']]);
            }
            // Unlink, do not delete sales expenditure vouchers.
            ExpenditureVoucher::query()
                ->where('settlement_id', $settlement->id)
                ->update(['settlement_id' => null]);
            // The FK cascades settlement details only.
            $settlement->delete();
        }, 3);
        return response()->json(['success' => true, 'message' => 'Settlement deleted.']);
    }

    private function validatedPayload000(Request $r): array
    {
        return $r->validate([
            //'suspense_id' => ['required', 'integer', 'exists:suspense_issues,id'],
            'suspense_ids' => [
                'required',
                'array',
                'min:1',
            ],

            'suspense_ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:suspense_issues,id',
            ],
            'settlement_date' => ['required', 'date_format:Y-m-d'],
            'expenses' => ['sometimes', 'array'],
            // 'expenses.*.source_id' => ['required', 'integer', 'min:1', 'distinct', 'exists:expenditure_vouchers,id'],
            // 'expenses.*.amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2'],
            'expenses.*.source_id' => [
            'nullable',
            'integer',
            'min:1',
            'distinct',
            'exists:expenditure_vouchers,id',
            ],

            'expenses.*.amount' => [
                'nullable',
                'numeric',
                'gt:0',
                'decimal:0,2',
            ],
            'expenses.*.note' => ['nullable', 'string'],
            'expense_head_id' => ['nullable', 'integer', 'exists:account_ledger_name,id'],
            'payable_id' => ['nullable', 'integer', 'exists:account_ledger_name,id'],
            'receivable_id' => ['nullable', 'integer', 'exists:account_ledger_name,id'],
            'payment_head_id' => ['nullable', 'integer', 'exists:account_ledger_name,id'],
            'payment_method' => ['nullable', 'string', 'max:32'],
            'payment_reference' => ['nullable', 'string', 'max:100'],
            'cash_return_received' => ['nullable', 'numeric', 'min:0', 'decimal:0,2'],
            'cash_paid_to_employee' => ['nullable', 'numeric', 'min:0', 'decimal:0,2'],
            'note' => ['nullable', 'string'],
        ]);
    }



////////////////////////////


private function validatedPayload(Request $r): array
{
    // ==========================================
    // 1. Normalize Expense Voucher IDs
    // ==========================================

    $expenses = $r->input('expenses');

    if (is_array($expenses)) {

        foreach ($expenses as $index => &$row) {

            if (!is_array($row)) {
                continue;
            }

            $parentIds = collect($row['items'] ?? [])
                ->pluck('expenditureVoucherId')
                ->filter(fn ($id) =>
                    $id !== null && $id !== ''
                )
                ->unique()
                ->values();

            if ($parentIds->count() > 1) {
                throw ValidationException::withMessages([
                    "expenses.$index.items" => [
                        'Items belong to different expenditure vouchers.'
                    ],
                ]);
            }

            $parentId = $parentIds->first();

            if (!empty($parentId)) {

                // Use actual Expenditure Voucher ID.
                // Fix frontend item ID mistakenly sent
                // as expense ID or source_id.
                $row['id'] = (int) $parentId;
                $row['source_id'] = (int) $parentId;

            } else {

                $sourceId = $row['source_id'] ?? null;
                $rowId = $row['id'] ?? null;

                if (!empty($sourceId)) {

                    $row['id'] = (int) $sourceId;
                    $row['source_id'] = (int) $sourceId;

                } elseif (!empty($rowId)) {

                    $row['id'] = (int) $rowId;
                    $row['source_id'] = (int) $rowId;
                }
            }
        }

        unset($row);

        $r->merge([
            'expenses' => $expenses,
        ]);
    }

    // ==========================================
    // 2. Validate Complete Settlement Payload
    // ==========================================

    return $r->validate([

        // ======================================
        // Company / Sector / Employee
        // ======================================

        'company_id' => [
            'nullable', 'integer',
        ],

        'sector_id' => [
            'nullable', 'integer',
        ],

        'sales_employee_id' => [
            'nullable', 'integer',
        ],

        // ======================================
        // Multiple Suspense Issues
        // ======================================

        'suspense_ids' => [
            'required', 'array', 'min:1',
        ],

        'suspense_ids.*' => [
            'required',
            'integer',
            'distinct',
            'exists:suspense_issues,id',
        ],

        // ======================================
        // Settlement Date
        // ======================================

        'settlement_date' => [
            'required',
            'date_format:Y-m-d',
        ],

        // ======================================
        // Existing + New Expenses
        // ======================================

        'expenses' => [
            'sometimes', 'array',
        ],

        'expenses.*.id' => [
            'nullable',
            'integer',
            'min:1',
            'distinct',
            'exists:expenditure_vouchers,id',
        ],

        'expenses.*.source_id' => [
            'nullable',
            'integer',
            'min:1',
            'distinct',
            'exists:expenditure_vouchers,id',
        ],

        'expenses.*.date' => [
            'nullable', 'date',
        ],

        'expenses.*.expense_head_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        'expenses.*.payment_method' => [
            'nullable',
            'string',
            'max:50',
        ],

        'expenses.*.payment_head_id' => [
            'nullable', 'integer',
        ],

        'expenses.*.amount' => [
            'required',
            'numeric',
            'gt:0',
            'decimal:0,2',
        ],

        'expenses.*.discountAmount' => [
            'nullable',
            'numeric',
            'min:0',
            'decimal:0,2',
        ],

        'expenses.*.note' => [
            'nullable', 'string',
        ],

        'expenses.*.voucherNumber' => [
            'nullable', 'string',
        ],

        // ======================================
        // Expense Items
        // ======================================

        'expenses.*.items' => [
            'nullable', 'array',
        ],

        'expenses.*.items.*.id' => [
            'nullable',
            'integer',
            'min:1',
        ],

        'expenses.*.items.*.isNew' => [
            'nullable', 'boolean',
        ],

        'expenses.*.items.*.expenditureVoucherId' => [
            'nullable',
            'integer',
            'min:1',
        ],

        'expenses.*.items.*.ledgerId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.ledgerName' => [
            'nullable', 'string',
        ],

        'expenses.*.items.*.description' => [
            'nullable', 'string',
        ],

        'expenses.*.items.*.qty' => [
            'nullable',
            'numeric',
            'gt:0',
        ],

        'expenses.*.items.*.rate' => [
            'nullable',
            'numeric',
            'min:0',
        ],

        'expenses.*.items.*.amount' => [
            'nullable',
            'numeric',
            'min:0',
        ],

        'expenses.*.items.*.vatAmount' => [
            'nullable',
            'numeric',
            'min:0',
        ],

        'expenses.*.items.*.taxAmount' => [
            'nullable',
            'numeric',
            'min:0',
        ],

        'expenses.*.items.*.netAmount' => [
            'nullable',
            'numeric',
            'min:0',
        ],

        // ======================================
        // Cost Allocation
        // ======================================

        'expenses.*.items.*.departmentId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.costCenterId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.vehicleId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.farmId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.flockId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.employeeId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.employeeName' => [
            'nullable', 'string',
        ],

        'expenses.*.items.*.projectId' => [
            'nullable', 'integer',
        ],

        // ======================================
        // Expense Item Payment
        // ======================================

        'expenses.*.items.*.paymentHeadId' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.paymentMethod' => [
            'nullable',
            'string',
            'max:50',
        ],

        'expenses.*.items.*.payment_head_id' => [
            'nullable', 'integer',
        ],

        'expenses.*.items.*.payment_method' => [
            'nullable',
            'string',
            'max:50',
        ],

        // ======================================
        // Settlement Ledger Heads
        // ======================================

        'expense_head_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        'payable_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        'receivable_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        'payment_head_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        // ======================================
        // Payment Information
        // ======================================

        'payment_method' => [
            'nullable',
            'string',
            'max:32',
        ],

        'payment_reference' => [
            'nullable',
            'string',
            'max:100',
        ],

        'cash_return_received' => [
            'nullable',
            'numeric',
            'min:0',
            'decimal:0,2',
        ],

        'cash_paid_to_employee' => [
            'nullable',
            'numeric',
            'min:0',
            'decimal:0,2',
        ],

        'note' => [
            'nullable', 'string',
        ],
    ]);
}



//////////////////////////////

    private function assertIssueReady(SuspenseIssue $issue): void
    {
        if (!in_array(strtolower((string) $issue->status), ['approved', 'partially_settled'], true)
            || !$issue->paid_at || $this->cents($issue->remaining_amount) <= 0) {
            throw ValidationException::withMessages([
                'suspense_id' => ['Issue must be approved, paid, and have a remaining advance.'],
            ]);
        }
    }


private function writeSettlement0000000(
    ?SuspenseSettlement $settlement,
    $issuesInput,
    array $p
): SuspenseSettlement {

    // =====================================
    // 1. Single / Multiple Suspense Issues
    // =====================================

    $issues = $issuesInput instanceof SuspenseIssue
        ? collect([$issuesInput])
        : collect($issuesInput);

    if ($issues->isEmpty()) {
        throw ValidationException::withMessages([
            'suspense_ids' => [
                'At least one suspense issue is required.'
            ],
        ]);
    }

    $issue = $issues->first();

    // $available = $issues->sum(
    //     fn ($row) => $this->cents($row->remaining_amount)
    // );

    $available = $settlement
    ? $this->cents($settlement->advance_amount)
    : $issues->sum(
        fn ($row) => $this->cents($row->remaining_amount)
    );

    // =====================================
    // 2. Existing + New Expenses
    // =====================================

    $expenses = collect($p['expenses'] ?? [])
        ->filter(function ($row) {
            return isset($row['amount'])
                && is_numeric($row['amount'])
                && (float) $row['amount'] > 0;
        })
        ->values();

    // =====================================
    // 3. Existing Expense IDs
    // =====================================

    $expenseIds = $expenses
        ->map(fn ($row) =>
            $row['source_id'] ?? $row['id'] ?? null
        )
        ->filter(fn ($id) => !empty($id))
        ->map(fn ($id) => (int) $id)
        ->values()
        ->all();

    if (count($expenseIds) !== count(array_unique($expenseIds))) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Duplicate expenditure voucher selected.'
            ],
        ]);
    }

    $vouchers = ExpenditureVoucher::query()
        ->whereIn('id', $expenseIds)
        ->orderBy('id')
        ->lockForUpdate()
        ->get()
        ->keyBy('id');

    // =====================================
    // 4. Validate Existing / New Expenses
    // =====================================

    foreach ($expenses as $index => $row) {

        $sourceId = $row['source_id']
            ?? $row['id']
            ?? null;

        // NEW EXPENSE
        if (empty($sourceId)) {

            if (
                empty($row['items']) ||
                !is_array($row['items'])
            ) {
                throw ValidationException::withMessages([
                    "expenses.$index.items" => [
                        'New expense must contain at least one item.'
                    ],
                ]);
            }

            $calculatedNet = 0;

            foreach ($row['items'] as $itemIndex => $item) {

                if (
                    empty($item['ledgerId']) ||
                    !isset($item['qty'], $item['rate']) ||
                    (float) $item['qty'] <= 0 ||
                    (float) $item['rate'] < 0
                ) {
                    throw ValidationException::withMessages([
                        "expenses.$index.items.$itemIndex" => [
                            'Ledger, quantity and rate are required.'
                        ],
                    ]);
                }

                $gross = $this->cents(
                    (float) $item['qty'] * (float) $item['rate']
                );

                $vat = $this->cents(
                    $item['vatAmount'] ?? 0
                );

                $tax = $this->cents(
                    $item['taxAmount'] ?? 0
                );

              
                $calculatedNet += $gross + $vat - $tax;
                }

                // Deduct voucher-level discount
                $discount = $this->cents(
                    $row['discountAmount'] ?? 0
                );

                if ($discount < 0 || $discount > $calculatedNet) {
                    throw ValidationException::withMessages([
                        "expenses.$index.discountAmount" => [
                            'Invalid expense discount amount.'
                        ],
                    ]);
                }

                $calculatedNet -= $discount;

                // Validate final net amount
                if (
                    $calculatedNet !==
                    $this->cents($row['amount'])
                ) {
                    throw ValidationException::withMessages([
                        "expenses.$index.amount" => [
                            'New expense amount does not match item net total.'
                        ],
                    ]);
                }


            if (
                isset($row['items'][0]['employeeId']) &&
                (int) $row['items'][0]['employeeId']
                    !== (int) $issue->sales_employee_id
            ) {
                throw ValidationException::withMessages([
                    "expenses.$index.items.0.employeeId" => [
                        'Expense employee does not match suspense employee.'
                    ],
                ]);
            }

            continue;
        }

        // EXISTING EXPENSE
        $voucher = $vouchers->get((int) $sourceId);

        if (!$voucher) {
            throw ValidationException::withMessages([
                "expenses.$index.source_id" => [
                    'Expenditure voucher not found.'
                ],
            ]);
        }

        if (
            (int) $voucher->companyId !==
                (int) $issue->company_id
            ||
            (
                $issue->sector_id !== null &&
                $voucher->sectorId !== null &&
                (int) $voucher->sectorId !==
                    (int) $issue->sector_id
            )
        ) {
            throw ValidationException::withMessages([
                "expenses.$index.source_id" => [
                    'Expense company/sector does not match the suspense issue.'
                ],
            ]);
        }

        if (
            strtolower((string) $voucher->status)
            !== 'approved'
        ) {
            throw ValidationException::withMessages([
                "expenses.$index.source_id" => [
                    'Only approved expenditure vouchers can be settled.'
                ],
            ]);
        }

        if (
            $voucher->settlement_id !== null &&
            (
                !$settlement ||
                (int) $voucher->settlement_id !==
                    (int) $settlement->id
            )
        ) {
            throw ValidationException::withMessages([
                "expenses.$index.source_id" => [
                    'This expenditure voucher is linked to another settlement.'
                ],
            ]);
        }

        if (
            $this->cents($row['amount']) !==
            $this->cents($voucher->netAmount)
        ) {
            throw ValidationException::withMessages([
                "expenses.$index.amount" => [
                    'Amount must equal the expenditure voucher netAmount.'
                ],
            ]);
        }

        if ($voucher->transactionId !== null) {
            throw ValidationException::withMessages([
                "expenses.$index.source_id" => [
                    'Expense already posted to accounts; reconcile before settlement to prevent duplicate posting.'
                ],
            ]);
        }
    }

    // =====================================
    // 5. Calculate Settlement Amounts
    // =====================================

    $expense = $expenses->sum(
        fn ($e) => $this->cents($e['amount'])
    );

    $returned = $this->cents(
        $p['cash_return_received'] ?? 0
    );

    $paid = $this->cents(
        $p['cash_paid_to_employee'] ?? 0
    );

    $toReturn = max($available - $expense, 0);

    $payable = max($expense - $available, 0);

    // =====================================
    // 6. Existing Financial Validation
    // =====================================

    if ($expense === 0 && $returned === 0) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Enter expense or actual return amount.'
            ],
        ]);
    }

    if ($returned > $toReturn) {
        throw ValidationException::withMessages([
            'cash_return_received' => [
                'Return received exceeds available advance after expenses.'
            ],
        ]);
    }

    if ($paid > $payable) {
        throw ValidationException::withMessages([
            'cash_paid_to_employee' => [
                'Payment exceeds payable amount.'
            ],
        ]);
    }

    if ($expense > 0 && empty($p['expense_head_id'])) {
        throw ValidationException::withMessages([
            'expense_head_id' => [
                'Expense ledger is required.'
            ],
        ]);
    }

    if ($payable > 0 && empty($p['payable_id'])) {
        throw ValidationException::withMessages([
            'payable_id' => [
                'Payable ledger required for excess expense.'
            ],
        ]);
    }

    if ($returned > 0 && empty($p['receivable_id'])) {
        throw ValidationException::withMessages([
            'receivable_id' => [
                'Cash/bank return ledger required.'
            ],
        ]);
    }

    if ($paid > 0 && empty($p['payment_head_id'])) {
        throw ValidationException::withMessages([
            'payment_head_id' => [
                'Payment ledger required.'
            ],
        ]);
    }

    // =====================================
    // 7. Settlement Attributes
    // =====================================

    $attributes = [
        'company_id' => $issue->company_id,
        'sector_id' => $issue->sector_id,
        'sales_employee_id' => $issue->sales_employee_id,

        'suspense_id' => $issue->id,
        'settlement_date' => $p['settlement_date'],

        'advance_amount' => $this->money($available),
        'expense_total' => $this->money($expense),
        'used_total' => $this->money($expense),

        'return_amount' => $this->money($toReturn),
        'payable_amount' => $this->money($payable),

        'cash_return_received' => $this->money($returned),
        'cash_paid_to_employee' => $this->money($paid),

        'employee_due_carried' => $this->money(
            $toReturn - $returned
        ),

        'employee_payable_carried' => $this->money(
            $payable - $paid
        ),

        'payment_method' => $p['payment_method'] ?? null,
        'payment_reference' => $p['payment_reference'] ?? null,

        'receive_account_head_id' =>
            $issue->receive_account_head_id,

        'payment_head_id' => $p['payment_head_id'] ?? null,
        'expense_head_id' => $p['expense_head_id'] ?? null,
        'payable_id' => $p['payable_id'] ?? null,
        'receivable_id' => $p['receivable_id'] ?? null,

        'note' => $p['note'] ?? null,
    ];

    // =====================================
    // 8. Create / Update Settlement
    // =====================================

    if ($settlement) {

        // Release previous voucher links
        ExpenditureVoucher::query()
            ->where('settlement_id', $settlement->id)
            ->update([
                'settlement_id' => null
            ]);

        $settlement->update($attributes);

        $settlement->details()->delete();

    } else {

        $settlement = SuspenseSettlement::create(
            $attributes + [
                'cr_by' => auth()->id(),
                'status' => 'pending',
            ]
        );
    }

    // =====================================
    // 9. Save Multiple Suspense Details
    // =====================================

    foreach ($issues as $issueRow) {

        $settlement->details()->create([
            'source_type' => 'suspense_issue',
            'source_id' => $issueRow->id,

            'amount' => $this->money(
                $this->cents($issueRow->remaining_amount)
            ),

            'note' => $issueRow->purpose,
        ]);
    }

    // =====================================
    // 10. Existing / New Expense Save
    // =====================================

    foreach ($expenses as $expenseRow) {

        $sourceId = $expenseRow['source_id']
            ?? $expenseRow['id']
            ?? null;

        if ($sourceId) {

            // Existing Expenditure Voucher
            $voucher = $vouchers->get((int) $sourceId);

        } else {

            // New Expenditure Voucher
            $voucher = $this->createSettlementExpenseVoucher(
                $expenseRow,
                $issue
            );
        }

        // Link to suspense settlement
        $voucher->settlement_id = $settlement->id;
        $voucher->save();

        // Use actual database-generated ID
        $settlement->details()->create([
            'source_type' => 'sales_expense',
            'source_id' => $voucher->id,
            'amount' => $this->money(
                $this->cents($expenseRow['amount'])
            ),
            'note' => $expenseRow['note'] ?? null,
        ]);
    }

    // =====================================
    // 11. Return Settlement
    // =====================================

    return $settlement;
}


//////////////////////


private function writeSettlement(
    ?SuspenseSettlement $settlement,
    $issuesInput,
    array $p
): SuspenseSettlement {

    // =====================================
    // 1. Suspense Issues and Advance
    // =====================================

    $issues = $issuesInput instanceof SuspenseIssue
        ? collect([$issuesInput])
        : collect($issuesInput);

    if ($issues->isEmpty()) {
        throw ValidationException::withMessages([
            'suspense_ids' => ['No suspense issue selected.'],
        ]);
    }

    $issue = $issues->first();

    $available = $settlement
        ? $this->cents($settlement->advance_amount)
        : $issues->sum(
            fn ($row) => $this->cents($row->remaining_amount)
        );

    // =====================================
    // 2. Load All Previously Linked Expenses
    // =====================================

    $existingVouchers = $settlement
        ? ExpenditureVoucher::query()
            ->where('settlement_id', $settlement->id)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id')
        : collect();

    $inputExpenses = collect($p['expenses'] ?? [])
        ->filter(fn ($row) =>
            is_array($row) &&
            isset($row['amount']) &&
            is_numeric($row['amount']) &&
            (float) $row['amount'] > 0
        )
        ->values();

    // =====================================
    // 3. Resolve Existing Voucher IDs
    // =====================================

    $expenseIds = $inputExpenses
        ->map(fn ($row) =>
            $row['source_id'] ?? $row['id'] ?? null
        )
        ->filter(fn ($value) => !empty($value))
        ->map(fn ($value) => (int) $value)
        ->values()
        ->all();

    if (count($expenseIds) !== count(array_unique($expenseIds))) {
        throw ValidationException::withMessages([
            'expenses' => ['Duplicate expense voucher selected.'],
        ]);
    }

    $vouchers = ExpenditureVoucher::query()
        ->whereIn('id', $expenseIds)
        ->orderBy('id')
        ->lockForUpdate()
        ->get()
        ->keyBy('id');

    // =====================================
    // 4. Existing / New Expense Processing
    // =====================================

    foreach ($inputExpenses as $index => $row) {

        $sourceId = $row['source_id']
            ?? $row['id']
            ?? null;

        if (!empty($sourceId)) {

            $voucher = $vouchers->get((int) $sourceId);

            if (!$voucher) {
                throw ValidationException::withMessages([
                    "expenses.$index.id" => [
                        'Expense voucher not found.'
                    ],
                ]);
            }

            // Prevent an item ID being mistaken for
            // a completely different voucher ID.
            if (
                !empty($row['voucherNumber']) &&
                (string) $row['voucherNumber'] !==
                    (string) $voucher->voucherNo
            ) {
                throw ValidationException::withMessages([
                    "expenses.$index.id" => [
                        'Expense voucher number and ID mismatch.'
                    ],
                ]);
            }

            if (
                (int) $voucher->companyId !==
                    (int) $issue->company_id ||
                (
                    $issue->sector_id !== null &&
                    $voucher->sectorId !== null &&
                    (int) $voucher->sectorId !==
                        (int) $issue->sector_id
                )
            ) {
                throw ValidationException::withMessages([
                    "expenses.$index.id" => [
                        'Expense company or sector mismatch.'
                    ],
                ]);
            }

            if (
                $voucher->settlement_id !== null &&
                (
                    !$settlement ||
                    (int) $voucher->settlement_id !==
                        (int) $settlement->id
                )
            ) {
                throw ValidationException::withMessages([
                    "expenses.$index.id" => [
                        'Expense is linked to another settlement.'
                    ],
                ]);
            }

            if ($voucher->transactionId !== null) {
                throw ValidationException::withMessages([
                    "expenses.$index.id" => [
                        'Posted expense cannot be changed or linked again.'
                    ],
                ]);
            }

            $status = strtolower((string) $voucher->status);

            $linkedHere = $settlement &&
                (int) $voucher->settlement_id ===
                    (int) $settlement->id;

            $canEdit = $linkedHere && $status === 'draft';

            if (
                $status !== 'approved' &&
                !$canEdit
            ) {
                throw ValidationException::withMessages([
                    "expenses.$index.id" => [
                        'Only approved vouchers or linked draft vouchers are allowed.'
                    ],
                ]);
            }

            // if ($canEdit && !empty($row['items'])) {

            //     // Update the same voucher and item IDs.
            //     // This method never deletes existing items.
            //     $this->updateSettlementDraftExpense(
            //         $voucher,
            //         $row
            //     );

            //     $voucher->refresh();

            // } elseif (
            //     $this->cents($row['amount']) !==
            //     $this->cents($voucher->netAmount)
            // ) {
            //     throw ValidationException::withMessages([
            //         "expenses.$index.amount" => [
            //             'Amount change requires an editable draft voucher with its item details.'
            //         ],
            //     ]);
            // }


            if ($status === 'approved') {

                // Approved expense cannot be modified.
                // Unchanged approved expenses remain valid.
                $this->assertApprovedSettlementExpenseUnchanged(
                    $voucher,
                    $row,
                    $index
                );

            } elseif ($canEdit && !empty($row['items'])) {

                // Existing draft expense:
                // Update the same voucher and item IDs.
                $this->updateSettlementDraftExpense(
                    $voucher,
                    $row
                );

                $voucher->refresh();

            } elseif (
                $this->cents($row['amount']) !==
                $this->cents($voucher->netAmount)
            ) {

                throw ValidationException::withMessages([
                    "expenses.$index.amount" => [
                        'Expense amount cannot be changed.'
                    ],
                ]);
            }


            // Link only when not already linked.
            if ($voucher->settlement_id === null) {
                $voucher->settlement_id =
                    $settlement?->id;
                // New settlement ID is assigned later.
            }

        } else {

            // Truly new expense: create a new voucher.
            $voucher = $this->createSettlementExpenseVoucher(
                $row,
                $issue
            );

            // Draft voucher is generated here.
            // It is linked after settlement is created.
        }

        $vouchers->put((int) $voucher->id, $voucher);
    }

    // =====================================
    // 5. Merge Old and Newly Selected Vouchers
    // =====================================

    $allVouchers = $existingVouchers
        ->merge($vouchers)
        ->keyBy('id');

    // Include all new vouchers even when input ID was null.
    // Already linked vouchers always remain included.

    $expense = $allVouchers->sum(
        fn ($voucher) => $this->cents($voucher->netAmount)
    );

    // =====================================
    // 6. Settlement Calculations
    // =====================================

    $returned = $this->cents(
        $p['cash_return_received']
            ?? $settlement?->cash_return_received
            ?? 0
    );

    $paid = $this->cents(
        $p['cash_paid_to_employee']
            ?? $settlement?->cash_paid_to_employee
            ?? 0
    );

    $toReturn = max($available - $expense, 0);
    $payable = max($expense - $available, 0);

    if ($expense === 0 && $returned === 0) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Enter expense or actual return amount.'
            ],
        ]);
    }

    if ($returned > $toReturn) {
        throw ValidationException::withMessages([
            'cash_return_received' => [
                'Received amount exceeds available return.'
            ],
        ]);
    }

    if ($paid > $payable) {
        throw ValidationException::withMessages([
            'cash_paid_to_employee' => [
                'Payment exceeds payable amount.'
            ],
        ]);
    }

    $expenseHeadId = $p['expense_head_id']
        ?? $settlement?->expense_head_id;

    $payableId = $p['payable_id']
        ?? $settlement?->payable_id;

    $receivableId = $p['receivable_id']
        ?? $settlement?->receivable_id;

    $paymentHeadId = $p['payment_head_id']
        ?? $settlement?->payment_head_id;

    if ($expense > 0 && empty($expenseHeadId)) {
        throw ValidationException::withMessages([
            'expense_head_id' => ['Expense ledger required.'],
        ]);
    }

    if ($payable > 0 && empty($payableId)) {
        throw ValidationException::withMessages([
            'payable_id' => ['Payable ledger required.'],
        ]);
    }

    if ($returned > 0 && empty($receivableId)) {
        throw ValidationException::withMessages([
            'receivable_id' => ['Receivable ledger required.'],
        ]);
    }

    if ($paid > 0 && empty($paymentHeadId)) {
        throw ValidationException::withMessages([
            'payment_head_id' => ['Payment ledger required.'],
        ]);
    }

    // =====================================
    // 7. Settlement Attributes
    // =====================================

    $attributes = [
        'company_id' => $issue->company_id,
        'sector_id' => $issue->sector_id,
        'sales_employee_id' => $issue->sales_employee_id,
        'suspense_id' => $settlement?->suspense_id
            ?? $issue->id,

        'settlement_date' => $p['settlement_date'],

        'advance_amount' => $this->money($available),
        'expense_total' => $this->money($expense),
        'used_total' => $this->money($expense),
        'return_amount' => $this->money($toReturn),
        'payable_amount' => $this->money($payable),

        'cash_return_received' => $this->money($returned),
        'cash_paid_to_employee' => $this->money($paid),

        'employee_due_carried' => $this->money(
            $toReturn - $returned
        ),
        'employee_payable_carried' => $this->money(
            $payable - $paid
        ),

        'payment_method' => $p['payment_method']
            ?? $settlement?->payment_method,
        'payment_reference' => $p['payment_reference']
            ?? $settlement?->payment_reference,

        'receive_account_head_id' =>
            $issue->receive_account_head_id,

        'payment_head_id' => $paymentHeadId,
        'expense_head_id' => $expenseHeadId,
        'payable_id' => $payableId,
        'receivable_id' => $receivableId,

        'note' => $p['note']
            ?? $settlement?->note,
    ];

    // =====================================
    // 8. Create / Update Without Deleting
    // =====================================

    if ($settlement) {
        $settlement->update($attributes);
    } else {
        $settlement = SuspenseSettlement::create(
            $attributes + [
                'cr_by' => auth()->id(),
                'status' => 'pending',
            ]
        );
    }

    // =====================================
    // 9. Preserve Suspense Detail IDs
    // =====================================

    foreach ($issues as $issueRow) {

        $existingDetail = $settlement->details()
            ->where('source_type', 'suspense_issue')
            ->where('source_id', $issueRow->id)
            ->first();

        if (!$existingDetail) {
            $settlement->details()->create([
                'source_type' => 'suspense_issue',
                'source_id' => $issueRow->id,
                'amount' => $this->money(
                    $this->cents($issueRow->remaining_amount)
                ),
                'note' => $issueRow->purpose,
            ]);
        }
    }

    // =====================================
    // 10. Preserve Expense Voucher and Detail IDs
    // =====================================

    foreach ($allVouchers as $voucher) {

        if (
            $voucher->settlement_id !== null &&
            (int) $voucher->settlement_id !==
                (int) $settlement->id
        ) {
            throw ValidationException::withMessages([
                'expenses' => [
                    'Voucher belongs to another settlement.'
                ],
            ]);
        }

        if (
            (int) $voucher->settlement_id !==
            (int) $settlement->id
        ) {
            $voucher->settlement_id = $settlement->id;
            $voucher->save();
        }

        $detail = $settlement->details()
            ->where('source_type', 'sales_expense')
            ->where('source_id', $voucher->id)
            ->first();

        if ($detail) {
            // Update same detail ID.
            if (
                $this->cents($detail->amount) !==
                $this->cents($voucher->netAmount)
            ) {
                $detail->amount = $this->money(
                    $this->cents($voucher->netAmount)
                );
                $detail->save();
            }
        } else {
            $settlement->details()->create([
                'source_type' => 'sales_expense',
                'source_id' => $voucher->id,
                'amount' => $this->money(
                    $this->cents($voucher->netAmount)
                ),
                'note' => $voucher->remarks,
            ]);
        }
    }

    // =====================================
    // 11. Return Settlement
    // =====================================

    return $settlement;
}


/////////////////////


////////helper

private function createSettlementExpenseVoucher(
    array $row,
    SuspenseIssue $issue
): ExpenditureVoucher {

    // =====================================
    // 1. Expense Items
    // =====================================

    $items = collect($row['items'] ?? []);

    if ($items->isEmpty()) {
        throw ValidationException::withMessages([
            'expenses' => [
                'New expense must contain at least one item.'
            ],
        ]);
    }

    // =====================================
    // 2. Calculate Voucher Totals
    // Same logic as ExpenditureVoucherController
    // =====================================

    $gross = 0;
    $vat = 0;
    $tax = 0;

    foreach ($items as $index => $item) {

        if (
            empty($item['ledgerId']) ||
            !isset($item['qty'], $item['rate']) ||
            !is_numeric($item['qty']) ||
            !is_numeric($item['rate']) ||
            (float) $item['qty'] <= 0 ||
            (float) $item['rate'] < 0
        ) {
            throw ValidationException::withMessages([
                "items.$index" => [
                    'Ledger, quantity and valid rate are required.'
                ],
            ]);
        }

        $itemAmount = round(
            (float) $item['qty'] * (float) $item['rate'],
            2
        );

        $gross += $itemAmount;
        $vat += (float) ($item['vatAmount'] ?? 0);
        $tax += (float) ($item['taxAmount'] ?? 0);
    }

    $gross = round($gross, 2);
    $vat = round($vat, 2);
    $tax = round($tax, 2);

    $discount = round(
        (float) ($row['discountAmount'] ?? 0),
        2
    );

    if ($discount < 0 || $discount > $gross) {
        throw ValidationException::withMessages([
            'discountAmount' => [
                'Invalid expense discount amount.'
            ],
        ]);
    }

    $net = round(
        $gross - $discount + $vat - $tax,
        2
    );

    if ($net < 0) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Expense net amount cannot be negative.'
            ],
        ]);
    }

    if (
        $this->cents($row['amount']) !==
        $this->cents($net)
    ) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Expense amount does not match calculated voucher net amount.'
            ],
        ]);
    }

    // =====================================
    // 3. Create Expenditure Voucher
    // voucherNo generated by Model boot()
    // =====================================

    $voucher = ExpenditureVoucher::create([
        'companyId' => $issue->company_id,
        'sectorId' => $issue->sector_id,

        'voucherDate' => $row['date']
            ?? now()->toDateString(),

        'partyType' => 'Employee',
        'partyId' => $issue->sales_employee_id,

        'paymentType' => $row['payment_method']
            ?? 'employee suspense',

        'paymentHeadId' => $row['payment_head_id']
            ?? $issue->receive_account_head_id,

        'grossAmount' => $gross,
        'discountAmount' => $discount,
        'vatAmount' => $vat,
        'taxAmount' => $tax,
        'netAmount' => $net,

        'purpose' => $row['note'] ?? null,
        'remarks' => $row['note'] ?? null,

        // Same initial status as regular expenditure
        'status' => 'approved',
        'createdBy' => auth()->id(),

        'transactionId' => null,
        'settlement_id' => null,
    ]);

    // =====================================
    // 4. Create Expenditure Voucher Items
    // =====================================

    foreach ($items as $item) {

        $qty = (float) ($item['qty'] ?? 1);
        $rate = (float) ($item['rate'] ?? 0);

        $amount = round($qty * $rate, 2);

        $itemVat = round(
            (float) ($item['vatAmount'] ?? 0),
            2
        );

        $itemTax = round(
            (float) ($item['taxAmount'] ?? 0),
            2
        );

        $itemNet = round(
            $amount + $itemVat - $itemTax,
            2
        );

        $voucher->items()->create([
            'ledgerId' => $item['ledgerId'],

            'description' =>
                $item['description'] ?? null,

            'qty' => $qty,
            'rate' => $rate,
            'amount' => $amount,

            'vatAmount' => $itemVat,
            'taxAmount' => $itemTax,
            'netAmount' => $itemNet,

            'departmentId' =>
                $item['departmentId'] ?? null,

            'costCenterId' =>
                $item['costCenterId'] ?? null,

            'vehicleId' =>
                $item['vehicleId'] ?? null,

            'farmId' =>
                $item['farmId'] ?? null,

            'flockId' =>
                $item['flockId'] ?? null,

            'employeeId' =>
                $item['employeeId']
                ?? $issue->sales_employee_id,

            'projectId' =>
                $item['projectId'] ?? null,

            // Correct model field names
            'paymentHeadId' =>
                $item['paymentHeadId']
                ?? $item['payment_head_id']
                ?? $row['payment_head_id']
                ?? $issue->receive_account_head_id,

            'paymentMethod' =>
                $item['paymentMethod']
                ?? $item['payment_method']
                ?? $row['payment_method']
                ?? 'employee suspense',
        ]);
    }

    return $voucher;
}



private function assertApprovedSettlementExpenseUnchanged(
    ExpenditureVoucher $voucher,
    array $row,
    int $index
): void {

    // ==========================================
    // 1. Ensure Voucher Is Approved
    // ==========================================

    if (strtolower((string) $voucher->status) !== 'approved') {
        throw ValidationException::withMessages([
            "expenses.$index" => [
                'This expense voucher is not approved.'
            ],
        ]);
    }

    $error = function (string $field) use ($voucher, $index) {
        throw ValidationException::withMessages([
            "expenses.$index" => [
                "Approved expense {$voucher->voucherNo} cannot be edited. Changed field: {$field}."
            ],
        ]);
    };

    // ==========================================
    // 2. Check Voucher Amount
    // ==========================================

    $voucherAmounts = [
        'amount' => 'netAmount',
        'discountAmount' => 'discountAmount',
    ];

    foreach ($voucherAmounts as $inputKey => $dbKey) {
        if (
            array_key_exists($inputKey, $row) &&
            $row[$inputKey] !== null &&
            $row[$inputKey] !== '' &&
            $this->cents($row[$inputKey]) !==
                $this->cents($voucher->{$dbKey})
        ) {
            $error($inputKey);
        }
    }

    // ==========================================
    // 3. Check Existing Voucher Information
    // ==========================================

    $headerFields = [
        'expense_head_id' => null,
        'payment_method' => 'paymentType',
        'payment_head_id' => 'paymentHeadId',
    ];

    foreach ($headerFields as $inputKey => $dbKey) {

        // Expense ledger is normally stored per item.
        if ($dbKey === null) {
            continue;
        }

        if (
            !array_key_exists($inputKey, $row) ||
            $row[$inputKey] === null ||
            $row[$inputKey] === ''
        ) {
            continue;
        }

        $inputValue = trim((string) $row[$inputKey]);
        $dbValue = trim((string) ($voucher->{$dbKey} ?? ''));

        if ($inputKey === 'payment_method') {
            $inputValue = strtolower($inputValue);
            $dbValue = strtolower($dbValue);
        }

        if ($inputValue !== $dbValue) {
            $error($inputKey);
        }
    }

    // ==========================================
    // 4. Check Existing Item Details
    // ==========================================

    $items = collect($row['items'] ?? []);

    if ($items->isEmpty()) {
        return;
    }

    $existingItems = $voucher->items()
        ->orderBy('id')
        ->get()
        ->keyBy('id');

    $seenIds = [];

    foreach ($items as $itemIndex => $item) {

        $itemId = $item['id'] ?? null;

        // Approved voucher cannot add new items.
        if (
            empty($itemId) ||
            !empty($item['isNew'])
        ) {
            $error("items.$itemIndex.id");
        }

        $itemId = (int) $itemId;

        if (in_array($itemId, $seenIds, true)) {
            $error("items.$itemIndex.id");
        }

        $seenIds[] = $itemId;

        $existingItem = $existingItems->get($itemId);

        if (!$existingItem) {
            $error("items.$itemIndex.id");
        }

        // Ensure item belongs to this voucher.
        if (
            isset($item['expenditureVoucherId']) &&
            (int) $item['expenditureVoucherId'] !==
                (int) $voucher->id
        ) {
            $error("items.$itemIndex.expenditureVoucherId");
        }

        // ======================================
        // 5. Check Monetary Item Fields
        // ======================================

        foreach ([
            'qty',
            'rate',
            'amount',
            'vatAmount',
            'taxAmount',
            'netAmount',
        ] as $field) {

            if (
                !array_key_exists($field, $item) ||
                $item[$field] === null ||
                $item[$field] === ''
            ) {
                continue;
            }

            if (
                round((float) $item[$field], 4) !==
                round((float) ($existingItem->{$field} ?? 0), 4)
            ) {
                $error("items.$itemIndex.$field");
            }
        }

        // ======================================
        // 6. Check Ledger And Cost Allocation
        // ======================================

        foreach ([
            'ledgerId',
            'description',
            'departmentId',
            'costCenterId',
            'vehicleId',
            'farmId',
            'flockId',
            'employeeId',
            'projectId',
            'paymentHeadId',
            'paymentMethod',
        ] as $field) {

            if (
                !array_key_exists($field, $item) ||
                $item[$field] === null ||
                $item[$field] === ''
            ) {
                continue;
            }

            $inputValue = trim((string) $item[$field]);
            $dbValue = trim(
                (string) ($existingItem->{$field} ?? '')
            );

            if ($field === 'paymentMethod') {
                $inputValue = strtolower($inputValue);
                $dbValue = strtolower($dbValue);
            }

            if ($inputValue !== $dbValue) {
                $error("items.$itemIndex.$field");
            }
        }

        // ======================================
        // 7. Support Snake Case Payment Fields
        // ======================================

        foreach ([
            'payment_head_id' => 'paymentHeadId',
            'payment_method' => 'paymentMethod',
        ] as $inputField => $dbField) {

            if (
                !array_key_exists($inputField, $item) ||
                $item[$inputField] === null ||
                $item[$inputField] === ''
            ) {
                continue;
            }

            $inputValue = trim((string) $item[$inputField]);
            $dbValue = trim(
                (string) ($existingItem->{$dbField} ?? '')
            );

            if ($inputField === 'payment_method') {
                $inputValue = strtolower($inputValue);
                $dbValue = strtolower($dbValue);
            }

            if ($inputValue !== $dbValue) {
                $error("items.$itemIndex.$inputField");
            }
        }
    }

    // Approved voucher and items remain unchanged.
}




private function updateSettlementDraftExpense(
    ExpenditureVoucher $voucher,
    array $row
): void {

    // ==========================================
    // 1. Validate Existing Draft Voucher
    // ==========================================

    if (
        strtolower((string) $voucher->status) !== 'draft' ||
        $voucher->transactionId !== null
    ) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Only unposted draft vouchers can be edited.'
            ],
        ]);
    }

    if (empty($row['items']) || !is_array($row['items'])) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Expense items are required for update.'
            ],
        ]);
    }

    $items = collect($row['items']);

    // ==========================================
    // 2. Load Existing Items With Row Lock
    // ==========================================

    $existingItems = $voucher->items()
        ->orderBy('id')
        ->lockForUpdate()
        ->get()
        ->keyBy('id');

    $submittedIds = [];

    // ==========================================
    // 3. Update Existing / Create New Items
    // ==========================================

    foreach ($items as $index => $item) {

        if (
            empty($item['ledgerId']) ||
            !isset($item['qty'], $item['rate']) ||
            !is_numeric($item['qty']) ||
            !is_numeric($item['rate']) ||
            (float) $item['qty'] <= 0 ||
            (float) $item['rate'] < 0
        ) {
            throw ValidationException::withMessages([
                "expenses.items.$index" => [
                    'Valid ledger, quantity and rate are required.'
                ],
            ]);
        }

        $qty = (float) $item['qty'];
        $rate = (float) $item['rate'];

        $amount = round($qty * $rate, 2);

        $vat = round(
            (float) ($item['vatAmount'] ?? 0),
            2
        );

        $tax = round(
            (float) ($item['taxAmount'] ?? 0),
            2
        );

        $netAmount = round(
            $amount + $vat - $tax,
            2
        );

        if ($netAmount < 0) {
            throw ValidationException::withMessages([
                "expenses.items.$index.netAmount" => [
                    'Item net amount cannot be negative.'
                ],
            ]);
        }

        $attributes = [
            'ledgerId' => $item['ledgerId'],
            'description' => $item['description'] ?? null,

            'qty' => $qty,
            'rate' => $rate,
            'amount' => $amount,
            'vatAmount' => $vat,
            'taxAmount' => $tax,
            'netAmount' => $netAmount,

            'departmentId' => $item['departmentId'] ?? null,
            'costCenterId' => $item['costCenterId'] ?? null,
            'vehicleId' => $item['vehicleId'] ?? null,
            'farmId' => $item['farmId'] ?? null,
            'flockId' => $item['flockId'] ?? null,

            'employeeId' => $item['employeeId']
                ?? $voucher->partyId,

            'projectId' => $item['projectId'] ?? null,

            'paymentHeadId' => $item['paymentHeadId']
                ?? $item['payment_head_id']
                ?? $voucher->paymentHeadId,

            'paymentMethod' => $item['paymentMethod']
                ?? $item['payment_method']
                ?? $voucher->paymentType,
        ];

        // ======================================
        // 4. Determine Item ID
        // ======================================

        $itemId = $item['id'] ?? null;

        if (!empty($itemId)) {

            // Existing item: update SAME ID.
            $existingItem = $existingItems->get(
                (int) $itemId
            );

            if (!$existingItem) {
                throw ValidationException::withMessages([
                    "expenses.items.$index.id" => [
                        'Expense item does not belong to this voucher.'
                    ],
                ]);
            }

            if (
                in_array((int) $itemId, $submittedIds, true)
            ) {
                throw ValidationException::withMessages([
                    "expenses.items.$index.id" => [
                        'Duplicate expense item ID.'
                    ],
                ]);
            }

            $submittedIds[] = (int) $itemId;

            // Update without deleting the item.
            $existingItem->update($attributes);

        } else {

            // No item ID.
            // If there is one existing item and one
            // submitted item, update that same row.
            if (
                $existingItems->count() === 1 &&
                $items->count() === 1
            ) {

                $existingItem = $existingItems->first();

                $existingItem->update($attributes);

                $submittedIds[] = (int) $existingItem->id;

            } elseif ($existingItems->isEmpty()) {

                // Truly new item.
                $newItem = $voucher->items()->create(
                    $attributes
                );

                $submittedIds[] = (int) $newItem->id;

            } elseif (
                array_key_exists('isNew', $item) &&
                filter_var(
                    $item['isNew'],
                    FILTER_VALIDATE_BOOLEAN
                )
            ) {

                // Explicitly new item.
                $newItem = $voucher->items()->create(
                    $attributes
                );

                $submittedIds[] = (int) $newItem->id;

            } else {

                // Do not guess which old item to edit.
                throw ValidationException::withMessages([
                    "expenses.items.$index.id" => [
                        'Existing item ID is required for multiple items.'
                    ],
                ]);
            }
        }
    }

    // ==========================================
    // 5. Recalculate From All Saved Items
    // ==========================================

    $savedItems = $voucher->items()->get();

    $gross = round(
        (float) $savedItems->sum('amount'),
        2
    );

    $vat = round(
        (float) $savedItems->sum('vatAmount'),
        2
    );

    $tax = round(
        (float) $savedItems->sum('taxAmount'),
        2
    );

    $discount = round(
        (float) (
            $row['discountAmount']
            ?? $voucher->discountAmount
            ?? 0
        ),
        2
    );

    if ($discount < 0 || $discount > $gross) {
        throw ValidationException::withMessages([
            'discountAmount' => [
                'Invalid voucher discount amount.'
            ],
        ]);
    }

    $net = round(
        $gross - $discount + $vat - $tax,
        2
    );

    if ($net < 0) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Voucher net amount cannot be negative.'
            ],
        ]);
    }

    // ==========================================
    // 6. Verify Submitted Expense Total
    // ==========================================

    if (
        !isset($row['amount']) ||
        $this->cents($net) !==
            $this->cents($row['amount'])
    ) {
        throw ValidationException::withMessages([
            'expenses' => [
                'Updated expense amount does not match saved item totals.'
            ],
        ]);
    }

    // ==========================================
    // 7. Update Same Voucher Header
    // ==========================================

    $voucher->update([
        'grossAmount' => $gross,
        'discountAmount' => $discount,
        'vatAmount' => $vat,
        'taxAmount' => $tax,
        'netAmount' => $net,

        'remarks' => $row['note']
            ?? $voucher->remarks,

        'purpose' => $row['note']
            ?? $voucher->purpose,
    ]);

    // No delete or unlink.
    // Voucher ID remains unchanged.
    // Existing item IDs remain unchanged.
}


////////helper



    private function ids($input): array
    {
        if ($input === null || $input === '' || $input === 'all') return [];
        $items = is_array($input) ? $input : explode(',', (string) $input);
        $ids = [];
        foreach ($items as $part) {
            foreach (explode(',', (string) $part) as $id) {
                $id = trim($id);
                if (strtolower($id) === 'all') continue;
                if (!ctype_digit($id) || (int) $id < 1) {
                    throw ValidationException::withMessages(['filter' => ['IDs must be positive integers.']]);
                }
                $ids[] = (int) $id;
            }
        }
        return array_values(array_unique($ids));
    }

    private function cents($value): int { return (int) round((float) $value * 100); }
    private function money(int $cents): string { return number_format($cents / 100, 2, '.', ''); }
}
