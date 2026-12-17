<?php
namespace App\Http\Controllers;

use App\Models\SalesEmployeeFlat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
class SalesEmployeeFlatController extends Controller
{
    public function index000Main()
    {
        $data = DB::table('sales_employees_flat')
        ->whereRaw('LOWER("status") = ?', ['approved'])
            ->select([
                'id',
                'employeeId',
                'employeeName',
                'phone_number',
                'officeNumber',
                'companyName',
                'sectorName',
                'departmentName',
                'designationName',
                'status',
                'sGross',
                'jDate',
                'tLeave',
            ])
            ->get();

        return response()->json([
            'data' => $data
        ]);
    }


    public function index()
{
    $data = DB::table('sales_employees_flat as sef')
        ->leftJoin('zones as z', 'z.id', '=', 'sef.zoneId')
        ->whereRaw('LOWER("sef"."status") = ?', ['approved'])
        ->select([
            'sef.id',
            'sef.employeeId',
            'sef.employeeName',
            'sef.phone_number',
            'sef.officeNumber',
            'sef.companyName',
            'sef.sectorName',
            'sef.departmentName',
            'sef.designationName',
            'sef.status',
            'sef.sGross',
            'sef.jDate',
            'sef.tLeave',
            'sef.zoneId',
            'z.zoneName',
        ])
        ->get();

    return response()->json([
        'data' => $data
    ]);
}


