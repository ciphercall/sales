<?php

namespace App\Http\Controllers\Api\SuspenseSettlement;

use App\Http\Controllers\Controller;
use App\Http\Resources\SuspenseSettlement\SuspenseIssueResource;
use App\Models\SuspenseIssue;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\JsonResponse;
use App\Services\Accounts\SuspenseIssueStatusService;

use Illuminate\Validation\ValidationException;
use App\Models\AccountLedgerName;
use App\Models\SuspenseSettlement;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use App\Models\ExpenditureVoucher;
use App\Models\SalesEmployeeFlat;
use App\Http\Resources\ExpenditureVoucherResource;

class SuspenseIssueController extends Controller
{
    
   
public function index(Request $r)
{
    // ==========================================
    // Date Range
    // ==========================================

    $start_date = $r->start_date
        ?? now()->subYear()->format('Y-m-d');

    $end_date = $r->end_date
        ?? now()->format('Y-m-d');

    // ==========================================
    // Multi ID Helper
    // Supports: 1, "1,2,3", [1,2,3], "all"
    // ==========================================

    $makeIds = function ($value) {

        if ($value === null || $value === '') {
            return [];
        }

        $items = is_array($value)
            ? $value
            : explode(',', (string) $value);

        return collect($items)
            ->flatMap(function ($item) {
                return is_array($item)
                    ? $item
                    : explode(',', (string) $item);
            })
            ->map(fn ($id) => trim((string) $id))
            ->filter(fn ($id) =>
                $id !== ''
                && strtolower($id) !== 'all'
                && ctype_digit($id)
                && (int) $id > 0
            )
            ->unique()
            ->values()
            ->all();
    };

    // ==========================================
    // Base Query
    // ==========================================

    $q = SuspenseIssue::query();

    // ==========================================
    // Company Filter
    // ==========================================

    $companyIds = $makeIds($r->input('company_id'));

    if (!empty($companyIds)) {
        $q->whereIn('company_id', $companyIds);
    }

    // ==========================================
    // Sector Filter
    // ==========================================

    $sectorIds = $makeIds($r->input('sector_id'));

    if (!empty($sectorIds)) {
        $q->whereIn('sector_id', $sectorIds);
    }

    // ==========================================
    // Sales Employee Filter
    // ==========================================

    $employeeIds = $makeIds($r->input('sales_employee_id'));

    if (!empty($employeeIds)) {
        $q->whereIn('sales_employee_id', $employeeIds);
    }

    // ==========================================
    // Payment Head Filter
    // ==========================================

    $paymentHeadIds = $makeIds($r->input('payment_head_id'));

    if (!empty($paymentHeadIds)) {
        $q->whereIn('payment_head_id', $paymentHeadIds);
    }

    // ==========================================
    // Receive Account Head Filter
    // ==========================================

    $receiveAccountHeadIds = $makeIds(
        $r->input('receive_account_head_id')
    );

    if (!empty($receiveAccountHeadIds)) {
        $q->whereIn(
            'receive_account_head_id',
            $receiveAccountHeadIds
        );
    }

    // ==========================================
    // Date Range Filter
    // ==========================================

    if ($start_date && $end_date) {
        $q->whereBetween('issue_date', [
            $start_date,
            $end_date
        ]);
    }

    // ==========================================
    // Status Count
    // Calculated BEFORE status filtering
    // ==========================================

    $statusCounts = (clone $q)
        ->select('status')
        ->selectRaw('COUNT(*) as total')
        ->groupBy('status')
        ->pluck('total', 'status')
        ->map(fn ($total) => (int) $total)
        ->toArray();

    $totalStatus = [
        'all' => array_sum($statusCounts)
    ] + $statusCounts;

    // ==========================================
    // Total Approved Amount
    // Calculated BEFORE status filtering
    // ==========================================

    $totalApproveAmount = (clone $q)
        ->sum('approved_amount');

    // ==========================================
    // Status Filter
    // ==========================================

    $status = $r->input('status');

    if (
        $status !== null
        && $status !== ''
        && strtolower((string) $status) !== 'all'
    ) {
        $q->where('status', $status);
    }

    // ==========================================
    // Pagination
    // ==========================================

    $limit = (int) $r->input('limit', 50);

    $limit = max(1, min($limit, 500));

    $points = $q
        ->orderByDesc('id')
        ->paginate($limit)
        ->appends($r->query());

    // ==========================================
    // Response
    // ==========================================

    return SuspenseIssueResource::collection($points)
        ->additional([
            'meta' => [
                'total'              => $points->total(),
                'current_page'       => $points->currentPage(),
                'last_page'          => $points->lastPage(),
                'per_page'           => $points->perPage(),

                'totalStatus'        => $totalStatus,

                'totalApproveAmount' => (float) (
                    $totalApproveAmount ?? 0
                ),
            ],
        ]);
}

    

public function store00000(Request $r)
{
    // ==========================================
    // 1. Validate Request
    // ==========================================

    $validated = $r->validate([
        'company_id' => [
            'required',
            'integer',
            'min:1',
        ],

        'sector_id' => [
            'nullable',
            'integer',
            'min:1',
        ],

        'sales_employee_id' => [
            'required',
            'integer',
            'exists:sales_employees_flat,employeeId',
        ],

        'issue_date' => [
            'required',
            'date_format:Y-m-d',
        ],

        'requested_amount' => [
            'required',
            'numeric',
            'gt:0',
            'decimal:0,2',
        ],

        'payment_method' => [
            'nullable',
            'string',
            'max:32',
        ],

        'payment_head_id' => [
            'nullable',
            'integer',
            'min:1',
            'exists:account_ledger_name,id',
        ],

        'payment_reference' => [
            'nullable',
            'string',
            'max:100',
        ],

        'purpose' => [
            'nullable',
            'string',
            'max:255',
        ],

        'note' => [
            'nullable',
            'string',
        ],
    ]);

    try {

        $data = DB::transaction(function () use ($validated) {

            // ==========================================
            // 2. Find Sales Employee Ledger
            // ==========================================

            $employeeLedger = AccountLedgerName::query()
                ->where(
                    'partyId',
                    $validated['sales_employee_id']
                )
                ->where('partyType', 'E')
                ->first();
                

            if (!$employeeLedger) {
                throw ValidationException::withMessages([
                    'sales_employee_id' =>
                        'Selected sales employee ledger was not found in account_ledger_name.'
                ]);
            }

            // ==========================================
            // 3. Prepare Suspense Issue Data
            // ==========================================

            $issueData = [
                'company_id' => $validated['company_id'],

                'sector_id' =>
                    $validated['sector_id'] ?? null,

                'sales_employee_id' =>
                    $validated['sales_employee_id'],

                // Trip not applicable at present
                'trip_id' => null,

                'issue_date' =>
                    $validated['issue_date'],

                // Requested Amount
                'requested_amount' =>
                    $validated['requested_amount'],

                // Approval will happen later
                'approved_amount' => 0,

                // Payment Information
                'payment_method' =>
                    $validated['payment_method'] ?? null,

                'receive_account_head_id' =>
                    $employeeLedger->id,

                'payment_head_id' =>
                    $validated['payment_head_id'] ?? null,

                'payment_reference' =>
                    $validated['payment_reference'] ?? null,

                // Purpose and Note
                'purpose' =>
                    $validated['purpose'] ?? null,

                'note' =>
                    $validated['note'] ?? null,

                // Approval Information
                'cr_by' => auth()->id(),
                'app_by' => null,

                'approved_at' => null,
                'rejected_at' => null,
                'paid_at' => null,

                'rejection_reason' => null,

                // Workflow
                'status' => 'pending',

                // Settlement will start after payment
                'settled_amount' => 0,
                'remaining_amount' => 0,
                'settled_at' => null,
            ];

            // ==========================================
            // 4. Create Suspense Issue
            // ==========================================

            return SuspenseIssue::create($issueData);
        });

        // ==========================================
        // 5. Load Relationships
        // ==========================================

        $data->load([
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Suspense issue created successfully.',
            'data' => new SuspenseIssueResource($data),
        ], 201);
    }catch (\Throwable $e) {
    report($e);

    return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
}

    // } catch (ValidationException $e) {

    //     throw $e;

    // } catch (\Throwable $e) {

    //     report($e);

    //     return response()->json([
    //         'success' => false,
    //         'message' =>
    //             'Unable to create suspense issue. Please try again.',
    //     ], 500);
    // }


}


public function store(Request $r)
{
    // ==========================================
    // 1. Validate Request
    // ==========================================

    $validated = $r->validate([
        'company_id' => [
            'required',
            'integer',
            'min:1',
        ],

        'sector_id' => [
            'nullable',
            'integer',
            'min:1',
        ],

        'sales_employee_id' => [
            'required',
            'integer',
            'exists:sales_employees_flat,employeeId',
        ],

        'issue_date' => [
            'required',
            'date_format:Y-m-d',
        ],

        'requested_amount' => [
            'required',
            'numeric',
            'gt:0',
            'decimal:0,2',
        ],

        'payment_method' => [
            'nullable',
            'string',
            'max:32',
        ],

        'payment_head_id' => [
            'nullable',
            'integer',
            'min:1',
            'exists:account_ledger_name,id',
        ],

        'payment_reference' => [
            'nullable',
            'string',
            'max:100',
        ],

        'purpose' => [
            'nullable',
            'string',
            'max:255',
        ],

        'note' => [
            'nullable',
            'string',
        ],
    ]);

    try {

        $data = DB::transaction(function () use ($validated) {

            // ==========================================
            // 2. Find Sales Employee Ledger
            // ==========================================

          
            $employeeLedger = AccountLedgerName::query()
                ->where('partyId', $validated['sales_employee_id'])
                ->where('partyType', 'E')
                ->where('company_id', $validated['company_id'])
                ->whereNull('deleted_at')
                ->first();

            if (!$employeeLedger) {
                throw ValidationException::withMessages([
                    'sales_employee_id' => [
                        'Employee suspense ledger not found for the selected company. Please create the employee ledger for this company first.'
                    ],
                ]);
            }


            // ==========================================
            // 3. Prepare Suspense Issue Data
            // ==========================================

            $issueData = [
                'company_id' => $validated['company_id'],

                'sector_id' =>
                    $validated['sector_id'] ?? null,

                'sales_employee_id' =>
                    $validated['sales_employee_id'],

                // Trip not applicable at present
                'trip_id' => null,

                'issue_date' =>
                    $validated['issue_date'],

                // Requested Amount
                'requested_amount' =>
                    $validated['requested_amount'],

                // Approval will happen later
                'approved_amount' => 0,

                // Payment Information
                'payment_method' =>
                    $validated['payment_method'] ?? null,

                'receive_account_head_id' =>
                    $employeeLedger->id,

                'payment_head_id' =>
                    $validated['payment_head_id'] ?? null,

                'payment_reference' =>
                    $validated['payment_reference'] ?? null,

                // Purpose and Note
                'purpose' =>
                    $validated['purpose'] ?? null,

                'note' =>
                    $validated['note'] ?? null,

                // Approval Information
                'cr_by' => auth()->id(),
                'app_by' => null,

                'approved_at' => null,
                'rejected_at' => null,
                'paid_at' => null,

                'rejection_reason' => null,

                // Workflow
                'status' => 'pending',

                // Settlement will start after payment
                'settled_amount' => 0,
                'remaining_amount' => 0,
                'settled_at' => null,
            ];

            // ==========================================
            // 4. Create Suspense Issue
            // ==========================================

            return SuspenseIssue::create($issueData);
        });

        // ==========================================
        // 5. Load Relationships
        // ==========================================

        $data->load([
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Suspense issue created successfully.',
            'data' => new SuspenseIssueResource($data),
        ], 201);
    }catch (\Throwable $e) {
    report($e);

    return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
}

    // } catch (ValidationException $e) {

    //     throw $e;

    // } catch (\Throwable $e) {

    //     report($e);

    //     return response()->json([
    //         'success' => false,
    //         'message' =>
    //             'Unable to create suspense issue. Please try again.',
    //     ], 500);
    // }


}

    
public function show($id)
{
    $suspense_issue = SuspenseIssue::find($id);

    if (!$suspense_issue) {
        return response()->json(['message' => 'Suspense Issue not found'], 404);
    }
    return new SuspenseIssueResource($suspense_issue);
}


   

public function update0000(Request $r, $id)
{
    // ==========================================
    // 1. Validate Request
    // ==========================================

    $validated = $r->validate([
        'company_id' => [
            'required',
            'integer',
            'min:1',
        ],

        'sector_id' => [
            'nullable',
            'integer',
            'min:1',
        ],

        'sales_employee_id' => [
            'required',
            'integer',
            'exists:sales_employees_flat,employeeId',
        ],

        'issue_date' => [
            'required',
            'date_format:Y-m-d',
        ],

        'requested_amount' => [
            'required',
            'numeric',
            'gt:0',
            'decimal:0,2',
        ],

        'payment_method' => [
            'nullable',
            'string',
            'max:32',
        ],

        'payment_head_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        'payment_reference' => [
            'nullable',
            'string',
            'max:100',
        ],

        'purpose' => [
            'nullable',
            'string',
            'max:255',
        ],

        'note' => [
            'nullable',
            'string',
        ],
    ]);

