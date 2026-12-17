<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AccountLedgerNameRequest;
use App\Http\Resources\AccountLedgerNameResource;
use App\Models\AccountLedgerName;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class AccountLedgerNameController extends Controller
{
    public function getJournalCompanyLedgers(Request $request)
    {
        $validated = $request->validate([
            'companyId' => ['required', 'integer', 'exists:companies,id'],
        ]);

        $companyId = (int) $validated['companyId'];
        $groupsByCompany = [
            2 => ['Feed', 'Feed And Chicks'],
            3 => ['Chicks', 'Feed And Chicks', 'Live Bird', 'Cull Bird'],
            7 => ['Egg'],
            8 => ['Fertilizer'],
        ];
        $companyDealerGroups = $groupsByCompany[$companyId] ?? [];
        $allMappedGroups = [
            'Feed', 'Feed And Chicks', 'Chicks', 'Live Bird',
            'Cull Bird', 'Egg', 'Fertilizer',
        ];

        $ledgers = DB::table('account_ledger_name as al')
            ->where(function ($query) use ($companyId, $companyDealerGroups, $allMappedGroups) {
                // Dealer ledgers may have no company_id: resolve via partyId -> dealers.id.
                $query->where(function ($dealerQuery) use ($companyDealerGroups) {
                    $dealerQuery->where('al.partyType', 'D')
                        ->whereExists(function ($sub) use ($companyDealerGroups) {
                            $sub->selectRaw('1')
                                ->from('dealers as d')
                                ->whereRaw('d.id::text = al."partyId"::text')
                                ->whereIn('d.dealerGroup', $companyDealerGroups);
                        });
                })
                // Other ledger types are explicitly company-owned.
                ->orWhere(function ($regularQuery) use ($companyId) {
                    $regularQuery->where(function ($notDealer) {
                        $notDealer->whereNull('al.partyType')
                            ->orWhere('al.partyType', '<>', 'D');
                    })->where('al.company_id', $companyId);
                })
                // Other dealer groups can be included only if company_id is explicit;
                // known mapped dealer groups can never leak across companies.
                ->orWhere(function ($otherDealerQuery) use ($companyId, $allMappedGroups) {
                    $otherDealerQuery->where('al.partyType', 'D')
                        ->where('al.company_id', $companyId)
                        ->whereNotExists(function ($sub) use ($allMappedGroups) {
                            $sub->selectRaw('1')
                                ->from('dealers as d')
                                ->whereRaw('d.id::text = al."partyId"::text')
                                ->whereIn('d.dealerGroup', $allMappedGroups);
                        });
                });
            })
            ->select(['al.id', 'al.name', 'al.subGroupId'])
            ->orderBy('al.name')
            ->get();

        return response()->json(['message' => 'Success!', 'data' => $ledgers]);
    }
    

    public function index00(Request $request)
    {

        $code = $request->code ?? null;
        $classId = $request->classId ?? null;
        $groupId = $request->groupId ?? null;
        $subGroupId = $request->subGroupId ?? null;
        $name = $request->name ?? null;

        $query = AccountLedgerName::query();


        // Filter by Code
        if ($code) {
            $query->where('code', 'LIKE', '%' . $code . '%');
        }

        // Filter by classId
        if ($classId) {
            $query->where('classId', $classId);
        }

        // Filter by groupId
        if ($groupId) {
            $query->where('groupId', $groupId);
        }

        // Filter by subGroupId
        if ($subGroupId) {
            $query->where('subGroupId', $subGroupId);
        }

        // Filter by name
        if ($name) {
            $query->where('name', 'LIKE', '%' . $name . '%');
        }

        // Fetch AccountLedgerName with eager loading of related data
        $acc_ledgers = $query->latest()->get();

        // Check if any AccountLedgerName found
        if ($acc_ledgers->isEmpty()) {
            return response()->json(['message' => 'No Account Ledger Name found', 'data' => []], 200);
        }

        // Use the AccountLedgerNameResource to transform the data
        $transformedAccountLedgerName = AccountLedgerNameResource::collection($acc_ledgers);

        // Return AccountLedgerName transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedAccountLedgerName
        ], 200);
    }


    public function index(Request $request)
    {
        $code       = trim((string) $request->input('code', ''));
        $classId    = $request->input('classId');
        $groupId    = $request->input('groupId');
        $subGroupId = $request->input('subGroupId');
        //$name       = trim((string) $request->input('name', ''));
        $name = $request->name ?? null;


        $query = AccountLedgerName::query()
            ->with([
                'company',
                'accountClass',
                'accountGroup',
                'accountSubGroup',
            ]);

        if ($code !== '') {
            $query->where('code', 'ILIKE', "%{$code}%");
        }

        if (!empty($classId)) {
            $query->where('classId', $classId);
        }

        if (!empty($groupId)) {
            $query->where('groupId', $groupId);
        }

        if (!empty($subGroupId)) {
            $query->where('subGroupId', $subGroupId);
        }

        // if ($name !== '') {
        //     $words = preg_split(
        //         '/[\s,()\-]+/u',
        //         $name,
        //         -1,
        //         PREG_SPLIT_NO_EMPTY
        //     );

        //     $query->where(function ($q) use ($words) {
        //         foreach ($words as $word) {
        //             $q->where('name', 'ILIKE', "%{$word}%");
        //         }
        //     });
        // }

        if (!empty($name)) {
            $query->where('id', $name);
        }

        $accLedgers = $query
            ->latest('id')
            ->get();

        return response()->json([
            'message' => $accLedgers->isEmpty()
                ? 'No Account Ledger Name found'
                : 'Success!',
            'data' => AccountLedgerNameResource::collection($accLedgers),
        ], 200);
    }


    // //code auto generated
    // public function store(AccountLedgerNameRequest $request)
    // {
    //     try {

    //         $acc_ledger = new AccountLedgerName();
    //         $acc_ledger->company_id = $request->company_id;
    //         $acc_ledger->name = $request->name;

    //         $code = null;

    //         // switch ($request->classId) {
    //         //     case 1: // Assets
    //         //         $code = AccountLedgerName::whereBetween('code', [1000, 1999])->max('code') ?? 999;
    //         //         $code += 1;
    //         //         break;
    //         //     case 2: // Liabilities
    //         //         $code = AccountLedgerName::whereBetween('code', [2000, 2999])->max('code') ?? 1999;
    //         //         $code += 1;
    //         //         break;
    //         //     case 3: // Income
    //         //         $code = AccountLedgerName::whereBetween('code', [3000, 3999])->max('code') ?? 2999;
    //         //         $code += 1;
    //         //         break;
    //         //     case 4: // Equity
    //         //         $code = AccountLedgerName::whereBetween('code', [4000, 4999])->max('code') ?? 3999;
    //         //         $code += 1;
    //         //         break;
    //         //     case 5: // Expanse
    //         //         $code = AccountLedgerName::where('code', '>=', 5000)->max('code') ?? 4999;
    //         //         $code += 1;
    //         //         break;
    //         //     default:
    //         //         return response()->json(['message' => 'Invalid account class'], 400);
    //         // }
    //         switch ($request->classId) {
    //             case 1: // Assets
    //                 $code = AccountLedgerName::whereBetween('code', [1000, 1999])
    //                     ->whereRaw('code ~ \'^[0-9]+$\'') // PostgreSQL regex for numeric-only codes
    //                     ->max('code') ?? 999;
    //                 $code = (int)$code + 1;
    //                 break;
    //             case 2: // Liabilities
    //                 $code = AccountLedgerName::whereBetween('code', [2000, 2999])
    //                     ->whereRaw('code ~ \'^[0-9]+$\'')
    //                     ->max('code') ?? 1999;
    //                 $code = (int)$code + 1;
    //                 break;
    //             case 3: // Income
    //                 $code = AccountLedgerName::whereBetween('code', [3000, 3999])
    //                     ->whereRaw('code ~ \'^[0-9]+$\'')
    //                     ->max('code') ?? 2999;
    //                 $code = (int)$code + 1;
    //                 break;
    //             case 4: // Equity
    //                 $code = AccountLedgerName::whereBetween('code', [4000, 4999])
    //                     ->whereRaw('code ~ \'^[0-9]+$\'')
    //                     ->max('code') ?? 3999;
    //                 $code = (int)$code + 1;
    //                 break;
    //             case 5: // Expense
    //                 $code = AccountLedgerName::where('code', '>=', 5000)
    //                     ->whereRaw('code ~ \'^[0-9]+$\'')
    //                     ->max('code') ?? 4999;
    //                 $code = (int)$code + 1;
    //                 break;
    //             default:
    //                 return response()->json(['message' => 'Invalid account class'], 400);
    //         }


    //         $acc_ledger->code = $code;
    //         $acc_ledger->groupId = $request->groupId;
    //         $acc_ledger->subGroupId = $request->subGroupId;
    //         $acc_ledger->classId = $request->classId;
    //         $acc_ledger->nature = $request->nature;
    //         $acc_ledger->opening_balance = $request->opening_balance;
    //         $acc_ledger->current_balance = $request->current_balance;
    //         $acc_ledger->is_active = strtolower($request->is_active) == 'yes';
    //         $acc_ledger->is_posting_allowed = strtolower($request->is_posting_allowed) == 'yes';
    //         $acc_ledger->description = $request->description;
    //         $acc_ledger->partyId = $request->partyId;
    //         $acc_ledger->partyType = $request->partyType;
    //         $acc_ledger->chicksCurrentBalance = $request->chicksCurrentBalance;
    //         $acc_ledger->othersPCurrentBalance = $request->othersPCurrentBalance;


    //         $acc_ledger->save();
    //         //dd($acc_ledger);

    //         return response()->json([
    //             'message' => 'Account LedgerName created successfully',
    //             'data' => new AccountLedgerNameResource($acc_ledger),
    //         ], 200);
    //     } catch (\Exception $e) {
    //         return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    //     }
    // }

    //
    // private function getDefaultCode($accountClass)
    // {
    //     switch ($accountClass) {
    //         case 1: // Assets
    //             return 1000;
    //         case 2: // Liabilities
    //             return 2000;
    //         case 3: // Income
    //             return 3000;
    //         case 4: // Equity
    //             return 4000;
    //         case 5: // Expanse
    //             return 5000;
    //         default:
    //             return null;
    //     }
    // }

    //new code generate
    public function store(AccountLedgerNameRequest $request)
    {
        try {
            $code = $this->generateAutoCode($request->classId);

            if (!$code) {
                return response()->json(['message' => 'Invalid account class'], 400);
            }

            $acc_ledger = new AccountLedgerName();
            $acc_ledger->company_id = $request->company_id;
            $acc_ledger->name = $request->name;
            $acc_ledger->code = $code;
            $acc_ledger->groupId = $request->groupId;
            $acc_ledger->subGroupId = $request->subGroupId;
            $acc_ledger->classId = $request->classId;
            $acc_ledger->nature = $request->nature;
            $acc_ledger->opening_balance = $request->opening_balance ?? 0;
            $acc_ledger->current_balance = $request->current_balance ?? 0;
            $acc_ledger->is_active = strtolower((string)$request->is_active) === 'yes';
            $acc_ledger->is_posting_allowed = strtolower((string)$request->is_posting_allowed) === 'yes';
            $acc_ledger->description = $request->description;
            $acc_ledger->partyId = $request->partyId;
            $acc_ledger->partyType = $request->partyType;
            $acc_ledger->chicksCurrentBalance = $request->chicksCurrentBalance ?? 0;
            $acc_ledger->othersPCurrentBalance = $request->othersPCurrentBalance ?? 0;

            $acc_ledger->save();

            return response()->json([
                'message' => 'Account LedgerName created successfully',
                'data' => new AccountLedgerNameResource($acc_ledger),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function getDealerDropdown(Request $request)
    {
        $cachedDealers = Cache::get('dealer_dropdown', collect());

        // Fetch latest dealers from the database (excluding cached dealers)
        $latestDealers = AccountLedgerName::where('account_ledger_name.partyType', 'D')
            ->where('account_ledger_name.is_active', true)
            ->whereNotIn('account_ledger_name.id', $cachedDealers->pluck('id'))
            ->leftJoin('dealers', DB::raw('dealers.id::bigint'), '=', DB::raw('account_ledger_name."partyId"::bigint'))  // Join with dealers table
            ->select([
                'account_ledger_name.id',
                'account_ledger_name.name',
                'dealers.dealerCode',
                'dealers.tradeName',
                'dealers.zoneId',
                'dealers.phone',
                'dealers.contactPerson'
            ])
            ->orderBy('account_ledger_name.name')
            ->get();

        // Merge cached and latest dealer records
        $dealers = $cachedDealers->merge($latestDealers);

        // If new dealers are fetched, update the cache
        if ($latestDealers->isNotEmpty()) {
            Cache::put('dealer_dropdown', $dealers, 600);  // Cache for 10 minutes
        }

        return response()->json([
            'message' => 'Dealer List Retrieved!',
            'data' => $dealers,
        ], 200);
    }





    public function getBankDropdown(Request $request)
    {
        $cachedBanks = Cache::get('bank_dropdown', collect());

        $latestBanks = AccountLedgerName::where('partyType', 'B')
            ->where('is_active', true)
            ->whereNotIn('id', $cachedBanks->pluck('id'))
            ->leftJoin('companies', 'companies.id', '=', 'account_ledger_name.company_id')
            ->select([
                'account_ledger_name.id',
                'account_ledger_name.name',
                'companies.nameEn as companyName'
            ])
            ->orderBy('account_ledger_name.name')
            ->get();

        $banks = $cachedBanks->merge($latestBanks);

        if ($latestBanks->isNotEmpty()) {
            Cache::put('bank_dropdown', $banks, 600);
        }

        return response()->json([
            'message' => 'Bank List Retrieved!',
            'data' => $banks,
        ], 200);
    }


    public function show($id)
    {
        $acc_ledger = AccountLedgerName::find($id);

        if (!$acc_ledger) {
            return response()->json(['message' => 'Account LedgerName not found'], 404);
        }
        return new AccountLedgerNameResource($acc_ledger);
    }

    public function update(AccountLedgerNameRequest $request, $id)
    {
        try {

            $acc_ledger = AccountLedgerName::find($id);

            if (!$acc_ledger) {
                return $this->sendError('Account LedgerName not found.');
            }

            $acc_ledger->company_id = $request->company_id;
            $acc_ledger->name = $request->name;
            $acc_ledger->code = $request->code;
            $acc_ledger->groupId = $request->groupId;
            $acc_ledger->subGroupId = $request->subGroupId;
            $acc_ledger->classId = $request->classId;
            $acc_ledger->nature = $request->nature;
            $acc_ledger->opening_balance = $request->opening_balance;
            $acc_ledger->current_balance = $request->current_balance;
            $acc_ledger->is_active = strtolower($request->is_active) == 'yes';
            $acc_ledger->is_posting_allowed = strtolower($request->is_posting_allowed) == 'yes';
            $acc_ledger->description = $request->description;
            $acc_ledger->partyId = $request->partyId;
            $acc_ledger->partyType = $request->partyType;
            $acc_ledger->chicksCurrentBalance = $request->chicksCurrentBalance;
            $acc_ledger->othersPCurrentBalance = $request->othersPCurrentBalance;

            $acc_ledger->update();

            return response()->json([
                'message' => 'Account LedgerName Updated successfully',
                'data' => new AccountLedgerNameResource($acc_ledger),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function destroy($id)
    {
        $acc_ledger = AccountLedgerName::find($id);
        if (!$acc_ledger) {
            return response()->json(['message' => 'Account LedgerName not found'], 404);
        }

        $acc_ledger->delete();
        return response()->json([
            'message' => 'Account LedgerName deleted successfully',
        ], 200);
    }


    // auto code generated api frontend
    // public function getAutoCode(Request $request)
    // {
    //     $classId = $request->input('classId');
    //     $code = null;

    //     switch ($classId) {
    //         case 1:
    //             $code = AccountLedgerName::whereBetween('code', [1000, 1999])->max('code') ?? 999;
    //             $code += 1;
    //             break;
    //         case 2:
    //             $code = AccountLedgerName::whereBetween('code', [2000, 2999])->max('code') ?? 1999;
    //             $code += 1;
    //             break;
    //         case 3:
    //             $code = AccountLedgerName::whereBetween('code', [3000, 3999])->max('code') ?? 2999;
    //             $code += 1;
    //             break;
    //         case 4:
    //             $code = AccountLedgerName::whereBetween('code', [4000, 4999])->max('code') ?? 3999;
    //             $code += 1;
    //             break;
    //         case 5:
    //             $code = AccountLedgerName::where('code', '>=', 5000)->max('code') ?? 4999;
    //             $code += 1;
    //             break;
    //         default:
    //             return response()->json(['message' => 'Invalid classId'], 400);
    //     }

    //     return response()->json(['code' => $code], 200);
    // }

    //
    public function getAutoCode(Request $request)
    {
        $classId = (int) $request->input('classId');

        $code = $this->generateAutoCode($classId);

        if (!$code) {
            return response()->json(['message' => 'Invalid classId'], 400);
        }

        return response()->json(['code' => $code], 200);
    }
    ///
    private function getCodeRange($classId)
    {
        switch ((int) $classId) {
            case 1:
                return [1000, 1999]; // Assets
            case 2:
                return [2000, 2999]; // Liabilities
            case 3:
                return [3000, 3999]; // Income
            case 4:
                return [4000, 4999]; // Equity
            case 5:
                return [5000, 5999]; // Expense
            default:
                return [null, null];
        }
    }

    private function generateAutoCode($classId)
    {
        [$start, $end] = $this->getCodeRange($classId);

        if (!$start || !$end) {
            return null;
        }

        $maxCode = AccountLedgerName::query()
            ->where('classId', $classId)
            ->whereRaw("code ~ '^[0-9]+$'")
            ->whereRaw("CAST(code AS BIGINT) BETWEEN ? AND ?", [$start, $end])
            ->selectRaw("MAX(CAST(code AS BIGINT)) as max_code")
            ->value('max_code');

        return ((int) ($maxCode ?? ($start - 1))) + 1;
    }

    ///

    //get sales revenue heads
    public function getSalesRevenueHeads(Request $request)
    {
        $sales_revenue_heads = AccountLedgerName::where(['subGroupId' => 21, 'is_active' => true, 'company_id' => $request->companyId])->get(['id', 'name', 'code']);
        return response()->json(['data' => $sales_revenue_heads], 200);
    }

    // only partyType D data
    public function getDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name')
            ->where('partyType', 'D')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }


    // only partyType D data with egg

    public function getEggDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.name', '=', 'd.tradeName')
            ->where('al.partyType', 'D')
            ->where('d.dealerGroup', 'Egg')
            ->select('al.*', 'd.id as dealerId', 'd.tradeName')
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }

    // only partyType D data with feed
    public function getFeedDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.name', '=', 'd.tradeName')
            ->where('al.partyType', 'D')
            // ->where('d.dealerGroup', 'Feed')
            ->whereIn('d.dealerGroup', ['Feed', 'Feed And Chicks'])
            ->select('al.*', 'd.id as dealerId', 'd.tradeName')
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }

    // only partyType D data with chicks
    public function getChicksDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.name', '=', 'd.tradeName')
            ->where('al.partyType', 'D')
            // ->where('d.dealerGroup', 'chicks')
            ->whereIn('d.dealerGroup', ['Chicks', 'Feed And Chicks'])
            ->select('al.*', 'd.id as dealerId', 'd.tradeName')
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }


    // only partyType D data with fertilizer
    public function getFzDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.name', '=', 'd.tradeName')
            ->where('al.partyType', 'D')
            ->where('d.dealerGroup', 'Fertilizer')
            // ->whereIn('d.dealerGroup', ['Fertilizer','Feed'])
            ->select('al.*', 'd.id as dealerId', 'd.tradeName')
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }

    // only partyType D data with liveBird
    // public function getLbDLedgerNames000()
    // {
    //     $accountLedgers = DB::table('account_ledger_name as al')
    //         ->join('dealers as d', 'al.name', '=', 'd.tradeName')
    //         ->where('al.partyType', 'D')
    //         // ->where('d.dealerGroup', 'Live Bird')
    //         // ->select('al.*', 'd.id as dealerId', 'd.tradeName')
    //         ->whereIn('d.dealerGroup', ['Live Bird', 'Cull Bird'])
    //         ->select('al.*', 'd.id as dealerId', 'd.tradeName', 'd.dealerGroup')
    //         ->orderBy('al.id', 'desc')
    //         ->get();

    //     return response()->json([
    //         'message' => 'Success!',
    //         'data' => $accountLedgers
    //     ]);
    // }

    public function getLbDLedgerNames(Request $request)
    {
        $categoryId = $request->categoryId;

        // categoryId - dealerGroup map
        $dealerGroup = null;

        if ((int) $categoryId === 2) {
            $dealerGroup = 'Live Bird';
        } elseif ((int) $categoryId === 3) {
            $dealerGroup = 'Cull Bird';
        }

        $query = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.partyId', '=', 'd.id')
            ->where('al.partyType', 'D')
            ->whereIn('d.dealerGroup', ['Live Bird', 'Cull Bird']);

        // category wise filter
        if ($dealerGroup) {
            $query->where('d.dealerGroup', $dealerGroup);
        }

        $accountLedgers = $query
            ->select(
                'al.*',
                'd.id as dealerId',
                'd.tradeName',
                'd.dealerGroup',
                DB::raw("
                CASE
                    WHEN d.\"dealerGroup\" = 'Live Bird' THEN 2
                    WHEN d.\"dealerGroup\" = 'Cull Bird' THEN 3
                    ELSE NULL
                END as \"saleCategoryId\"
            ")
            )
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }

    // only partyType D data with wastage
    public function getWsDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.name', '=', 'd.tradeName')
            ->where('al.partyType', 'D')
            ->where('d.dealerGroup', 'Wastage')
            ->select('al.*', 'd.id as dealerId', 'd.tradeName')
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }


      public function getOthersDLedgerNames()
    {
        $accountLedgers = DB::table('account_ledger_name as al')
            ->join('dealers as d', 'al.name', '=', 'd.tradeName')
            ->where('al.partyType', 'D')
            ->where('d.dealerGroup', 'Others')
            ->select('al.*', 'd.id as dealerId', 'd.tradeName')
            ->orderBy('al.id', 'desc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $accountLedgers
        ]);
    }

    //////

    public function publicIndex0000(Request $request)
    {
        try {

            $accountLedgers = AccountLedgerName::query()
                ->with([
                    'company:id,nameEn',
                    'accountClass:id,name',
                    'accountGroup:id,name',
                    'accountSubGroup:id,name',
                ])
                ->orderBy('id', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Account Ledger Names loaded successfully.',
                'total' => $accountLedgers->count(),
                'data' => $accountLedgers,
            ], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Account Ledger Names.', 500);
        }
    }

    public function publicIndex(Request $request)
    {
        try {

            $code       = trim((string) $request->input('code', ''));
            $classId    = $request->input('classId');
            $groupId    = $request->input('groupId');
            $subGroupId = $request->input('subGroupId');
            $name       = $request->name ?? null;

            $query = AccountLedgerName::query()
                ->with([
                    'company:id,nameEn',
                    'accountClass:id,name',
                    'accountGroup:id,name',
                    'accountSubGroup:id,name',
                ]);

            // Filter by code
            if ($code !== '') {
                $query->where('code', 'ILIKE', "%{$code}%");
            }

            // Filter by classId
            if (!empty($classId)) {
                $query->where('classId', $classId);
            }

            // Filter by groupId
            if (!empty($groupId)) {
                $query->where('groupId', $groupId);
            }

            // Filter by subGroupId
            if (!empty($subGroupId)) {
                $query->where('subGroupId', $subGroupId);
            }

            // Same filter as index()
            if (!empty($name)) {
                $query->where('id', $name);
            }

            $accountLedgers = $query
                ->orderBy('id', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Account Ledger Names loaded successfully.',
                'total' => $accountLedgers->count(),
                'data' => $accountLedgers,
            ], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load Account Ledger Names.', 500);
        }
    }

    /////
    public function publicStore(Request $request)
    {
        $validated = $request->validate([

            'company_id' => 'required|integer|exists:companies,id',

            'name' => 'required|string|max:255',

            'code' => 'nullable|string|max:255',

            'groupId' => 'required|integer|exists:account_groups,id',

            'subGroupId' => 'required|integer|exists:account_sub_groups,id',

            'classId' => 'required|integer|exists:account_class,id',

            'nature' => 'nullable|string|max:100',

            'opening_balance' => 'nullable|numeric',

            'current_balance' => 'nullable|numeric',

            'is_active' => 'nullable',

            'is_posting_allowed' => 'nullable',

            'description' => 'nullable|string',

            'partyId' => 'nullable|integer',

            'partyType' => 'nullable|string|max:50',

            'chicksCurrentBalance' => 'nullable|numeric',

            'othersPCurrentBalance' => 'nullable|numeric',
        ]);

        DB::beginTransaction();

        try {


            $code = $validated['code'] ?? null;

            if (empty($code)) {

                $code = $this->generateAutoCode(
                    $validated['classId']
                );

                if (!$code) {

                    DB::rollBack();

                    return response()->json([
                        'success' => false,
                        'message' => 'Invalid Account Class.',
                    ], 422);
                }
            }


            // ----------------------------------------------------
            // Create Ledger
            // ----------------------------------------------------
            $accountLedger = AccountLedgerName::create([

                'company_id' => $validated['company_id'],

                'name' => $validated['name'],

                'code' => $code,

                'groupId' => $validated['groupId'],

                'subGroupId' => $validated['subGroupId'],

                'classId' => $validated['classId'],

                'nature' => $validated['nature'] ?? null,

                'opening_balance' =>
                $validated['opening_balance'] ?? 0,

                'current_balance' =>
                $validated['current_balance'] ?? 0,

                'is_active' =>
                $request->has('is_active')
                    ? $request->boolean('is_active')
                    : true,

                'is_posting_allowed' =>
                $request->has('is_posting_allowed')
                    ? $request->boolean('is_posting_allowed')
                    : true,

                'description' =>
                $validated['description'] ?? null,

                'partyId' =>
                $validated['partyId'] ?? null,

                'partyType' =>
                $validated['partyType'] ?? null,

                'chicksCurrentBalance' =>
                $validated['chicksCurrentBalance'] ?? 0,

                'othersPCurrentBalance' =>
                $validated['othersPCurrentBalance'] ?? 0,
            ]);


            // Relation load
            $accountLedger->load([
                'company:id,nameEn',
                'accountClass:id,name',
                'accountGroup:id,name',
                'accountSubGroup:id,name',
            ]);

            DB::commit();


            return response()->json([
                'success' => true,
                'message' =>
                'Account Ledger Name created successfully.',
                'data' => $accountLedger,
            ], 201);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Account Ledger Name could not be created.', 500);
        }
    }


    public function getAllExpenseNames()
{
    $data = DB::table('account_ledger_name as aln')
        ->join('account_groups as g', 'aln.groupId', '=', 'g.id')
        ->join('account_class as c', 'aln.classId', '=', 'c.id')
        ->whereRaw('trim(c.name) ILIKE ?', ['Expanses'])
        ->whereRaw('trim(g.name) ILIKE ?', ['Sales Expense'])
        ->whereColumn('g.classId', 'c.id')
        ->orderBy('aln.name', 'asc')
        ->get(['aln.*']);

    return response()->json([
        'message' => 'Success!',
        'data'    => $data,
    ]);
}


public function getAllIncomeNames()
{
    $groupId = DB::table('account_groups')
        ->where('name', 'Sales Income')
        ->value('id');

    $ledgers = DB::table('account_ledger_name')
        ->where('groupId', $groupId)
        ->get();

    return response()->json([
        'message' => 'Success!',
        'data' => $ledgers
    ]);
}

 public function publicDestroy($id)
    {
        $acc_ledger = AccountLedgerName::find($id);
        if (!$acc_ledger) {
            return response()->json(['message' => 'Account LedgerName not found'], 404);
        }

        $acc_ledger->delete();
        return response()->json([
            'message' => 'Account LedgerName deleted successfully',
        ], 200);
    }

}
