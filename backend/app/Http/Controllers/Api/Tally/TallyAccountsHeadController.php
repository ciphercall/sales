<?php

namespace App\Http\Controllers\Api\Tally;

use App\Http\Controllers\Controller;
use App\Models\AccountLedgerName;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TallyAccountsHeadController extends Controller
{
    /**
     * Examples:
     *
     * GET /api/tally/accounts-heads
     * GET /api/tally/accounts-heads?companyId=3
     * GET /api/tally/accounts-heads?ledgerId=10
     * GET /api/tally/accounts-heads?code=1000
     * GET /api/tally/accounts-heads?name=Current Account
     */
    public function index(Request $request)
    {
        try {
            $request->validate([
                'companyId' => [
                    'nullable',
                    'integer',
                    'exists:companies,id',
                ],

                'ledgerId' => [
                    'nullable',
                    'integer',
                    'exists:account_ledger_name,id',
                ],

                'classId' => [
                    'nullable',
                    'integer',
                ],

                'groupId' => [
                    'nullable',
                    'integer',
                ],

                'subGroupId' => [
                    'nullable',
                    'integer',
                ],

                'code' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                'name' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                'isActive' => [
                    'nullable',
                    'boolean',
                ],
            ]);

            /*
             |----------------------------------------------------------
             | Load Account Head Names
             |----------------------------------------------------------
             */
            $query = AccountLedgerName::query()
                ->with([
                    'company:id,nameEn',
                    'accountClass:id,name',
                    'accountGroup:id,name',
                    'accountSubGroup:id,name',
                ]);

            /*
             |----------------------------------------------------------
             | Optional filters
             |----------------------------------------------------------
             */
            if ($request->filled('companyId')) {
                $query->where(
                    'company_id',
                    $request->companyId
                );
            }

            if ($request->filled('ledgerId')) {
                $query->where(
                    'id',
                    $request->ledgerId
                );
            }

            if ($request->filled('classId')) {
                $query->where(
                    'classId',
                    $request->classId
                );
            }

            if ($request->filled('groupId')) {
                $query->where(
                    'groupId',
                    $request->groupId
                );
            }

            if ($request->filled('subGroupId')) {
                $query->where(
                    'subGroupId',
                    $request->subGroupId
                );
            }

            if ($request->filled('code')) {
                $code = trim(
                    (string) $request->code
                );

                $query->where(
                    'code',
                    'ILIKE',
                    '%' . $code . '%'
                );
            }

            if ($request->filled('name')) {
                $name = trim(
                    (string) $request->name
                );

                $query->where(
                    'name',
                    'ILIKE',
                    '%' . $name . '%'
                );
            }

            /*
             | If isActive is not passed,
             | return all active and inactive heads.
             */
            if ($request->has('isActive')) {
                $query->where(
                    'is_active',
                    $request->boolean('isActive')
                );
            }

            /*
             |----------------------------------------------------------
             | Execute query
             |----------------------------------------------------------
             */
            $accountHeads = $query
                ->orderBy('company_id')
                ->orderBy('code')
                ->orderBy('name')
                ->get();

            /*
             |----------------------------------------------------------
             | Transform into required JSON structure
             |----------------------------------------------------------
             */
            $allTransactionDetails = $accountHeads
                ->map(function ($accountHead) {
                    return [
                        'companyname' => (string) (
                            data_get(
                                $accountHead,
                                'company.nameEn'
                            ) ?? '.'
                        ),

                        /*
                         | Account Head creation date
                         */
                        'TrasnsDate' => $this->formatDate(
                            $accountHead->created_at
                        ),

                        'TrasnsType' => 'Accounts Head',

                        /*
                         | Account Head code
                         */
                        'TrasnsNumber' => (string) (
                            $accountHead->code ?? ''
                        ),

                        /*
                         | Account Head name
                         */
                        'LedgerName' => (string) (
                            $accountHead->name ?? ''
                        ),

                        /*
                         | Account SubGroup name
                         */
                        'Ledgergroup' => (string) (
                            data_get(
                                $accountHead,
                                'accountSubGroup.name'
                            ) ?? ''
                        ),

                        /*
                         | Accounts Head has no address
                         */
                        'Ledgeraddrs' => '',

                        /*
                         | No cheque/reference number
                         */
                        'chqno' => 0,

                        /*
                         | Opening Balance
                         */
                        'DrAmt' => round(
                            (float) (
                                $accountHead->opening_balance
                                ?? 0
                            ),
                            2
                        ),

                        /*
                         | Current/Closing Balance
                         */
                        'CrAmt' => round(
                            (float) (
                                $accountHead->current_balance
                                ?? 0
                            ),
                            2
                        ),

                        /*
                         | Account Head description
                         */
                        'narration' => (string) (
                            $accountHead->description
                            ?? ''
                        ),
                    ];
                })
                ->values();

            return response()->json([
                'status' => 200,
                'message' => 'Success',
                'trx_id' => (string) Str::uuid(),

                'data' => [
                    'AllTransactionDetails' =>
                    $allTransactionDetails,
                ],
            ], 200);
        } catch (
            \Illuminate\Validation\ValidationException $e
        ) {
            throw $e;
        } catch (\Throwable $e) {
            report($e);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Accounts Head Names.', 500);
        }
    }

    /**
     * Format date as DD-MM-YYYY.
     */
    private function formatDate($date): string
    {
        if (empty($date)) {
            return '';
        }

        try {
            return Carbon::parse($date)
                ->format('d-m-Y');
        } catch (\Throwable $e) {
            return (string) $date;
        }
    }
}