    try {

        // ==========================================
        // 2. Database Transaction
        // ==========================================

        $data = DB::transaction(function () use ($id, $validated) {

            // ==========================================
            // 3. Lock Suspense Issue
            // ==========================================

            $data = SuspenseIssue::query()
                ->lockForUpdate()
                ->findOrFail($id);

            // ==========================================
            // 4. Only Pending Can Be Edited
            // ==========================================

            if ($data->status !== 'pending') {

                throw ValidationException::withMessages([
                    'status' =>
                        'Only pending suspense issues can be updated.'
                ]);
            }

            // Extra Protection
            // Settled issue cannot be edited

            if (
                (float) $data->settled_amount > 0
                || $data->settled_at !== null
                || $data->paid_at !== null
            ) {
                throw ValidationException::withMessages([
                    'status' =>
                        'Paid or settled suspense issues cannot be updated.'
                ]);
            }

            // ==========================================
            // 5. Find Sales Employee Ledger
            // ==========================================

            $employeeLedger = AccountLedgerName::query()
                ->where(
                    'partyId',
                    $validated['sales_employee_id']
                )
                ->where('partyType', 'E')
                ->first();

            if (!$employeeLedger) {

                throw ValidationException::withMessages([
                    'sales_employee_id' =>
                        'Selected sales employee ledger was not found in account_ledger_name.'
                ]);
            }

            // ==========================================
            // 6. Prepare Update Data
            // ==========================================

            $updateData = [

                // Company / Sector / Employee
                'company_id' =>
                    $validated['company_id'],

                'sector_id' =>
                    $validated['sector_id'] ?? null,

                'sales_employee_id' =>
                    $validated['sales_employee_id'],

                // Trip not applicable
                'trip_id' => null,

                // Issue Information
                'issue_date' =>
                    $validated['issue_date'],

                // Only requested amount editable
                'requested_amount' =>
                    $validated['requested_amount'],

                // Payment Information
                'payment_method' =>
                    $validated['payment_method'] ?? null,

                'receive_account_head_id' =>
                    $employeeLedger->id,

                'payment_head_id' =>
                    $validated['payment_head_id'] ?? null,

                'payment_reference' =>
                    $validated['payment_reference'] ?? null,

                // Purpose and Note
                'purpose' =>
                    $validated['purpose'] ?? null,

                'note' =>
                    $validated['note'] ?? null,
            ];

            // ==========================================
            // 7. Update
            // ==========================================

            $data->update($updateData);

            return $data;
        });

        // ==========================================
        // 8. Load Relationships
        // ==========================================

        $data->load([
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ]);

        // ==========================================
        // 9. Response
        // ==========================================

        return response()->json([
            'success' => true,
            'message' =>
                'Suspense issue updated successfully.',
            'data' => new SuspenseIssueResource($data),
        ], 200);

    } catch (ValidationException $e) {

        throw $e;

    } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {

        return response()->json([
            'success' => false,
            'message' => 'Suspense issue not found.',
        ], 404);

    } catch (\Throwable $e) {

        report($e);

        return response()->json([
            'success' => false,
            'message' =>
                'Unable to update suspense issue.',
        ], 500);
    }
}