 //only single department wise
//     public function index()
// {
//     $user = Auth::user();

//     $query = DB::table('sales_employees_flat')
//         ->select([
//             'id',
//             'employeeId',
//             'employeeName',
//             'phone_number',
//             'companyName',
//             'sectorName',
//             'departmentName',
//             'designationName',
//             'status',
//             'sGross',
//             'jDate',
//             'tLeave',
//         ]);

//     // Super Admin all data
//     if ($user->isSuperAdmin) {
//         $data = $query->get();
//     } else {
//         $empInfo = DB::table('sales_employees_flat')
//             ->where('employeeId', $user->employeeId)
//             ->first();

//         if ($empInfo && $empInfo->departmentName) {
//             $query->where('departmentName', $empInfo->departmentName);
//         } else {
//             $query->whereRaw('1=0');
//         }

//         $data = $query->get();
//     }

//     return response()->json([
//         'data' => $data
//     ]);
// }


public function withoutProductionFarm000Main()
    {
        $data = DB::table('sales_employees_flat')
            ->select([
                'id',
                'employeeId',
                'employeeName',
                'phone_number',
                'officeNumber',
                'companyName',
                'sectorName',
                'departmentName',
                'designationName',
                'status',
                'sGross',
                'jDate',
                'tLeave',
            ])
            ->where('departmentName', '!=', 'Production Farm')
           // ->whereRaw('LOWER("status") = ?', ['approved'])
            ->whereRaw(
                'LOWER(TRIM(CAST("status" AS TEXT))) = ?',
                ['approved']
            )
            ->orderByRaw("
            CASE
                WHEN \"sales_employees_flat\".\"departmentName\" = 'Sales & Marketing' THEN 1
                WHEN \"sales_employees_flat\".\"departmentName\" = 'Accounts Department' THEN 2
                WHEN \"sales_employees_flat\".\"departmentName\" = 'IT Department' THEN 3
                ELSE 4
            END
        ")
            ->get();

        return response()->json([
            'data' => $data
        ]);
    }

    public function withoutProductionFarm()
{
    $data = DB::table('sales_employees_flat as sef')
        ->leftJoin('zones as z', 'z.id', '=', 'sef.zoneId')
        ->select([
            'sef.id',
            'sef.employeeId',
            'sef.employeeName',
            'sef.phone_number',
            'sef.officeNumber',
            'sef.companyName',
            'sef.sectorName',
            'sef.departmentName',
            'sef.designationName',
            'sef.status',
            'sef.sGross',
            'sef.jDate',
            'sef.tLeave',
            'sef.zoneId',
            'z.zoneName',
        ])
        ->where('sef.departmentName', '!=', 'Production Farm')
        ->whereRaw(
            'LOWER(TRIM(CAST("sef"."status" AS TEXT))) = ?',
            ['approved']
        )
        ->orderByRaw("
            CASE
                WHEN \"sef\".\"departmentName\" = 'Sales & Marketing' THEN 1
                WHEN \"sef\".\"departmentName\" = 'Accounts Department' THEN 2
                WHEN \"sef\".\"departmentName\" = 'IT Department' THEN 3
                ELSE 4
            END
        ")
        ->get();

    return response()->json([
        'data' => $data
    ]);
}
    public function store(Request $request)
    {
        $validated = $request->validate([
            'employeeName' => 'required|string',
            'phone_number' => 'string',
            'officeNumber' => 'string',
            'companyName' => 'required|string',
            'sectorName' => 'nullable|string',
            'departmentName' => 'nullable|string',
            'designationName' => 'nullable|string',
            'status' => 'required|in:approved,pending,rejected',
            'sGross' => 'nullable|numeric',
            'jDate' => 'nullable|date',
            'tLeave' => 'nullable|integer',
            'zoneId' => 'nullable|integer',
        ]);

        $record = SalesEmployeeFlat::create($validated);

        return response()->json([
            'message' => 'Sales employee record created successfully',
            'data' => $record
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $record = SalesEmployeeFlat::find($id);

        if (!$record) {
            return response()->json([
                'message' => 'Sales employee record not found',
                'data' => null
            ], 404);
        }

        $validated = $request->validate([
            'employeeName' => 'required|string',
            'phone_number' => 'nullable|string',
            'officeNumber' => 'nullable|string',
            'companyName' => 'required|string',
            'sectorName' => 'nullable|string',
            'departmentName' => 'nullable|string',
            'designationName' => 'nullable|string',
            'status' => 'required|in:approved,pending,rejected',
            'sGross' => 'nullable|numeric',
            'jDate' => 'nullable|date',
            'tLeave' => 'nullable|integer',
            'zoneId' => 'nullable|integer',
        ]);

        $record->update($validated);

        $updatedRecord = DB::table('sales_employees_flat as sef')
            ->leftJoin('zones as z', 'z.id', '=', 'sef.zoneId')
            ->where('sef.id', $record->id)
            ->select([
                'sef.id',
                'sef.employeeId',
                'sef.employeeName',
                'sef.phone_number',
                'sef.officeNumber',
                'sef.companyName',
                'sef.sectorName',
                'sef.departmentName',
                'sef.designationName',
                'sef.status',
                'sef.sGross',
                'sef.jDate',
                'sef.tLeave',
                'sef.zoneId',
                'z.zoneName',
            ])
            ->first();

        return response()->json([
            'message' => 'Sales employee record updated successfully',
            'data' => $updatedRecord
        ]);
    }

   
/**
 * Employee Suspense Ledger Configuration
 *
 * Verify these IDs against your Account Master.
 */
private int $defaultCompanyId = 3;
private int $defaultClassId = 1;       // Asset
private int $defaultGroupId = 2;       // Current Asset
private int $defaultSubGroupId = 2;   // Employee Suspense
private string $defaultPartyType = 'E';

/**
 * Sync all APPROVED employees' suspense ledgers.
 *
 * All departments and all designations are included.
 */
public function syncEmployeeLedgersoooo(Request $request)
{
    $validated = $request->validate([
        'employee_id' => 'nullable|integer|min:1',
        'company_id' => 'nullable|integer|min:1',
        'sector_name' => 'nullable|string|max:255',
    ]);

    $companyId = (int) (
        $validated['company_id'] ?? $this->defaultCompanyId
    );

    $classId = $this->defaultClassId;
    $groupId = $this->defaultGroupId;
    $subGroupId = $this->defaultSubGroupId;
    $partyType = $this->defaultPartyType;

    // ==========================================
    // 1. Fetch ALL Approved Employees
    // ==========================================

    $employeesQuery = DB::table('sales_employees_flat')
        ->select([
            'employeeId',
            'employeeName',
            'companyName',
            'sectorName',
            'departmentName',
            'designationName',
            'status',
        ])
        ->whereNotNull('employeeId')
        ->whereNotNull('employeeName')
        ->whereRaw(
            'LOWER(TRIM(status)) = ?',
            ['approved']
        );

    // Optional employee filter
    if (!empty($validated['employee_id'])) {
        $employeesQuery->where(
            'employeeId',
            $validated['employee_id']
        );
    }

    // Optional sector filter
    if (!empty($validated['sector_name'])) {
        $employeesQuery->where(
            'sectorName',
            $validated['sector_name']
        );
    }

    $employees = $employeesQuery
        ->orderBy('employeeId')
        ->get()
        ->unique('employeeId')
        ->values();

    if ($employees->isEmpty()) {
        return response()->json([
            'success' => false,
            'message' => 'No approved employees found.',
            'data' => [],
        ], 404);
    }

    $created = [];
    $updated = [];
    $skipped = [];

    // ==========================================
    // 2. Validate Account Classification
    // ==========================================

    $groupExists = DB::table('account_groups')
        ->where('id', $groupId)
        ->where('classId', $classId)
        ->exists();

    $subGroupExists = DB::table('account_sub_groups')
        ->where('id', $subGroupId)
        ->where('groupId', $groupId)
        ->exists();

    if (!$groupExists || !$subGroupExists) {
        return response()->json([
            'success' => false,
            'message' => 'Invalid suspense ledger group or subgroup configuration.',
            'groupId' => $groupId,
            'subGroupId' => $subGroupId,
        ], 422);
    }

    // ==========================================
    // 3. Create / Update Employee Ledgers
    // ==========================================

    try {

        DB::transaction(function () use (
            $employees,
            $companyId,
            $classId,
            $groupId,
            $subGroupId,
            $partyType,
            &$created,
            &$updated,
            &$skipped
        ) {

            foreach ($employees as $emp) {

                $employeeId = (int) $emp->employeeId;

                $employeeName = trim(
                    (string) $emp->employeeName
                );

                if ($employeeId <= 0 || $employeeName === '') {
                    $skipped[] = [
                        'employeeId' => $employeeId,
                        'reason' => 'Invalid employee information.',
                    ];

                    continue;
                }

                // ==================================
                // Ledger Name & Code
                // ==================================

                $ledgerName = 'Employee Suspense - '
                    . $employeeName;

                $ledgerCode = 'EMP-SUS-C'
                    . $companyId
                    . '-'
                    . str_pad(
                        (string) $employeeId,
                        6,
                        '0',
                        STR_PAD_LEFT
                    );

                $description = implode(
                    ' | ',
                    array_filter([
                        'Employee Suspense / Advance',
                        $emp->departmentName,
                        $emp->designationName,
                        $emp->sectorName,
                    ])
                );

                // ==================================
                // Existing Ledger
                // ==================================

                $existingLedgers = DB::table('account_ledger_name')
                    ->where('company_id', $companyId)
                    ->where('partyType', $partyType)
                    ->where('partyId', $employeeId)
                    ->whereNull('deleted_at')
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get();

                if ($existingLedgers->count() > 1) {
                    $skipped[] = [
                        'employeeId' => $employeeId,
                        'employeeName' => $employeeName,
                        'reason' => 'Multiple employee ledgers found in the same company.',
                    ];

                    continue;
                }

                $existing = $existingLedgers->first();

                // ==================================
                // Unique Ledger Code Check
                // ==================================

                $codeConflict = DB::table('account_ledger_name')
                    ->where('code', $ledgerCode)
                    ->whereNull('deleted_at')
                    ->when(
                        $existing,
                        fn ($query) => $query->where(
                            'id',
                            '!=',
                            $existing->id
                        )
                    )
                    ->exists();

                if ($codeConflict) {
                    $skipped[] = [
                        'employeeId' => $employeeId,
                        'employeeName' => $employeeName,
                        'reason' => 'Ledger code already exists.',
                    ];

                    continue;
                }

                $ledgerData = [
                    'name' => $ledgerName,
                    'code' => $ledgerCode,
                    'groupId' => $groupId,
                    'subGroupId' => $subGroupId,
                    'description' => $description,
                    'company_id' => $companyId,
                    'classId' => $classId,
                    'nature' => 'Debit',
                    'is_active' => true,
                    'is_posting_allowed' => true,
                    'partyId' => $employeeId,
                    'partyType' => $partyType,
                    'updated_at' => now(),
                ];

                // ==================================
                // UPDATE Existing Ledger
                // ==================================

                if ($existing) {

                    $hasTransactions = DB::table('transactions')
                        ->where('chartOfHeadId', $existing->id)
                        ->exists();

                    if ($hasTransactions) {
                        $skipped[] = [
                            'employeeId' => $employeeId,
                            'employeeName' => $employeeName,
                            'ledger_id' => $existing->id,
                            'reason' => 'Ledger has posted transactions; manual review required.',
                        ];

                        continue;
                    }

                    DB::table('account_ledger_name')
                        ->where('id', $existing->id)
                        ->update($ledgerData);

                    $updated[] = [
                        'ledger_id' => $existing->id,
                        'employeeId' => $employeeId,
                        'employeeName' => $employeeName,
                        'departmentName' => $emp->departmentName,
                        'designationName' => $emp->designationName,
                        'ledgerName' => $ledgerName,
                        'ledgerCode' => $ledgerCode,
                    ];

                    continue;
                }

                // ==================================
                // CREATE New Ledger
                // ==================================

                $newId = DB::table('account_ledger_name')
                    ->insertGetId(
                        array_merge(
                            $ledgerData,
                            [
                                'opening_balance' => 0,
                                'current_balance' => 0,
                                'chicksCurrentBalance' => 0,
                                'othersPCurrentBalance' => 0,
                                'created_at' => now(),
                                'deleted_at' => null,
                            ]
                        )
                    );

                $created[] = [
                    'ledger_id' => $newId,
                    'employeeId' => $employeeId,
                    'employeeName' => $employeeName,
                    'departmentName' => $emp->departmentName,
                    'designationName' => $emp->designationName,
                    'ledgerName' => $ledgerName,
                    'ledgerCode' => $ledgerCode,
                ];
            }

        }, 3);

        // ==========================================
        // 4. Success Response
        // ==========================================

        return response()->json([
            'success' => true,
            'message' => 'All approved employee suspense ledgers synced successfully.',
            'company_id' => $companyId,

            'summary' => [
                'found' => $employees->count(),
                'created' => count($created),
                'updated' => count($updated),
                'skipped' => count($skipped),
            ],

            'created_rows' => $created,
            'updated_rows' => $updated,
            'skipped_rows' => $skipped,
        ]);

    } catch (\Throwable $e) {

        report($e);

        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Employee suspense ledger sync failed.', 500);
    }
}


public function syncEmployeeLedgers(Request $request)
{
    $validated = $request->validate([
        'employee_id' => 'nullable|integer|min:1',
        'company_id' => 'required|integer|min:1|exists:companies,id',
        'sector_name' => 'nullable|string|max:255',
    ]);

    $companyId = (int) $validated['company_id'];

    $classId = $this->defaultClassId;
    $groupId = $this->defaultGroupId;
    $subGroupId = $this->defaultSubGroupId;
    $partyType = $this->defaultPartyType;

    // ==========================================
    // 1. Fetch ALL Approved Employees
    // ==========================================

    $employeesQuery = DB::table('sales_employees_flat')
        ->select([
            'employeeId',
            'employeeName',
            'companyName',
            'sectorName',
            'departmentName',
            'designationName',
            'status',
        ])
        ->whereNotNull('employeeId')
        ->whereNotNull('employeeName')
        ->whereRaw(
            'LOWER(TRIM(status)) = ?',
            ['approved']
        );

    // Optional employee filter
    if (!empty($validated['employee_id'])) {
        $employeesQuery->where(
            'employeeId',
            $validated['employee_id']
        );
    }

    // Optional sector filter
    if (!empty($validated['sector_name'])) {
        $employeesQuery->where(
            'sectorName',
            $validated['sector_name']
        );
    }

    $employees = $employeesQuery
        ->orderBy('employeeId')
        ->get()
        ->unique('employeeId')
        ->values();

    if ($employees->isEmpty()) {
        return response()->json([
            'success' => false,
            'message' => 'No approved employees found.',
            'data' => [],
        ], 404);
    }

    $created = [];
    $updated = [];
    $skipped = [];

    // ==========================================
    // 2. Validate Account Classification
    // ==========================================

    $groupExists = DB::table('account_groups')
        ->where('id', $groupId)
        ->where('classId', $classId)
        ->exists();

    $subGroupExists = DB::table('account_sub_groups')
        ->where('id', $subGroupId)
        ->where('groupId', $groupId)
        ->exists();

    if (!$groupExists || !$subGroupExists) {
        return response()->json([
            'success' => false,
            'message' => 'Invalid suspense ledger group or subgroup configuration.',
            'groupId' => $groupId,
            'subGroupId' => $subGroupId,
        ], 422);
    }

    // ==========================================
    // 3. Create / Update Employee Ledgers
    // ==========================================

    try {

        DB::transaction(function () use (
            $employees,
            $companyId,
            $classId,
            $groupId,
            $subGroupId,
            $partyType,
            &$created,
            &$updated,
            &$skipped
        ) {

            foreach ($employees as $emp) {

                $employeeId = (int) $emp->employeeId;

                $employeeName = trim(
                    (string) $emp->employeeName
                );

                if ($employeeId <= 0 || $employeeName === '') {
                    $skipped[] = [
                        'employeeId' => $employeeId,
                        'reason' => 'Invalid employee information.',
                    ];

                    continue;
                }

                // ==================================
                // Ledger Name & Code
                // ==================================

                $ledgerName = 'Employee Suspense - '
                    . $employeeName;

                $ledgerCode = 'EMP-SUS-C'
                    . $companyId
                    . '-'
                    . str_pad(
                        (string) $employeeId,
                        6,
                        '0',
                        STR_PAD_LEFT
                    );

                $description = implode(
                    ' | ',
                    array_filter([
                        'Employee Suspense / Advance',
                        $emp->departmentName,
                        $emp->designationName,
                        $emp->sectorName,
                    ])
                );

                // ==================================
                // Existing Ledger
                // ==================================

                $existingLedgers = DB::table('account_ledger_name')
                    ->where('company_id', $companyId)
                    ->where('partyType', $partyType)
                    ->where('partyId', $employeeId)
                    ->whereNull('deleted_at')
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get();

                if ($existingLedgers->count() > 1) {
                    $skipped[] = [
                        'employeeId' => $employeeId,
                        'employeeName' => $employeeName,
                        'reason' => 'Multiple employee ledgers found in the same company.',
                    ];

                    continue;
                }

                $existing = $existingLedgers->first();

                // ==================================
                // Unique Ledger Code Check
                // ==================================

                $codeConflict = DB::table('account_ledger_name')
                    ->where('code', $ledgerCode)
                    ->whereNull('deleted_at')
                    ->when(
                        $existing,
                        fn ($query) => $query->where(
                            'id',
                            '!=',
                            $existing->id
                        )
                    )
                    ->exists();

                if ($codeConflict) {
                    $skipped[] = [
                        'employeeId' => $employeeId,
                        'employeeName' => $employeeName,
                        'reason' => 'Ledger code already exists.',
                    ];

                    continue;
                }

                $ledgerData = [
                    'name' => $ledgerName,
                    'code' => $ledgerCode,
                    'groupId' => $groupId,
                    'subGroupId' => $subGroupId,
                    'description' => $description,
                    'company_id' => $companyId,
                    'classId' => $classId,
                    'nature' => 'Debit',
                    'is_active' => true,
                    'is_posting_allowed' => true,
                    'partyId' => $employeeId,
                    'partyType' => $partyType,
                    'updated_at' => now(),
                ];

                // ==================================
                // UPDATE Existing Ledger
                // ==================================

                if ($existing) {

                    $hasTransactions = DB::table('transactions')
                        ->where('chartOfHeadId', $existing->id)
                        ->exists();

                    if ($hasTransactions) {
                        $skipped[] = [
                            'employeeId' => $employeeId,
                            'employeeName' => $employeeName,
                            'ledger_id' => $existing->id,
                            'reason' => 'Ledger has posted transactions; manual review required.',
                        ];

                        continue;
                    }

                    DB::table('account_ledger_name')
                        ->where('id', $existing->id)
                        ->update($ledgerData);

                    $updated[] = [
                        'ledger_id' => $existing->id,
                        'employeeId' => $employeeId,
                        'employeeName' => $employeeName,
                        'departmentName' => $emp->departmentName,
                        'designationName' => $emp->designationName,
                        'ledgerName' => $ledgerName,
                        'ledgerCode' => $ledgerCode,
                    ];

                    continue;
                }

                // ==================================
                // CREATE New Ledger
                // ==================================

                $newId = DB::table('account_ledger_name')
                    ->insertGetId(
                        array_merge(
                            $ledgerData,
                            [
                                'opening_balance' => 0,
                                'current_balance' => 0,
                                'chicksCurrentBalance' => 0,
                                'othersPCurrentBalance' => 0,
                                'created_at' => now(),
                                'deleted_at' => null,
                            ]
                        )
                    );

                $created[] = [
                    'ledger_id' => $newId,
                    'employeeId' => $employeeId,
                    'employeeName' => $employeeName,
                    'departmentName' => $emp->departmentName,
                    'designationName' => $emp->designationName,
                    'ledgerName' => $ledgerName,
                    'ledgerCode' => $ledgerCode,
                ];
            }

        }, 3);

        // ==========================================
        // 4. Success Response
        // ==========================================

        return response()->json([
            'success' => true,
            'message' => 'Employee suspense ledgers synced for selected company.',
            'company_id' => $companyId,

            'summary' => [
                'found' => $employees->count(),
                'created' => count($created),
                'updated' => count($updated),
                'skipped' => count($skipped),
            ],

            'created_rows' => $created,
            'updated_rows' => $updated,
            'skipped_rows' => $skipped,
        ]);

    } catch (\Throwable $e) {

        report($e);

        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Employee suspense ledger sync failed.', 500);
    }
}


////
public function employeeeSuspenseLedgers00000(Request $request)
{
    $query = DB::table('sales_employees_flat as sef')
        ->leftJoin('account_ledger_name as aln', function ($join) {
            $join->on('aln.partyId', '=', 'sef.employeeId')
                 ->where('aln.partyType', '=', 'E')
                 ->whereNull('aln.deleted_at');
        })
        ->select([
            'sef.id',
            'sef.employeeId',
            'sef.employeeName',
            'sef.phone_number',
            'sef.companyName',
            'sef.sectorName',
            'sef.departmentName',
            'sef.designationName',
            'sef.status',
            'sef.sGross',
            'sef.jDate',
            'sef.tLeave',
            DB::raw('COALESCE(aln.current_balance, 0) as current_balance'),
            DB::raw('aln.id as ledger_id'),
            DB::raw('aln.name as ledger_name'),
            DB::raw('CASE WHEN aln.id IS NOT NULL THEN true ELSE false END as has_ledger'),
        ])
        ->whereRaw('LOWER("sef"."status") = ?', ['approved']);

    if ($request->filled('employeeId')) {
        $query->where('sef.employeeId', $request->employeeId);
    }

    $data = $query->orderBy('sef.employeeName')->get();

    return response()->json([
        'success' => true,
        'data' => $data
    ]);
}

public function employeeeSuspenseLedgers(Request $request)
{
    $validated = $request->validate([
        'employeeId' => ['nullable', 'integer', 'min:1'],
        'company_id' => ['required', 'integer', 'min:1', 'exists:companies,id'],
    ]);

    $companyId = (int) $validated['company_id'];

    $query = DB::table('sales_employees_flat as sef')
        ->leftJoin('account_ledger_name as aln', function ($join) use ($companyId) {
            $join->on('aln.partyId', '=', 'sef.employeeId')
                 ->where('aln.partyType', '=', 'E')
                 ->where('aln.company_id', '=', $companyId)
                 ->whereNull('aln.deleted_at');
        })
        ->select([
            'sef.id', 'sef.employeeId', 'sef.employeeName',
            'sef.phone_number', 'sef.companyName', 'sef.sectorName',
            'sef.departmentName', 'sef.designationName', 'sef.status',
            'sef.sGross', 'sef.jDate', 'sef.tLeave',
            DB::raw('COALESCE(aln.current_balance, 0) as current_balance'),
            DB::raw('aln.id as ledger_id'),
            DB::raw('aln.name as ledger_name'),
            DB::raw('CASE WHEN aln.id IS NOT NULL THEN true ELSE false END as has_ledger'),
        ])
        //->whereRaw('LOWER("sef"."status") = ?', ['approved']);
        ->whereRaw('LOWER(TRIM("sef"."status")) = ?', ['approved']);
        //->whereIn('sef.status', ['approved', 'Approved']);

    if (!empty($validated['employeeId'])) {
        $query->where('sef.employeeId', (int) $validated['employeeId']);
    }

    $data = $query->orderBy('sef.employeeName')->get();

    return response()->json([
        'success' => true,
        'data' => $data,
    ]);
}



}
