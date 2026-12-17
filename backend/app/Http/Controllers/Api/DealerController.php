<?php

namespace App\Http\Controllers\Api;

use App\Models\Dealer;
use Illuminate\Http\Request;
use App\Http\Requests\DealerRequest;
use App\Http\Resources\DealerResource;
use App\Http\Controllers\Controller;
use App\Models\AccountLedgerName;
use App\Services\AddAccountLedgerService;
use Illuminate\Support\Facades\DB;
use App\Services\CacheService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class DealerController extends Controller
{
    private $dealerAccountLedger;
    protected $cacheService;

    public function __construct(AddAccountLedgerService $dealerAccountLedger, CacheService $cacheService)
    {
        $this->dealerAccountLedger = $dealerAccountLedger;
        $this->cacheService = $cacheService;
    }

    public function publicIndex(Request $request)
    {
        try {

            $limit = (int) $request->input('limit', 500);

            // Maximum 500 records per request
            if ($limit <= 0) {
                $limit = 500;
            }

            if ($limit > 500) {
                $limit = 500;
            }

            $query = Dealer::query()
                ->with([
                    'zone:id,zoneName',
                    'district:id,name',
                ]);

            // -----------------------------------------
            // Filters
            // -----------------------------------------

            $status = $request->filled('status')
                ? $request->status
                : 'active';

            $query->where('status', $status);

            if ($request->filled('updated_since')) {
                $query->where(
                    'updated_at',
                    '>=',
                    $request->updated_since
                );
            }

            if ($request->filled('dealerGroup')) {
                $query->where(
                    'dealerGroup',
                    $request->dealerGroup
                );
            }

            $pagination = $query
                ->orderBy('id', 'asc')
                ->paginate($limit);

            return response()->json([
                'success' => true,
                'message' => 'Dealers loaded successfully.',

                'total' => $pagination->total(),
                'current_page' => $pagination->currentPage(),
                'last_page' => $pagination->lastPage(),
                'per_page' => $pagination->perPage(),

                'data' => collect($pagination->items())->map(fn ($dealer) => [
                    'id' => $dealer->id,
                    'dealerCode' => $dealer->dealerCode,
                    'tradeName' => $dealer->tradeName,
                    'tradeNameBn' => $dealer->tradeNameBn,
                    'contactPerson' => $dealer->contactPerson,
                    'phone' => $dealer->phone,
                    'alterPhone' => $dealer->alterPhone,
                    'email' => $dealer->email,
                    'address' => $dealer->address,
                    'dealerGroup' => $dealer->dealerGroup,
                    'dealerType' => $dealer->dealerType,
                    'zoneId' => $dealer->zoneId,
                    'zoneName' => $dealer->zone?->zoneName,
                    'districtId' => $dealer->districtId,
                    'districtName' => $dealer->district?->name,
                    'status' => $dealer->status,
                    'updated_at' => optional($dealer->updated_at)->toIso8601String(),
                ])->values(),

            ], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load dealers.', 500);
        }
    }

    public function index000(Request $request)
    {

        $dealerId    = $request->dealerId ?? null;   // Just param
        // $dealerCode = $request->dealerCode ?? null;
        $bnEnName = $request->bnEnName ?? null;
        $phone = $request->phone ?? null;
        $zoneId = $request->zoneId ?? null;
        $districtId = $request->districtId ?? null;
        $dealerType = $request->dealerType ?? null;
        $dealerGroup = $request->dealerGroup ?? null;
        $status = $request->status ?? null;


        $query = Dealer::query();

        // Filter by dealerId
        if ($dealerId) {
            $query->where('id', $dealerId);
        }

        // // Filter by dealerCode
        // if ($dealerCode) {
        //   $query->where('dealerCode', 'LIKE', '%' . $dealerCode . '%');
        // }

        //Filter by tradeName
        if (!empty($bnEnName)) {
            $query->where(function ($query) use ($bnEnName) {
                $query->where('tradeName', 'LIKE', '%' . $bnEnName . '%')
                    ->orWhere('tradeNameBn', 'LIKE', '%' . $bnEnName . '%');
            });
        }
        //Filter by phone
        if ($phone) {
            $query->where('phone', 'LIKE', '%' . $phone . '%');
        }

        //Filter by zoneId
        if ($zoneId) {
            $query->where('zoneId', $zoneId);
        }

        //Filter by districtId
        if ($districtId) {
            $query->where('districtId', $districtId);
        }

        //Filter by dealerType
        if ($dealerType) {
            $query->where('dealerType', 'LIKE', '%' . $dealerType . '%');
        }

        //Filter by dealerGroup
        if ($dealerGroup) {
            $query->where('dealerGroup', 'LIKE', '%' . $dealerGroup . '%');
        }
        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch dealers with eager loading of related data
        $dealers = $query->latest()->get();

        // Check if any dealers found
        if ($dealers->isEmpty()) {
            return response()->json(['message' => 'No Dealer found', 'data' => []], 200);
        }

        // Use the DealerResource to transform the data
        $transformedDealers = DealerResource::collection($dealers);

        // Return dealers transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedDealers
        ], 200);
    }

    public function indexold(Request $request)
    {

        $dealerId    = $request->dealerId ?? null;   // Just param
        // $dealerCode = $request->dealerCode ?? null;
        $bnEnName = $request->bnEnName ?? null;
        $phone = $request->phone ?? null;
        $zoneId = $request->zoneId ?? null;
        $districtId = $request->districtId ?? null;
        $dealerType = $request->dealerType ?? null;
        $dealerGroup = $request->dealerGroup ?? null;
        $status = $request->status ?? null;
        $limit = $request->input('limit', 100); // Default 100

        $query = Dealer::query();

        // Filter by dealerId
        if ($dealerId) {
            $query->where('id', $dealerId);
        }

        // // Filter by dealerCode
        // if ($dealerCode) {
        //   $query->where('dealerCode', 'LIKE', '%' . $dealerCode . '%');
        // }

        //Filter by tradeName
        if (!empty($bnEnName)) {
            $query->where(function ($query) use ($bnEnName) {
                $query->where('tradeName', 'LIKE', '%' . $bnEnName . '%')
                    ->orWhere('tradeNameBn', 'LIKE', '%' . $bnEnName . '%');
            });
        }
        //Filter by phone
        if ($phone) {
            $query->where('phone', 'LIKE', '%' . $phone . '%');
        }

        //Filter by zoneId
        if ($zoneId) {
            $query->where('zoneId', $zoneId);
        }

        //Filter by districtId
        if ($districtId) {
            $query->where('districtId', $districtId);
        }

        //Filter by dealerType
        if ($dealerType) {
            $query->where('dealerType', 'LIKE', '%' . $dealerType . '%');
        }

        //Filter by dealerGroup
        if ($dealerGroup) {
            $query->where('dealerGroup', 'LIKE', '%' . $dealerGroup . '%');
        }
        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch dealers with eager loading of related data
        //$dealers = $query->latest()->get();

        $dealers = $query->latest()->paginate($limit);


        // Check if any dealers found
        if ($dealers->isEmpty()) {
            return response()->json(['message' => 'No Dealer found', 'data' => []], 200);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => DealerResource::collection($dealers),
            'meta' => [
                'current_page' => $dealers->currentPage(),
                'last_page' => $dealers->lastPage(),
                'per_page' => $dealers->perPage(),
                'total' => $dealers->total(),
            ]
        ], 200);
    }


    public function index(Request $request)
    {
        // -------- Inputs (unchanged) --------
        $dealerId    = $request->dealerId ?? null;
        $bnEnName    = $request->bnEnName ?? null;
        $phone       = $request->phone ?? null;
        $zoneId      = $request->zoneId ?? null;
        $districtId  = $request->districtId ?? null;
        $salesPerson  = $request->salesPerson ?? null;
        $dealerType  = $request->dealerType ?? null;
        $dealerGroup = $request->dealerGroup ?? null;
        $status      = $request->status ?? null;

        // Page size: default 100, bounded for safety
        $limit = (int) $request->input('limit', 100);
        if ($limit <= 0)  $limit = 100;
        if ($limit > 500) $limit = 500;

        // -------- Build a cache key that uniquely identifies this query + page --------
        $page = (int) $request->input('page', 1);
        $cacheKey = 'dealers_idx_' . md5(json_encode([
            'dealerId'    => $dealerId,
            'bnEnName'    => $bnEnName,
            'phone'       => $phone,
            'zoneId'      => $zoneId,
            'districtId'  => $districtId,
            'dealerType'  => $dealerType,
            'dealerGroup' => $dealerGroup,
            'status'      => $status,
            'limit'       => $limit,
            'page'        => $page,
        ]));

        // -------- Tiny cache (60s) to absorb concurrent bursts --------
        $paginator = Cache::remember($cacheKey, 120, function () use (
            $dealerId,
            $bnEnName,
            $phone,
            $zoneId,
            $districtId,
            $salesPerson,
            $dealerType,
            $dealerGroup,
            $status,
            $limit
        ) {
            // Base query: select only columns used by DealerResource
            $q = Dealer::query()
                ->select([
                    'id',
                    'dealerCode',
                    'dealerType',
                    'tradeName',
                    'tradeNameBn',
                    'contactPerson',
                    'address',
                    'addressBn',
                    'shippingAddress',
                    'zoneId',
                    'divisionId',
                    'districtId',
                    'upazilaId',
                    'phone',
                    'email',
                    'tradeLicenseNo',
                    'isDueable',
                    'dueLimit',
                    'referenceBy',
                    'salesPerson',
                    'openingBalance',
                    'chicksOpeningBalance',
                    'guarantor',
                    'guarantorPerson',
                    'guarantorByCheck',
                    'dealerGroup',
                    'crBy',
                    'appBy',
                    'status',
                    'created_at',
                    'updated_at',
                ])
                ->with([
                    'zone:id,zoneName',
                    'division:id,name',
                    'district:id,name',
                    'upazila:id,name',
                    'createdBy:id,name',
                    'approvedBy:id,name',
                ]);

            // Filters (same logic)
            if ($dealerId)    $q->where('id', $dealerId);

            if (!empty($bnEnName)) {
                $like = '%' . $bnEnName . '%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('tradeName', 'LIKE', $like)
                        ->orWhere('tradeNameBn', 'LIKE', $like);
                });
            }

            if ($phone)       $q->where('phone', 'LIKE', '%' . $phone . '%');
            if ($zoneId)      $q->where('zoneId', $zoneId);
            if ($districtId)  $q->where('districtId', $districtId);
            if ($salesPerson)  $q->where('salesPerson', $salesPerson);
            if ($dealerType)  $q->where('dealerType', 'LIKE', '%' . $dealerType . '%');
            if ($dealerGroup) $q->where('dealerGroup', 'LIKE', '%' . $dealerGroup . '%');
            if ($status)      $q->where('status', $status);

            // Fast, index-friendly ordering
            $q->orderByDesc('id');

            // Keep paginate() to preserve your meta fields (total/last_page/etc.)
            return $q->paginate($limit);
        });

        if ($paginator->isEmpty()) {
            return response()->json([
                'message' => 'No Dealer found',
                'data'    => [],
                'meta'    => [
                    'current_page' => $paginator->currentPage(),
                    'last_page'    => $paginator->lastPage(),
                    'per_page'     => $paginator->perPage(),
                    'total'        => $paginator->total(),
                ],
            ], 200);
        }

        // SAME data pattern as before
        return response()->json([
            'message' => 'Success!',
            'data'    => DealerResource::collection($paginator),
            'meta'    => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
            ]
        ], 200);
    }

    public function store(DealerRequest $request)
    {
        DB::beginTransaction();
        try {
            $dealer = new Dealer();
            $dealer->dealerCode = $request->dealerCode;
            $dealer->dealerType = $request->dealerType;
            $dealer->tradeName = $request->tradeName;
            $dealer->tradeNameBn = $request->tradeNameBn;
            $dealer->contactPerson = $request->contactPerson;
            $dealer->address = $request->address;
            $dealer->addressBn = $request->addressBn;
            $dealer->shippingAddress = $request->shippingAddress;
            $dealer->zoneId = $request->zoneId;
            $dealer->divisionId = $request->divisionId;
            $dealer->districtId = $request->districtId;
            $dealer->upazilaId = $request->upazilaId;
            $dealer->phone = $request->phone;
            $dealer->alterPhone = $request->alterPhone;
            $dealer->email = $request->email;
            $dealer->tradeLicenseNo = $request->tradeLicenseNo;
            $dealer->isDueable = strtolower($request->isDueable) == 'yes';
            $dealer->dueLimit = $request->dueLimit;
            $dealer->referenceBy = $request->referenceBy;
            $dealer->salesPerson = $request->salesPerson;
            $dealer->openingBalance = $request->openingBalance;
            $dealer->chicksOpeningBalance = $request->chicksOpeningBalance;
            $dealer->guarantor = $request->guarantor;
            $dealer->guarantorPerson = $request->guarantorPerson;
            $dealer->guarantorByCheck = json_encode($request->guarantorByCheck);
            $dealer->dealerGroup = $request->dealerGroup;
            $dealer->crBy = auth()->id();
            $dealer->status = 'inactive';

            $dealer->save();
            $this->cacheService->clearAllCache();

            //   $this->dealerAccountLedger->addAccountLedger($request->tradeName, $dealer->dealerCode, 2, 2, 'Receivable Account', null, 1, 'Debit', 0, 0,true, true, $dealer->id, 'D');
            DB::commit();
            // dd($dealer);
            return response()->json([
                'message' => 'Dealer created successfully',
                'data' => new DealerResource($dealer),
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $dealer = Dealer::find($id);

        if (!$dealer) {
            return response()->json(['message' => 'Dealer not found'], 404);
        }
        return new DealerResource($dealer);
    }

    public function update(DealerRequest $request, $id)
    {
        DB::beginTransaction();
        try {
            $dealer = Dealer::find($id);

            if (!$dealer) {
                return response()->json(['message' => 'Dealer not found.'], 404);
            }

            $oldTradeName = $dealer->tradeName;

            $dealer->dealerType = $request->dealerType;
            $dealer->tradeName = $request->tradeName;
            $dealer->tradeNameBn = $request->tradeNameBn;
            $dealer->contactPerson = $request->contactPerson;
            $dealer->address = $request->address;
            $dealer->addressBn = $request->addressBn;
            $dealer->shippingAddress = $request->shippingAddress;
            $dealer->zoneId = $request->zoneId;
            $dealer->divisionId = $request->divisionId;
            $dealer->districtId = $request->districtId;
            $dealer->upazilaId = $request->upazilaId !== null ? (is_numeric($request->upazilaId) ? (int) $request->upazilaId : null) : null;
            $dealer->phone = $request->phone;
            $dealer->alterPhone = $request->alterPhone;
            $dealer->email = $request->email;
            $dealer->tradeLicenseNo = $request->tradeLicenseNo;
            $dealer->isDueable = strtolower($request->isDueable) == 'yes';
            $dealer->dueLimit = $request->dueLimit;
            $dealer->referenceBy = $request->referenceBy;
            $dealer->salesPerson = $request->salesPerson;
            $dealer->openingBalance = $request->openingBalance;
            $dealer->chicksOpeningBalance = $request->chicksOpeningBalance;
            $dealer->guarantor = $request->guarantor;
            $dealer->guarantorPerson = $request->guarantorPerson;
            $dealer->guarantorByCheck = json_encode($request->guarantorByCheck);
            $dealer->dealerGroup = $request->dealerGroup;
            $dealer->status = $request->status;

            $dealer->update();
            $this->cacheService->clearAllCache();

            // ✅ Update ledger name if tradeName changed
            if ($oldTradeName !== $dealer->tradeName) {
                AccountLedgerName::where('partyId', $dealer->id)
                    ->where('partyType', 'D')
                    ->update(['name' => $dealer->tradeName]);
            }

            $ledger = AccountLedgerName::where('partyId', $dealer->id)
                ->where('partyType', 'D')
                ->first();



            // ✅ Update opening balance in PF or FF
            $dealerOpening = floatval($dealer->openingBalance ?? 0);
            $dealerchicksOpening = floatval($dealer->chicksOpeningBalance ?? 0);

            if (in_array($dealer->dealerGroup, ['Feed And Chicks', 'Feed'])) {
                $pfLedger = AccountLedgerName::where('name', 'Opening Balance (PF)')
                    ->where('id', 287)->first();

                if ($pfLedger) {
                    $pfLedger->current_balance += $dealerOpening;
                    $pfLedger->save();
                }
            }
            if (in_array($dealer->dealerGroup, ['Feed And Chicks', 'Chicks'])) {
                $pfLedger = AccountLedgerName::where('name', 'Opening Balance (Sales & Accounts)')
                    ->where('id', 748)->first();

                if ($pfLedger) {
                    $pfLedger->chicksCurrentBalance += $dealerchicksOpening;
                    $pfLedger->save();
                }
            }
            if ($dealer->dealerGroup === 'Egg') {
                $ffLedger = AccountLedgerName::where('name', 'Opening Balance (FF)')
                    ->where('id', 68)->first();

                if ($ffLedger) {
                    $ffLedger->current_balance += $dealerOpening;
                    $ffLedger->save();
                }
            }
            if ($ledger && ($ledger->opening_balance === null || $ledger->opening_balance == 0 || $ledger->othersPCurrentBalance == 0)) {
                $dealerOpening = floatval($dealer->openingBalance ?? 0);
                $dealerchicksOpening = floatval($dealer->chicksOpeningBalance ?? 0);
                $ledger->opening_balance = $dealerOpening;
                $ledger->othersPCurrentBalance = $dealerchicksOpening;
                $ledger->current_balance = floatval($ledger->current_balance) + $dealerOpening;
                $ledger->chicksCurrentBalance = floatval($ledger->chicksCurrentBalance) + $dealerchicksOpening;
                $ledger->save();
            }


            // ✅ Create ledger if not exists and dealer is active
            if ($dealer->status === 'active' && !$ledger) {
                $this->dealerAccountLedger->addAccountLedger(
                    $dealer->tradeName,
                    $dealer->dealerCode,
                    2,
                    2,
                    'Receivable Account',
                    null,
                    1,
                    'Debit',
                    0,
                    0,
                    true,
                    true,
                    $dealer->id,
                    'D'
                );
            }

            DB::commit();

            return response()->json([
                'message' => 'Dealer Updated successfully',
                'data' => new DealerResource($dealer),
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }





    public function statusUpdate(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            $dealer = Dealer::find($id);

            if (!$dealer) {
                return response()->json(['message' => 'Dealer not found.'], 404);
            }

            $dealer->status = $request->status;
            $dealer->appBy  = auth()->id();
            $dealer->update();

            $this->cacheService->clearAllCache();

            if ($dealer->status === 'active') {

                // --------------------------
                $ledger = AccountLedgerName::where('partyId', $dealer->id)
                    ->where('partyType', 'D')
                    ->first();

                if (!$ledger) {
                    $this->dealerAccountLedger->addAccountLedger(
                        $dealer->tradeName,
                        $dealer->dealerCode,
                        2,
                        2,
                        'Receivable Account',
                        null,
                        1,
                        'Debit',
                        $dealer->openingBalance,
                        $dealer->openingBalance,
                        true,
                        true,
                        $dealer->id,
                        'D',
                        $dealer->chicksOpeningBalance,
                        $dealer->chicksOpeningBalance,
                    );
                } else {
                    $ledger->current_balance      = $dealer->openingBalance;
                    $ledger->chicksCurrentBalance = $dealer->chicksOpeningBalance;
                    $ledger->save();
                }

                // --------------------------
                if (in_array($dealer->dealerGroup, ['Feed And Chicks', 'Feed'])) {
                    $pfLedger = AccountLedgerName::where('name', 'Opening Balance (PF)')
                        ->where('id', 287)
                        ->first();

                    if ($pfLedger) {
                        $pfLedger->current_balance += floatval($dealer->openingBalance ?? 0);
                        $pfLedger->save();
                    }
                }

                // --------------------------
                if ($dealer->dealerGroup === 'Egg') {
                    $ffLedger = AccountLedgerName::where('name', 'Opening Balance (FF)')
                        ->where('id', 68)
                        ->first();

                    if ($ffLedger) {
                        $ffLedger->current_balance += floatval($dealer->openingBalance ?? 0);
                        $ffLedger->save();
                    }
                }

                if (in_array($dealer->dealerGroup, ['Feed And Chicks', 'Chicks'])) {
                    $cfLedger = AccountLedgerName::where('name', 'Opening Balance (CF)')
                        ->where('id', 748)
                        ->first();

                    if ($cfLedger) {
                        $cfLedger->chicksCurrentBalance += floatval($dealer->chicksOpeningBalance ?? 0);
                        $cfLedger->save();
                    }
                }
            }

            DB::commit();

            return response()->json([
                'message' => 'Dealer Status changed successfully',
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }



    public function destroy($id)
    {
        $dealer = Dealer::find($id);
        if (!$dealer) {
            return response()->json(['message' => 'Dealer not found'], 404);
        }
        $dealer->delete();
        return response()->json([
            'message' => 'Dealer deleted successfully',
        ], 200);
    }

    //   public function getDealList()
    // {
    //   $dealList = Dealer::where('status', 'active')
    //     ->select('id','tradeName','dealerCode','contactPerson','phone','zoneId')
    //     ->get();
    //   return response()->json([
    //     'data' => $dealList
    //   ], 200);
    // }
    public function getDealList00()
    {
        $dealList = Dealer::where('status', 'active')
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            //   ->orderBy('id', 'asc') //pre
            ->orderBy('id', 'desc')
            ->get();

        $dealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $dealList
        ], 200);
    }

    public function getDealList()
    {
        $dealList = Dealer::where('status', 'active')
            ->select('id', 'tradeName', 'dealerCode', 'phone', 'alterPhone')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'data' => $dealList
        ], 200);
    }

    public function getDealerBalance($id)
    {
        $dealer = Dealer::find($id);
        if (!$dealer) {
            return response()->json(['message' => 'Dealer not found'], 404);
        }
        $balance = AccountLedgerName::where(['partyId' => $id, 'partyType' => 'D'])->value('current_balance');
        return response()->json([
            'balance' => $balance,
        ], 200);
    }

    //
    public function getDealerFeedChicksBalance($id)
    {
        $dealer = Dealer::find($id);

        if (!$dealer) {
            return response()->json(['message' => 'Dealer not found'], 404);
        }

        $ledger = AccountLedgerName::where([
            'partyId' => $id,
            'partyType' => 'D',
        ])->select('current_balance', 'chicksCurrentBalance')->first();

        return response()->json([
            'current_balance' => $ledger->current_balance ?? 0,          // Feed Balance
            'chicksCurrentBalance' => $ledger->chicksCurrentBalance ?? 0 // Chicks Balance
        ], 200);
    }


    // Only Egg group dealers show
    public function getEggDealList()
    {
        $eggDealList = Dealer::where('status', 'active')
            ->where('dealerGroup', 'Egg')
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'zoneId')
            ->get();

        $eggDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $eggDealList
        ], 200);
    }

    // Only Feed group dealers show
    // public function getFeedDealList()
    // {
    //     $feedDealList = Dealer::where('status', 'active')
    //         ->where('dealerGroup', 'Feed')
    //         ->with('zone:id,zoneName')
    //         ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'address', 'zoneId')
    //         ->get();

    //     $feedDealList->transform(function ($dealer) {
    //         $dealer->zoneName = $dealer->zone->zoneName ?? null;
    //         unset($dealer->zoneId);
    //         return $dealer;
    //     });

    //     return response()->json([
    //         'data' => $feedDealList
    //     ], 200);
    // }

    //Feed with Feed And Chicks
    public function getFeedDealList00()
    {
        $feedDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Feed', 'Feed And Chicks', 'Chicks'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $feedDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $feedDealList
        ], 200);
    }

    public function getFeedDealList()
    {
        $feedDealList = Dealer::query()
            ->where('status', 'active')
            ->whereIn('dealerGroup', [
                'Feed',
                'Feed And Chicks',
                'Chicks',
            ])
            ->with('zone:id,zoneName')
            ->select([
                'id',
                'tradeName',
                'dealerCode',
                'contactPerson',
                'phone',
                'alterPhone',
                'address',
                'addressBn',
                'shippingAddress',
                'zoneId',
            ])
            ->orderBy('tradeName')
            ->get();

        $feedDealList->transform(function ($dealer) {
            $dealer->zoneName =
                $dealer->zone?->zoneName;

            // zoneId
            unset($dealer->zone);

            return $dealer;
        });

        return response()->json([
            'success' => true,
            'message' => 'Feed dealer list loaded successfully.',
            'data' => $feedDealList,
        ], 200);
    }

    //Chicks with Feed And Chicks
    // public function getChicksDealList()
    // {
    //     $chDealList = Dealer::where('status', 'active')
    //         ->whereIn('dealerGroup', ['Chicks', 'Feed And Chicks'])
    //         ->with('zone:id,zoneName')
    //         ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'address', 'zoneId')
    //         ->get();

    //     $chDealList->transform(function ($dealer) {
    //         $dealer->zoneName = $dealer->zone->zoneName ?? null;
    //         unset($dealer->zoneId);
    //         return $dealer;
    //     });

    //     return response()->json([
    //         'data' => $chDealList
    //     ], 200);
    // }

    //liveBird,wastage,fertilizer

    public function getLiveBirdDealList000()
    {
        $lbDealList = Dealer::where('status', 'active')
            // ->whereIn('dealerGroup', ['Live Bird'])
            ->whereIn('dealerGroup', ['Live Bird', 'Cull Bird'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $lbDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $lbDealList
        ], 200);
    }


    public function getLiveBirdDealList(Request $request)
    {
        $categoryId = (int) ($request->categoryId ?? $request->saleCategoryId ?? 0);

        /*
    |--------------------------------------------------------------------------
    | Category wise dealer group
    |--------------------------------------------------------------------------
    | Live Bird = 2  => only Live Bird dealer
    | Cull Bird = 3  => only Cull Bird dealer
    | No category    => both, so old code will not break
    */
        if ($categoryId === 2) {
            $dealerGroups = ['Live Bird'];
        } elseif ($categoryId === 3) {
            $dealerGroups = ['Cull Bird'];
        } else {
            $dealerGroups = ['Live Bird', 'Cull Bird'];
        }

        $lbDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', $dealerGroups)
            ->with('zone:id,zoneName')
            ->select(
                'id',
                'tradeName',
                'dealerCode',
                'contactPerson',
                'phone',
                'alterPhone',
                'address',
                'addressBn',
                'shippingAddress',
                'zoneId'
            )
            ->get();

        $lbDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $lbDealList
        ], 200);
    }

    public function getWastageDealList()
    {
        $wsDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Wastage'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $wsDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $wsDealList
        ], 200);
    }

    public function getFertilizerDealList()
    {
        $fzDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Fertilizer'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $fzDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $fzDealList
        ], 200);
    }

     public function getHatchingDealList()
    {
        $wsDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Egg Hatching'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $wsDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $wsDealList
        ], 200);
    }


     public function getOthersDealList()
    {
        $wsDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Others'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $wsDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $wsDealList
        ], 200);
    }

    //liveBird,wastage,fertilizer

    public function dealerCategoryWiseSalesSummeryMain(Request $request)
    {
        $validated = $request->validate([
            'dealerId' => ['required', 'integer', 'min:1'],
            'category' => ['required', Rule::in(['egg', 'feed', 'chicks'])],
            'start'    => ['nullable', 'date'],
            'end'      => ['nullable', 'date'],
        ]);

        $dealerId = (int) $validated['dealerId'];
        $category = $validated['category'];

        $start = $request->filled('start')
            ? Carbon::parse($request->input('start'))->toDateString()
            : Carbon::today()->toDateString();

        $end = $request->filled('end')
            ? Carbon::parse($request->input('end'))->toDateString()
            : Carbon::today()->toDateString();

        switch ($category) {
            case 'egg':
                $view = 'view_egg_order_summary';
                $select = [
                    'order_saleid as saleId',
                    'invoiceDate as date',
                    'salesPerson',
                    'totalAmount',
                    'productname',
                    'unitname',
                    'qty',
                    'salePrice',
                    'tradePrice',
                    'unitBatchNo',
                ];
                $dealerCol = 'dealerId';
                $dateCol   = 'invoiceDate';
                $statusCol = 'order_status';
                break;

            case 'feed':
                $view = 'view_feed_order_summary';
                $select = [
                    'order_feedid as saleId',
                    'invoiceDate as date',
                    'salesPerson',
                    'totalAmount',
                    'productname',
                    'unitname',
                    'qty',
                    'salePrice',
                    'tradePrice',
                    'unitBatchNo',
                    'sizeOrWeight',
                ];
                $dealerCol = 'dealerId';
                $dateCol   = 'invoiceDate';
                $statusCol = 'order_status';
                break;

            case 'chicks':
                $view = 'view_chicks_sales_summary';
                $select = [
                    DB::raw('"chicksid" as "saleId"'),
                    DB::raw('"invoiceDate" as "date"'),
                    DB::raw('COALESCE(spname, "salesPerson"::text) as "salesPerson"'),
                    'totalAmount',
                    'productname',
                    DB::raw('COALESCE("sizeOrWeight", NULL) as "sizeOrWeight"'),
                    DB::raw('COALESCE("shortName", NULL) as "shortName"'),
                    DB::raw('"saleQty" as qty'),
                    'salePrice',
                    DB::raw('NULL::text as "unitName"'),
                    DB::raw('NULL::text as "unitBatchNo"'),
                    DB::raw('NULL::numeric as "tradePrice"'),
                ];
                $dealerCol = 'dealerId';
                $dateCol   = 'invoiceDate';
                $statusCol = 'status';
                break;
        }

        $rows = DB::table($view)
            ->select($select)
            ->where($dealerCol, $dealerId)
            ->where($statusCol, 'approved')
            ->whereDate($dateCol, '>=', $start)
            ->whereDate($dateCol, '<=', $end)
            ->orderBy($dateCol, 'desc')
            ->orderBy('saleId', 'desc')
            ->get();

        $grouped = $rows->groupBy(function ($r) {
            return $r->saleId . '|' . $r->date;
        })->map(function ($items) {
            $first = $items->first();
            return [
                'saleId'      => $first->saleId,
                'date'        => $first->date,
                'salesPerson' => $first->salesPerson,
                'totalAmount' => (float) $first->totalAmount,
                'salesDetails' => $items->map(function ($d) {
                    return array_filter([
                        'productname'  => $d->productname,
                        'qty'          => (float) ($d->qty ?? 0),
                        'unit'         => $d->unitName ?? null,
                        'salePrice'    => isset($d->salePrice) ? (float) $d->salePrice : null,
                        'tradePrice'   => isset($d->tradePrice) ? (float) $d->tradePrice : null,
                        'sizeOrWeight' => $d->sizeOrWeight ?? null,
                        'batch'        => $d->unitBatchNo ?? null,
                    ], fn($v) => $v !== null);
                })->values(),
            ];
        })->values();

        return response()->json([
            'category' => $category,
            'dealerId' => $dealerId,
            'start'    => $start,
            'end'      => $end,
            'count'    => $grouped->count(),
            'items'    => $grouped,
        ]);
    }

    public function dealerCategoryWiseSalesSummery(Request $request)
    {
        $validated = $request->validate([
            'dealerId' => ['required', 'integer', 'min:1'],
            'category' => ['required', Rule::in(['egg', 'feed', 'chicks'])],
            'start'    => ['nullable', 'date'],
            'end'      => ['nullable', 'date'],
        ]);

        $dealerId = (int) $validated['dealerId'];
        $category = $validated['category'];

        $start = $request->filled('start')
            ? Carbon::parse($request->input('start'))->toDateString()
            : Carbon::today()->toDateString();

        $end = $request->filled('end')
            ? Carbon::parse($request->input('end'))->toDateString()
            : Carbon::today()->toDateString();

        $rows = collect();

        switch ($category) {

            case 'egg':
                $view = 'view_egg_order_summary';
                $select = [
                    'order_saleid as saleId',
                    'invoiceDate as date',
                    'salesPerson',
                    'totalAmount',
                    'productname',
                    'unitname',
                    'qty',
                    'salePrice',
                    'tradePrice',
                    'unitBatchNo',
                ];

                $rows = DB::table($view)
                    ->select($select)
                    ->where('dealerId', $dealerId)
                    ->where('order_status', 'approved')
                    ->whereDate('invoiceDate', '>=', $start)
                    ->whereDate('invoiceDate', '<=', $end)
                    ->orderBy('invoiceDate', 'desc')
                    ->orderBy('saleId', 'desc')
                    ->get();
                break;

            case 'feed':

                $rows = DB::table('view_feed_order_summary as v')
                    ->leftJoin('feed_orders as o', function ($join) {
                        $join->on('o.id', '=', 'v.bookingId');
                        $join->where('v.type', '=', 'return');
                    })
                    ->leftJoin('sales_employees_flat as e1', function ($join) {
                        $join->on(DB::raw('e1.id'), '=', DB::raw('v."salesPerson"::bigint'));
                    })
                    ->leftJoin('sales_employees_flat as e2', function ($join) {
                        $join->on(DB::raw('e2.id'), '=', DB::raw('o."salesPerson"::bigint'));
                    })
                    ->select([
                        'v.order_feedid as saleId',
                        'v.invoiceDate as date',

                        DB::raw('COALESCE(e1."employeeName", e2."employeeName", v."salesPerson"::text, o."salesPerson"::text) as "salesPerson"'),

                        'v.totalAmount',
                        'v.productname',
                        'v.unitname',
                        'v.qty',
                        'v.salePrice',
                        'v.tradePrice',
                        'v.unitBatchNo',
                        'v.sizeOrWeight',
                    ])
                    ->where('v.dealerId', $dealerId)
                    ->where('v.order_status', 'approved')
                    ->whereDate('v.invoiceDate', '>=', $start)
                    ->whereDate('v.invoiceDate', '<=', $end)
                    ->orderBy('v.invoiceDate', 'desc')
                    ->orderBy('v.order_feedid', 'desc')
                    ->get();
                break;

            case 'chicks':
                $salesQ = DB::table('view_chicks_sales_summary')
                    ->select([
                        DB::raw('"chicksid" as "saleId"'),
                        DB::raw('"invoiceDate" as "date"'),
                        DB::raw('COALESCE(spname, "salesPerson"::text) as "salesPerson"'),
                        'totalAmount',
                        'productname',
                        DB::raw('COALESCE("sizeOrWeight", NULL) as "sizeOrWeight"'),
                        DB::raw('COALESCE("shortName", NULL) as "shortName"'),
                        DB::raw('"saleQty" as qty'),
                        'salePrice',
                        DB::raw('NULL::text as "unitName"'),
                        DB::raw('NULL::text as "unitBatchNo"'),
                        DB::raw('NULL::numeric as "tradePrice"'),
                    ])
                    ->where('dealerId', $dealerId)
                    ->where('status', 'approved')
                    ->whereDate('invoiceDate', '>=', $start)
                    ->whereDate('invoiceDate', '<=', $end);

                $returnQ = DB::table('view_chicks_sale_return')
                    ->select([
                        DB::raw('"saleReturnId" as "saleId"'),
                        DB::raw('"invoiceDate" as "date"'),

                        DB::raw('COALESCE(salespersonname, "salesPerson"::text) as "salesPerson"'),

                        DB::raw('"totalReturnAmount" as "totalAmount"'),
                        DB::raw('"productName" as productname'),
                        DB::raw('COALESCE("sizeOrWeight", NULL) as "sizeOrWeight"'),
                        DB::raw('COALESCE("shortName", NULL) as "shortName"'),

                        // return qty => negative
                        DB::raw('(-1 * "rQty"::double precision) as qty'),

                        DB::raw('"salePrice" as "salePrice"'),

                        // unitName alias unquoted => unitname
                        DB::raw('unitname as "unitName"'),

                        // batchNo -> unitBatchNo
                        DB::raw('"batchNo" as "unitBatchNo"'),

                        DB::raw('NULL::numeric as "tradePrice"'),
                    ])
                    ->where('dealerId', $dealerId)
                    ->where('status', 'approved')
                    ->whereDate('invoiceDate', '>=', $start)
                    ->whereDate('invoiceDate', '<=', $end);

                $union = $salesQ->unionAll($returnQ);

                $rows = DB::query()
                    ->fromSub($union, 't')
                    ->orderBy('date', 'desc')
                    ->orderBy('saleId', 'desc')
                    ->get();

                break;
        }

        $grouped = $rows->groupBy(function ($r) {
            return $r->saleId . '|' . $r->date;
        })->map(function ($items) {
            $first = $items->first();

            return [
                'saleId'      => $first->saleId,
                'date'        => $first->date,
                'salesPerson' => $first->salesPerson,
                'totalAmount' => (float) $first->totalAmount,
                'salesDetails' => $items->map(function ($d) {
                    return array_filter([
                        'productname'  => $d->productname,
                        'qty'          => (float) ($d->qty ?? 0),
                        'unit'         => $d->unitName ?? null,
                        'salePrice'    => isset($d->salePrice) ? (float) $d->salePrice : null,
                        'tradePrice'   => isset($d->tradePrice) ? (float) $d->tradePrice : null,
                        'sizeOrWeight' => $d->sizeOrWeight ?? null,
                        'batch'        => $d->unitBatchNo ?? null,
                    ], fn($v) => $v !== null);
                })->values(),
            ];
        })->values();

        return response()->json([
            'category' => $category,
            'dealerId' => $dealerId,
            'start'    => $start,
            'end'      => $end,
            'count'    => $grouped->count(),
            'items'    => $grouped,
        ]);
    }


    public function getFeedDealReport()
    {
        $feedDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Feed', 'Feed And Chicks'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $feedDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $feedDealList
        ], 200);
    }



    public function getChicksDealReport()
    {
        $chDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Chicks', 'Feed And Chicks'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $chDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $chDealList
        ], 200);
    }


    //
    public function getLiveCullBirdDealList(Request $request)
    {
        $categoryId = (int) (
            $request->categoryId
            ?? $request->saleCategoryId
            ?? 0
        );

        /*
        |--------------------------------------------------------------------------
        | Category wise dealer group
        |--------------------------------------------------------------------------
        | Live Bird = 2  => only Live Bird dealer
        | Cull Bird = 3  => only Cull Bird dealer
        | No category    => both
        */
        if ($categoryId === 2) {
            $dealerGroups = ['Live Bird'];
        } elseif ($categoryId === 3) {
            $dealerGroups = ['Cull Bird'];
        } else {
            $dealerGroups = ['Live Bird', 'Cull Bird'];
        }

        $lbDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', $dealerGroups)
            ->with('zone:id,zoneName')
            ->select(
                'id',
                'tradeName',
                'dealerCode',
                'phone',
                'address',
                'shippingAddress',
                'zoneId'
            )
            ->get()
            ->map(function ($dealer) {

                $zoneName = $dealer->zone->zoneName ?? null;

                // shippingAddress + zoneName
                $noteParts = array_filter([
                    $dealer->shippingAddress,
                    $zoneName,
                ], function ($value) {
                    return !is_null($value) && trim($value) !== '';
                });

                return [
                    'id'      => $dealer->id,

                    // dealerCode
                    'cId'     => $dealer->dealerCode,

                    // tradeName
                    'cName'   => $dealer->tradeName,

                    // phone
                    'phone'   => $dealer->phone,

                    // address
                    'address' => $dealer->address,

                    // shippingAddress + zoneName
                    'note'    => !empty($noteParts)
                        ? implode(' - ', $noteParts)
                        : null,
                ];
            });

        return response()->json([
            'data' => $lbDealList,
        ], 200);
    }

     public function getWastageDealerList()
    {
        $wsDealList = Dealer::where('status', 'active')
            ->whereIn('dealerGroup', ['Wastage'])
            ->with('zone:id,zoneName')
            ->select('id', 'tradeName', 'dealerCode', 'contactPerson', 'phone', 'alterPhone', 'address', 'addressBn', 'shippingAddress', 'zoneId')
            ->get();

        $wsDealList->transform(function ($dealer) {
            $dealer->zoneName = $dealer->zone->zoneName ?? null;
            unset($dealer->zoneId);
            return $dealer;
        });

        return response()->json([
            'data' => $wsDealList
        ], 200);
    }

}