public function update(Request $r, $id)
{
    // ==========================================
    // 1. Validate Request
    // ==========================================

    $validated = $r->validate([
        'company_id' => [
            'required',
            'integer',
            'min:1',
        ],

        'sector_id' => [
            'nullable',
            'integer',
            'min:1',
        ],

        'sales_employee_id' => [
            'required',
            'integer',
            'exists:sales_employees_flat,employeeId',
        ],

        'issue_date' => [
            'required',
            'date_format:Y-m-d',
        ],

        'requested_amount' => [
            'required',
            'numeric',
            'gt:0',
            'decimal:0,2',
        ],

        'payment_method' => [
            'nullable',
            'string',
            'max:32',
        ],

        'payment_head_id' => [
            'nullable',
            'integer',
            'exists:account_ledger_name,id',
        ],

        'payment_reference' => [
            'nullable',
            'string',
            'max:100',
        ],

        'purpose' => [
            'nullable',
            'string',
            'max:255',
        ],

        'note' => [
            'nullable',
            'string',
        ],
    ]);

    try {

        // ==========================================
        // 2. Database Transaction
        // ==========================================

        $data = DB::transaction(function () use ($id, $validated) {

            // ==========================================
            // 3. Lock Suspense Issue
            // ==========================================

            $data = SuspenseIssue::query()
                ->lockForUpdate()
                ->findOrFail($id);

            // ==========================================
            // 4. Only Pending Can Be Edited
            // ==========================================

            if ($data->status !== 'pending') {

                throw ValidationException::withMessages([
                    'status' =>
                        'Only pending suspense issues can be updated.'
                ]);
            }

            // Extra Protection
            // Settled issue cannot be edited

            if (
                (float) $data->settled_amount > 0
                || $data->settled_at !== null
                || $data->paid_at !== null
            ) {
                throw ValidationException::withMessages([
                    'status' =>
                        'Paid or settled suspense issues cannot be updated.'
                ]);
            }

            // ==========================================
            // 5. Find Sales Employee Ledger
            // ==========================================

            $employeeLedger = AccountLedgerName::query()
                ->where(
                    'partyId',
                    $validated['sales_employee_id']
                )
                ->where('partyType', 'E')
                ->first();

            if (!$employeeLedger) {

                throw ValidationException::withMessages([
                    'sales_employee_id' =>
                        'Selected sales employee ledger was not found in account_ledger_name.'
                ]);
            }

            // ==========================================
            // 6. Prepare Update Data
            // ==========================================

            $updateData = [

                // Company / Sector / Employee
                'company_id' =>
                    $validated['company_id'],

                'sector_id' =>
                    $validated['sector_id'] ?? null,

                'sales_employee_id' =>
                    $validated['sales_employee_id'],

                // Trip not applicable
                'trip_id' => null,

                // Issue Information
                'issue_date' =>
                    $validated['issue_date'],

                // Only requested amount editable
                'requested_amount' =>
                    $validated['requested_amount'],

                // Payment Information
                'payment_method' =>
                    $validated['payment_method'] ?? null,

                'receive_account_head_id' =>
                    $employeeLedger->id,

                'payment_head_id' =>
                    $validated['payment_head_id'] ?? null,

                'payment_reference' =>
                    $validated['payment_reference'] ?? null,

                // Purpose and Note
                'purpose' =>
                    $validated['purpose'] ?? null,

                'note' =>
                    $validated['note'] ?? null,
            ];

            // ==========================================
            // 7. Update
            // ==========================================

            $data->update($updateData);

            return $data;
        });

        // ==========================================
        // 8. Load Relationships
        // ==========================================

        $data->load([
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ]);

        // ==========================================
        // 9. Response
        // ==========================================

        return response()->json([
            'success' => true,
            'message' =>
                'Suspense issue updated successfully.',
            'data' => new SuspenseIssueResource($data),
        ], 200);

    } catch (ValidationException $e) {

        throw $e;

    } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {

        return response()->json([
            'success' => false,
            'message' => 'Suspense issue not found.',
        ], 404);

    } catch (\Throwable $e) {

        report($e);

        return response()->json([
            'success' => false,
            'message' =>
                'Unable to update suspense issue.',
        ], 500);
    }
}



public function updateStatus(
    Request $r,
    $id,
    SuspenseIssueStatusService $service
) {
    try {
        $validated = $r->validate([
            'status' => [
                'required',
                'string',
                'in:pending,approved,declined',
            ],

            'approved_amount' => [
                'required_if:status,approved',
                'nullable',
                'numeric',
                'gt:0',
                'decimal:0,2',
            ],

            'payment_method' => [
                'nullable',
                'string',
                'max:32',
            ],

            'payment_head_id' => [
                'required_if:status,approved',
                'nullable',
                'integer',
                'exists:account_ledger_name,id',
            ],

            'payment_reference' => [
                'nullable',
                'string',
                'max:100',
            ],

            'rejection_reason' => [
                'required_if:status,declined',
                'nullable',
                'string',
            ],
        ]);

        $result = $service->updateStatus(
            (int) $id,
            $validated
        );

        return response()->json([
            'success' => true,
            'message' => 'Suspense issue status updated successfully.',
            'data' => new SuspenseIssueResource($result['data']),
        ], 200);

    } catch (ValidationException $e) {
        return response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors' => $e->errors(),
        ], 422);

    } catch (ModelNotFoundException $e) {
        return response()->json([
            'success' => false,
            'message' => 'Suspense issue not found.',
        ], 404);

    } catch (\Throwable $e) {
        report($e);

        return response()->json([
            'success' => false,
            'message' => 'Unable to update suspense issue status.',
        ], 500);
    }
}

   
 
public function destroy($id)
{
    try {

        DB::transaction(function () use ($id) {

            // ==========================================
            // 1. Find and Lock Suspense Issue
            // ==========================================

            $data = SuspenseIssue::query()
                ->lockForUpdate()
                ->findOrFail($id);

            // ==========================================
            // 2. Only Pending Can Be Deleted
            // ==========================================

            if (strtolower(trim($data->status)) !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => [
                        'Only pending suspense issues can be deleted.'
                    ],
                ]);
            }

            // ==========================================
            // 3. Check Approval / Payment
            // ==========================================

            if (
                (float) $data->approved_amount > 0 ||
                $data->approved_at !== null ||
                $data->paid_at !== null ||
                $data->app_by !== null
            ) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Approved or paid suspense issues cannot be deleted.'
                    ],
                ]);
            }

            // ==========================================
            // 4. Check Settlement Information
            // ==========================================

            if (
                (float) $data->settled_amount > 0 ||
                (float) $data->remaining_amount > 0 ||
                $data->settled_at !== null
            ) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Suspense issue has settlement information and cannot be deleted.'
                    ],
                ]);
            }

            // ==========================================
            // 5. Check Settlement Records
            // ==========================================

            $hasSettlement = DB::table('suspense_settlements')
                ->where('suspense_id', $data->id)
                ->exists();

            if ($hasSettlement) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Suspense issue has settlement records and cannot be deleted.'
                    ],
                ]);
            }

            // ==========================================
            // 6. Check Accounting Transactions
            // ==========================================

            $hasTransaction = DB::table('transactions')
                ->where('voucherNo', $data->voucher_number)
                ->where('voucherType', 'SalesSuspenseIssue')
                ->exists();

            if ($hasTransaction) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Accounting transactions exist. Suspense issue cannot be deleted.'
                    ],
                ]);
            }

            // ==========================================
            // 7. Delete Pending Suspense Issue
            // ==========================================

            $data->delete();

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Suspense issue deleted successfully.',
        ], 200);

    } catch (ValidationException $e) {

        return response()->json([
            'success' => false,
            'message' => 'Deletion not allowed.',
            'errors' => $e->errors(),
        ], 422);

    } catch (ModelNotFoundException $e) {

        return response()->json([
            'success' => false,
            'message' => 'Suspense issue not found.',
        ], 404);

    } catch (\Throwable $e) {

        report($e);

        return response()->json([
            'success' => false,
            'message' => 'Unable to delete suspense issue.',
        ], 500);
    }
}



public function getEmployeeBankHead(Request $r)
{
    $validated = $r->validate([
        'payment_method' => 'required|string|max:50',
        'sales_employee_id' => 'nullable|integer|min:1',
        'company_id' => 'nullable|integer|min:1',
    ]);

    // =========================================
    // Normalize Payment Method
    // =========================================

    $paymentMethod = strtolower(
        trim((string) $validated['payment_method'])
    );

    $paymentMethod = str_replace(
        ['_', '-'],
        ' ',
        $paymentMethod
    );

    $paymentMethod = preg_replace(
        '/\s+/',
        ' ',
        $paymentMethod
    );

    $companyId = $validated['company_id'] ?? null;

    // =========================================
    // 1. Employee Suspense Ledger
    // =========================================

    if ($paymentMethod === 'employee suspense') {

        $employeeId = $validated['sales_employee_id'] ?? null;

        if (!$employeeId) {
            return response()->json([
                'success' => false,
                'message' => 'Sales employee id is required.',
                'data' => [],
                'auto_select' => false,
                'selected_value' => null,
            ], 422);
        }

        $employeeLedger = DB::table('account_ledger_name as al')
            ->leftJoin('sales_employees_flat as se', function ($join) {
                $join->on('se.employeeId', '=', 'al.partyId');
            })
            ->when($companyId, function ($q) use ($companyId) {
                $q->where('al.company_id', $companyId);
            })
            ->where('al.partyType', 'E')
            ->where('al.partyId', $employeeId)
            ->select([
                'al.id',
                'al.name',
                'al.code',
                'al.partyType',
                'al.partyId',
                'al.company_id',
                'se.employeeName',
               'se.employeeId',
            ])
            ->orderBy('al.id')
            ->first();

        if (!$employeeLedger) {
            return response()->json([
                'success' => false,
                'message' => 'No sales employee ledger found.',
                'data' => [],
                'auto_select' => false,
                'selected_value' => null,
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Employee suspense head fetched successfully.',
            'mode' => 'employee_suspense',
            'auto_select' => true,
            'selected_value' => $employeeLedger->id,
            'data' => [[
                'id' => $employeeLedger->id,
                'value' => $employeeLedger->id,
                'label' => $employeeLedger->name,
                'employeeId' => $employeeLedger->employeeId,
                'employeeName' => $employeeLedger->employeeName,
                'ledgerName' => $employeeLedger->name,
                'code' => $employeeLedger->code,
                'partyType' => $employeeLedger->partyType,
                'partyId' => $employeeLedger->partyId,
                'companyId' => $employeeLedger->company_id,
                'source' => 'employee_ledger',
            ]],
        ], 200);
    }

    // =========================================
    // 2. Cash / Mobile Banking / Online Banking
    // =========================================

    if (!in_array($paymentMethod, [
        'cash',
        'mobile banking',
        'online banking',
    ], true)) {
        return response()->json([
            'success' => false,
            'message' => 'Invalid payment method.',
            'data' => [],
            'auto_select' => false,
            'selected_value' => null,
        ], 422);
    }

    // =========================================
    // 3. Fetch Payment Heads
    // =========================================

    $data = DB::table('account_ledger_name as al')
        ->join('bank_lists as b', function ($join) {
            $join->on('al.partyId', '=', 'b.id')
                ->where('al.partyType', 'B');
        })
        ->leftJoin(
            'companies as c',
            'c.id',
            '=',
            'b.companyId'
        )
        ->when($companyId, function ($q) use ($companyId) {
            $q->where('b.companyId', $companyId)
              ->where('al.company_id', $companyId);
        })
        ->where('b.status', 'active')
        ->select([
            'al.id as ledger_id',
            'al.name as ledger_name',
            'al.code as ledger_code',
            'al.partyType',
            'al.partyId',
            'al.company_id as ledger_company_id',
            'b.id as bank_id',
            'b.bankName',
            'b.shortName',
            'b.bankaAccountType',
            'c.id as company_id',
            'c.nameEn as company_name',
        ])
        ->orderBy('al.name')
        ->get()
        ->map(function ($row) {

            return [
                'id' => $row->ledger_id,
                'value' => $row->ledger_id,
                'label' => $row->ledger_name,

                'bankName' => $row->bankName,
                'shortName' => $row->shortName,
                'bankaAccountType' => $row->bankaAccountType,

                'ledger_id' => $row->ledger_id,
                'ledger_name' => $row->ledger_name,
                'ledger_code' => $row->ledger_code,

                'partyType' => $row->partyType,
                'partyId' => $row->partyId,
                'companyId' => $row->ledger_company_id,

                'company' => [
                    'id' => $row->company_id,
                    'nameEn' => $row->company_name,
                ],

                'source' => 'bank_ledger',
            ];
        })
        ->values();

    return response()->json([
        'success' => true,
        'message' => 'Payment heads fetched successfully.',
        'mode' => 'bank',
        'auto_select' => false,
        'selected_value' => null,
        'data' => $data,
    ], 200);
}


public function getSuspenseAmount(Request $r)
{
    $r->validate([
       
        'sales_employee_id' => 'required|integer',
        'payment_head_id' => 'required|integer',
    ]);

    $data = SuspenseIssue::where('sales_employee_id', $r->sales_employee_id)
        ->latest('id')
        ->first();

    if (!$data) {
        return response()->json([
            'message' => 'No suspense amount found',
            'amount' => 0
        ], 404);
    }

    return response()->json([
        'message' => 'Suspense amount fetched successfully',
        'data' => [
            'sales_employee_id' => $data->sales_employee_id,
            'payment_head_id' => $r->payment_head_id,
            'amount' => $data->advance_amount,
        ]
    ]);
}

public function search0000000(Request $r): JsonResponse
{
    $validated = $r->validate([
        'sales_employee_id' => 'required|integer',
        'company_id' => 'nullable|integer',
        'sector_id' => 'nullable|integer',
    ]);

    $employeeId = (int) $validated['sales_employee_id'];

    // =====================================
    // 1. Employee Information
    // =====================================

    $employee = SalesEmployeeFlat::query()
        ->where('employeeId', $employeeId)
        ->first();

    if (!$employee) {
        return response()->json([
            'status' => 'error',
            'message' => 'Employee not found.',
        ], 404);
    }

    // =====================================
    // 2. Approved Suspense Issues
    // =====================================

    // $suspenseQuery = SuspenseIssue::query()
    //     ->where('status', 'approved')
    //     ->where('sales_employee_id', $employeeId);

    // if ($r->filled('company_id')) {
    //     $suspenseQuery->where(
    //         'company_id',
    //         $validated['company_id']
    //     );
    // }

    // if ($r->filled('sector_id')) {
    //     $suspenseQuery->where(
    //         'sector_id',
    //         $validated['sector_id']
    //     );
    // }

    // $suspense = $suspenseQuery
    //     ->orderBy('issue_date', 'desc')
    //     ->orderBy('id', 'desc')
    //     ->get();




$suspenseQuery = SuspenseIssue::query()
    ->with([
        'company',
        'sector',
        'employee',
        'accountLedgerName',
        'bank',
        'createdBy',
        'approvedBy',
    ])
    ->where('status', 'approved')
    ->where('sales_employee_id', $employeeId);

if ($r->filled('company_id')) {
    $suspenseQuery->where(
        'company_id',
        $validated['company_id']
    );
}

if ($r->filled('sector_id')) {
    $suspenseQuery->where(
        'sector_id',
        $validated['sector_id']
    );
}

$suspense = $suspenseQuery
    ->orderByDesc('issue_date')
    ->orderByDesc('id')
    ->get()
    ->map(function ($issue) {
        return array_merge(
            $issue->attributesToArray(),
            [
                'companyName' =>
                    $issue->company?->nameEn,

                'sectorName' =>
                    $issue->sector?->name,

                'employeeName' =>
                    $issue->employee?->employeeName,

                'receiveAccountHeadName' =>
                    $issue->accountLedgerName?->name,

                'paymentHeadName' =>
                    $issue->bank?->name,

                'createdByName' =>
                    $issue->createdBy?->name,

                'approvedByName' =>
                    $issue->approvedBy?->name,
            ]
        );
    });


    // =====================================
    // 3. Approved Employee Expenses
    // =====================================

    $expenseQuery = ExpenditureVoucher::query()
        ->where('status', 'approved')

        // Find vouchers containing this employee
        ->whereHas('items', function ($q) use ($employeeId) {
            $q->where('employeeId', $employeeId);
        })

        ->with([
            'company',
            'sector',
            'dealer',
            'createdByUser:id,name',
            'approvedByUser:id,name',

            // Only return this employee's items
            'items' => function ($q) use ($employeeId) {
                $q->where('employeeId', $employeeId)
                    ->with([
                        'ledger',
                        'payableAccountLedgerName',
                        'department',
                        'vehicle',
                        'flock',
                        'employee',
                    ]);
            },
        ]);

    if ($r->filled('company_id')) {
        $expenseQuery->where(
            'companyId',
            $validated['company_id']
        );
    }

    if ($r->filled('sector_id')) {
        $expenseQuery->where(
            'sectorId',
            $validated['sector_id']
        );
    }

    $expenses = $expenseQuery
        ->orderBy('voucherDate', 'desc')
        ->orderBy('id', 'desc')
        ->get();

    // =====================================
    // 4. Combined Response
    // =====================================

    return response()->json([
        'status' => 'success',

        'suspense' => $suspense,

        'expense' => ExpenditureVoucherResource::collection(
            $expenses
        )->resolve($r),

        'empoloyee' => $employee,

    ], 200);
}





public function search002(Request $r): JsonResponse
{
    $validated = $r->validate([
        'sales_employee_id' => 'required|integer',
        'company_id' => 'nullable|integer',
        'sector_id' => 'nullable|integer',

        // NEW: Only needed when editing a settlement
        'settlement_id' => 'nullable|integer|exists:suspense_settlements,id',
    ]);

    $employeeId = (int) $validated['sales_employee_id'];

    $settlementId = !empty($validated['settlement_id'])
        ? (int) $validated['settlement_id']
        : null;

    // =====================================
    // 1. Employee Information
    // =====================================

    $employee = SalesEmployeeFlat::query()
        ->where('employeeId', $employeeId)
        ->first();

    if (!$employee) {
        return response()->json([
            'status' => 'error',
            'message' => 'Employee not found.',
        ], 404);
    }

    // =====================================
    // NEW: Validate Edit Settlement
    // =====================================

    if ($settlementId !== null) {

        $settlement = SuspenseSettlement::query()
            ->findOrFail($settlementId);

        if (
            (int) $settlement->sales_employee_id !== $employeeId ||
            (
                $r->filled('company_id') &&
                (int) $settlement->company_id !==
                    (int) $validated['company_id']
            ) ||
            (
                $r->filled('sector_id') &&
                (int) $settlement->sector_id !==
                    (int) $validated['sector_id']
            )
        ) {
            throw ValidationException::withMessages([
                'settlement_id' => [
                    'Settlement does not match company, sector or employee.'
                ],
            ]);
        }
    }

    // =====================================
    // 2. Approved Suspense Issues
    // =====================================

    $suspenseQuery = SuspenseIssue::query()
        ->with([
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ])
        ->where('sales_employee_id', $employeeId);

    if ($r->filled('company_id')) {
        $suspenseQuery->where(
            'company_id',
            $validated['company_id']
        );
    }

    if ($r->filled('sector_id')) {
        $suspenseQuery->where(
            'sector_id',
            $validated['sector_id']
        );
    }

    // =====================================
    // NEW: Available Suspense + Own Settlement
    // =====================================

    $suspenseQuery->where(function ($query) use ($settlementId) {

        // Available suspense issues.
        $query->where(function ($available) {

            $available->where('status', 'approved');

            // Not used in settlement details.
            $available->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('suspense_settlement_details as ssd')
                    ->where('ssd.source_type', 'suspense_issue')
                    ->whereColumn(
                        'ssd.source_id',
                        'suspense_issues.id'
                    );
            });

            // Not used as main suspense_id.
            $available->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('suspense_settlements as ss')
                    ->whereColumn(
                        'ss.suspense_id',
                        'suspense_issues.id'
                    );
            });
        });

        // Edit mode: additionally allow issues
        // belonging to the selected settlement.
        if ($settlementId !== null) {

            $query->orWhere(function ($own) use ($settlementId) {

                $own->whereExists(function ($sub) use ($settlementId) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlement_details as ssd')
                        ->where('ssd.source_type', 'suspense_issue')
                        ->whereColumn(
                            'ssd.source_id',
                            'suspense_issues.id'
                        )
                        ->where(
                            'ssd.settlement_id',
                            $settlementId
                        );
                });

                $own->orWhereExists(function ($sub) use ($settlementId) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlements as ss')
                        ->whereColumn(
                            'ss.suspense_id',
                            'suspense_issues.id'
                        )
                        ->where('ss.id', $settlementId);
                });
            });
        }
    });

    // =====================================
    // Existing Suspense Response Mapping
    // =====================================

    $suspense = $suspenseQuery
        ->orderByDesc('issue_date')
        ->orderByDesc('id')
        ->get()
        ->map(function ($issue) {
            return array_merge(
                $issue->attributesToArray(),
                [
                    'companyName' =>
                        $issue->company?->nameEn,

                    'sectorName' =>
                        $issue->sector?->name,

                    'employeeName' =>
                        $issue->employee?->employeeName,

                    'receiveAccountHeadName' =>
                        $issue->accountLedgerName?->name,

                    'paymentHeadName' =>
                        $issue->bank?->name,

                    'createdByName' =>
                        $issue->createdBy?->name,

                    'approvedByName' =>
                        $issue->approvedBy?->name,
                ]
            );
        });

    // =====================================
    // 3. Approved Employee Expenses
    // =====================================

    $expenseQuery = ExpenditureVoucher::query()

        // Find vouchers containing this employee
        ->whereHas('items', function ($q) use ($employeeId) {
            $q->where('employeeId', $employeeId);
        })

        ->with([
            'company',
            'sector',
            'dealer',
            'createdByUser:id,name',
            'approvedByUser:id,name',

            // Only return this employee's items
            'items' => function ($q) use ($employeeId) {
                $q->where('employeeId', $employeeId)
                    ->with([
                        'ledger',
                        'payableAccountLedgerName',
                        'department',
                        'vehicle',
                        'flock',
                        'employee',
                    ]);
            },
        ]);

    if ($r->filled('company_id')) {
        $expenseQuery->where(
            'companyId',
            $validated['company_id']
        );
    }

    if ($r->filled('sector_id')) {
        $expenseQuery->where(
            'sectorId',
            $validated['sector_id']
        );
    }

    // =====================================
    // NEW: Available Expenses + Own Settlement
    // =====================================

    $expenseQuery->where(function ($query) use ($settlementId) {

        // Available approved expenses.
        $query->where(function ($available) {

            $available->where('status', 'approved');

            // Not linked to any settlement.
            $available->whereNull('settlement_id');

            // Not recorded in settlement details.
            $available->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('suspense_settlement_details as ssd')
                    ->whereIn('ssd.source_type', [
                        'sales_expense',
                        'expense_voucher',
                    ])
                    ->whereColumn(
                        'ssd.source_id',
                        'expenditure_vouchers.id'
                    );
            });
        });

        // Edit mode: additionally allow expenses
        // belonging to the selected settlement.
        if ($settlementId !== null) {

            $query->orWhere(function ($own) use ($settlementId) {

                $own->where(
                    'settlement_id',
                    $settlementId
                );

                $own->orWhere(function ($linked) use ($settlementId) {

                    // Protect against inconsistent links
                    // pointing to another settlement.
                    $linked->where(function ($q) use ($settlementId) {
                        $q->whereNull('settlement_id')
                            ->orWhere(
                                'settlement_id',
                                $settlementId
                            );
                    });

                    $linked->whereExists(function ($sub) use ($settlementId) {
                        $sub->selectRaw('1')
                            ->from('suspense_settlement_details as ssd')
                            ->whereIn('ssd.source_type', [
                                'sales_expense',
                                'expense_voucher',
                            ])
                            ->whereColumn(
                                'ssd.source_id',
                                'expenditure_vouchers.id'
                            )
                            ->where(
                                'ssd.settlement_id',
                                $settlementId
                            );
                    });
                });
            });
        }
    });

    $expenses = $expenseQuery
        ->orderBy('voucherDate', 'desc')
        ->orderBy('id', 'desc')
        ->get();

    // =====================================
    // 4. Combined Response
    // =====================================

    return response()->json([
        'status' => 'success',

        'suspense' => $suspense,

        'expense' => ExpenditureVoucherResource::collection(
            $expenses
        )->resolve($r),

        'empoloyee' => $employee,

    ], 200);
}


public function search(Request $r): JsonResponse
{
    $validated = $r->validate([
        'sales_employee_id' => 'required|integer',
        'company_id' => 'nullable|integer',
        'sector_id' => 'nullable|integer',
        'settlement_id' => 'nullable|integer|exists:suspense_settlements,id',
    ]);

    $employeeId = (int) $validated['sales_employee_id'];

    $settlementId = !empty($validated['settlement_id'])
        ? (int) $validated['settlement_id']
        : null;

    // =====================================
    // 1. Employee Information
    // =====================================

    $employee = SalesEmployeeFlat::query()
        ->where('employeeId', $employeeId)
        ->first();

    if (!$employee) {
        return response()->json([
            'status' => 'error',
            'message' => 'Employee not found.',
        ], 404);
    }

    // =====================================
    // 2. Validate Edit Settlement
    // =====================================

    if ($settlementId !== null) {

        $settlement = SuspenseSettlement::query()
            ->findOrFail($settlementId);

        if (
            (int) $settlement->sales_employee_id !== $employeeId ||
            (
                $r->filled('company_id') &&
                (int) $settlement->company_id !==
                    (int) $validated['company_id']
            ) ||
            (
                $r->filled('sector_id') &&
                (int) $settlement->sector_id !==
                    (int) $validated['sector_id']
            )
        ) {
            throw ValidationException::withMessages([
                'settlement_id' => [
                    'Settlement does not match company, sector or employee.'
                ],
            ]);
        }
    }

    // =====================================
    // 3. Approved Suspense Issues
    // =====================================

    $suspenseQuery = SuspenseIssue::query()
        ->with([
            'company',
            'sector',
            'employee',
            'accountLedgerName',
            'bank',
            'createdBy',
            'approvedBy',
        ])
        ->where('sales_employee_id', $employeeId);

    if ($r->filled('company_id')) {
        $suspenseQuery->where(
            'company_id',
            $validated['company_id']
        );
    }

    if ($r->filled('sector_id')) {
        $suspenseQuery->where(
            'sector_id',
            $validated['sector_id']
        );
    }

    // =====================================
    // 4. Available Suspense + Own Settlement
    // =====================================

    $suspenseQuery->where(function ($query) use ($settlementId) {

        $query->where(function ($available) {

            $available->where('status', 'approved');

            // Not used in settlement details
            $available->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('suspense_settlement_details as ssd')
                    ->where('ssd.source_type', 'suspense_issue')
                    ->whereColumn(
                        'ssd.source_id',
                        'suspense_issues.id'
                    );
            });

            // Not used as main suspense_id
            $available->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('suspense_settlements as ss')
                    ->whereColumn(
                        'ss.suspense_id',
                        'suspense_issues.id'
                    );
            });
        });

        // Edit: allow own suspense issues
        if ($settlementId !== null) {

            $query->orWhere(function ($own) use ($settlementId) {

                $own->whereExists(function ($sub) use ($settlementId) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlement_details as ssd')
                        ->where('ssd.source_type', 'suspense_issue')
                        ->whereColumn(
                            'ssd.source_id',
                            'suspense_issues.id'
                        )
                        ->where('ssd.settlement_id', $settlementId);
                });

                $own->orWhereExists(function ($sub) use ($settlementId) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlements as ss')
                        ->whereColumn(
                            'ss.suspense_id',
                            'suspense_issues.id'
                        )
                        ->where('ss.id', $settlementId);
                });
            });
        }
    });

    $suspense = $suspenseQuery
        ->orderByDesc('issue_date')
        ->orderByDesc('id')
        ->get()
        ->map(function ($issue) {
            return array_merge(
                $issue->attributesToArray(),
                [
                    'companyName' =>
                        $issue->company?->nameEn,

                    'sectorName' =>
                        $issue->sector?->name,

                    'employeeName' =>
                        $issue->employee?->employeeName,

                    'receiveAccountHeadName' =>
                        $issue->accountLedgerName?->name,

                    'paymentHeadName' =>
                        $issue->bank?->name,

                    'createdByName' =>
                        $issue->createdBy?->name,

                    'approvedByName' =>
                        $issue->approvedBy?->name,
                ]
            );
        });

    // =====================================
    // 5. Approved Employee Expenses
    // =====================================

    $expenseQuery = ExpenditureVoucher::query()

        // Find vouchers containing this employee
        ->whereHas('items', function ($q) use ($employeeId) {
            $q->where('employeeId', $employeeId);
        })

        ->with([
            'company',
            'sector',
            'dealer',
            'createdByUser:id,name',
            'approvedByUser:id,name',

            // Only return this employee's items
            'items' => function ($q) use ($employeeId) {
                $q->where('employeeId', $employeeId)
                    ->with([
                        'ledger',
                        'payableAccountLedgerName',
                        'department',
                        'vehicle',
                        'flock',
                        'employee',
                    ]);
            },
        ]);

    if ($r->filled('company_id')) {
        $expenseQuery->where(
            'companyId',
            $validated['company_id']
        );
    }

    if ($r->filled('sector_id')) {
        $expenseQuery->where(
            'sectorId',
            $validated['sector_id']
        );
    }

    // =====================================
    // 6. Available Expense + Own Settlement
    // =====================================

    $expenseQuery->where(function ($query) use ($settlementId) {

        $query->where(function ($available) {

            $available->where('status', 'approved');

            $available->whereNull('settlement_id');

            $available->whereNotExists(function ($sub) {
                $sub->selectRaw('1')
                    ->from('suspense_settlement_details as ssd')
                    ->whereIn('ssd.source_type', [
                        'sales_expense',
                        'expense_voucher',
                    ])
                    ->whereColumn(
                        'ssd.source_id',
                        'expenditure_vouchers.id'
                    );
            });
        });

        // Edit: allow own expenses, including drafts
        if ($settlementId !== null) {

            $query->orWhere(function ($own) use ($settlementId) {

                $own->where(
                    'settlement_id',
                    $settlementId
                );

                $own->orWhere(function ($linked) use ($settlementId) {

                    $linked->where(function ($q) use ($settlementId) {
                        $q->whereNull('settlement_id')
                            ->orWhere(
                                'settlement_id',
                                $settlementId
                            );
                    });

                    $linked->whereExists(function ($sub) use ($settlementId) {
                        $sub->selectRaw('1')
                            ->from('suspense_settlement_details as ssd')
                            ->whereIn('ssd.source_type', [
                                'sales_expense',
                                'expense_voucher',
                            ])
                            ->whereColumn(
                                'ssd.source_id',
                                'expenditure_vouchers.id'
                            )
                            ->where(
                                'ssd.settlement_id',
                                $settlementId
                            );
                    });
                });
            });
        }
    });

    $expenses = $expenseQuery
        ->orderBy('voucherDate', 'desc')
        ->orderBy('id', 'desc')
        ->get();

    // =====================================
    // 7. NEW: Detect Why Search Is Empty
    // =====================================

    $suspenseCount = $suspense->count();
    $expenseCount = $expenses->count();

    if (
        $settlementId === null &&
        $suspenseCount === 0 &&
        $expenseCount === 0
    ) {

        // Check whether this employee has
        // already-used approved suspense issues.
        $usedSuspenseQuery = SuspenseIssue::query()
            ->where('sales_employee_id', $employeeId)
            ->where('status', 'approved');

        if ($r->filled('company_id')) {
            $usedSuspenseQuery->where(
                'company_id',
                $validated['company_id']
            );
        }

        if ($r->filled('sector_id')) {
            $usedSuspenseQuery->where(
                'sector_id',
                $validated['sector_id']
            );
        }

        $hasUsedSuspense = $usedSuspenseQuery
            ->where(function ($query) {

                $query->whereExists(function ($sub) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlement_details as ssd')
                        ->where('ssd.source_type', 'suspense_issue')
                        ->whereColumn(
                            'ssd.source_id',
                            'suspense_issues.id'
                        );
                });

                $query->orWhereExists(function ($sub) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlements as ss')
                        ->whereColumn(
                            'ss.suspense_id',
                            'suspense_issues.id'
                        );
                });
            })
            ->exists();

        // Check whether this employee has
        // already-used approved expenses.
        $usedExpenseQuery = ExpenditureVoucher::query()
            ->where('status', 'approved')
            ->whereHas('items', function ($q) use ($employeeId) {
                $q->where('employeeId', $employeeId);
            });

        if ($r->filled('company_id')) {
            $usedExpenseQuery->where(
                'companyId',
                $validated['company_id']
            );
        }

        if ($r->filled('sector_id')) {
            $usedExpenseQuery->where(
                'sectorId',
                $validated['sector_id']
            );
        }

        $hasUsedExpense = $usedExpenseQuery
            ->where(function ($query) {

                $query->whereNotNull('settlement_id');

                $query->orWhereExists(function ($sub) {
                    $sub->selectRaw('1')
                        ->from('suspense_settlement_details as ssd')
                        ->whereIn('ssd.source_type', [
                            'sales_expense',
                            'expense_voucher',
                        ])
                        ->whereColumn(
                            'ssd.source_id',
                            'expenditure_vouchers.id'
                        );
                });
            })
            ->exists();

        // =====================================
        // 8. NEW: Meaningful Error Response
        // =====================================

        if ($hasUsedSuspense || $hasUsedExpense) {

            return response()->json([
                'status' => 'error',
                'message' =>
                    'No available suspense or expense found. '
                    . 'This employee has records already used in a settlement. '
                    . 'Please check the Settlement Index.',

                'code' => 'ALREADY_SETTLED',

                'suspense' => [],
                'expense' => [],
                'empoloyee' => $employee,

            ], 409);
        }

        // No approved/unsettled records available.
        return response()->json([
            'status' => 'error',
            'message' =>
                'No available approved suspense or expense found '
                . 'for the selected company, sector and employee.',

            'code' => 'NO_AVAILABLE_RECORDS',

            'suspense' => [],
            'expense' => [],
            'empoloyee' => $employee,

        ], 404);
    }

    // =====================================
    // 9. Combined Response (Existing)
    // =====================================

    return response()->json([
        'status' => 'success',

        'suspense' => $suspense,

        'expense' => ExpenditureVoucherResource::collection(
            $expenses
        )->resolve($r),

        'empoloyee' => $employee,

    ], 200);
}




}
