<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PaymentPayableFormRequest;
use App\Http\Requests\PaymentPayableUpdateFormRequest;
use App\Http\Resources\PaymentPayableInfoResource;
use App\Models\AccountLedgerName;
use App\Models\InvoiceWisePaymentPayable;
use App\Models\PaymentPayableInfo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\InvoiceWisePaymentReceive;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use App\Services\Integration\Scm\ScmVendorLookupService;

class PaymentPayableController extends Controller
{
    private $accountDebit;
    private $accountCredit;
    public function __construct(AccountsDebitService $accountDebit, AccountsCreditService $accountCredit)
    {
        $this->accountDebit = $accountDebit;
        $this->accountCredit = $accountCredit;
    }

    //
    public function index000(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $voucherNo = $request->voucherNo ?? null;
        $chartOfHeadId = $request->chartOfHeadId ?? null;
        $paymentType = $request->paymentType ?? null;
        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);
        $status = $request->status ?? null;

        $query = PaymentPayableInfo::query();

        // Filter by voucherNo
        if ($voucherNo) {
            $query->where('voucherNo', 'LIKE', '%' . $voucherNo . '%');
        }

        // Filter by dealerId
        if ($chartOfHeadId) {
            $query->where('chartOfHeadId', operator: $chartOfHeadId);
        }

        // Filter by paymentType
        if ($paymentType) {
            $query->where('paymentType', operator: $paymentType);
        }

        //filter paidDate
        if ($startDate && $endDate) {
            $query->whereBetween('paidDate', [$startDate, $endDate]);
        }

        // Filter by status
        if (!is_null($status)) {  // Ensure status can be 0
            $query->where('status', $status);
        }

        // Fetch pp_infos with eager loading of related data
        $pp_infos = $query->latest()->get();

        // Check if any pr_infos found
        if ($pp_infos->isEmpty()) {
            return response()->json(['message' => 'No Payment Payable Info found', 'data' => []], 200);
        }

        // Use the PaymentPayableResource to transform the data
        $transformedPaymentPayable = PaymentPayableInfoResource::collection($pp_infos);

        // Return Payment receive transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedPaymentPayable
        ], 200);
    }

    public function index0001(Request $request,  ScmVendorLookupService $scmVendorLookupService)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $voucherNo = $request->voucherNo ?? null;
        $chartOfHeadId = $request->chartOfHeadId ?? null;
        $companyId       = $request->companyId;
        $paymentType = $request->paymentType ?? null;
        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);
        $status = $request->status ?? null;

        $query = PaymentPayableInfo::query();

        // Filter by voucherNo
        if ($voucherNo) {
            $query->where('voucherNo', 'LIKE', '%' . $voucherNo . '%');
        }

        // Filter by dealerId
        if ($chartOfHeadId) {
            $query->where('chartOfHeadId', operator: $chartOfHeadId);
        }

        // Filter by companyId
        if ($companyId) {
            $query->where('companyId', operator: $companyId);
        }

        // Filter by paymentType
        if ($paymentType) {
            $query->where('paymentType', operator: $paymentType);
        }

        //filter paidDate
        if ($startDate && $endDate) {
            $query->whereBetween('paidDate', [$startDate, $endDate]);
        }

        // Filter by status
        if (!is_null($status)) {  // Ensure status can be 0
            $query->where('status', $status);
        }

        // Fetch pp_infos with eager loading of related data
        $pp_infos = $query->latest()->get();

        if ($pp_infos->isNotEmpty()) {

            $vendorMap = $scmVendorLookupService->getVendorMap();

            $pp_infos->transform(function ($item) use ($vendorMap) {

                if ((int) $item->paidType === 3) {

                    $vendor = $vendorMap->get(
                        (string) $item->chartOfHeadId
                    );

                    if ($vendor) {

                        $item->setAttribute(
                            'scmVendorName',
                            $vendor['legal_name']
                                ?? $vendor['display_name']
                                ?? null
                        );

                        $item->setAttribute(
                            'scmVendorCode',
                            $vendor['vendor_code'] ?? null
                        );

                        $item->setAttribute(
                            'scmVendorPhone',
                            $vendor['phone'] ?? null
                        );
                    } else {

                        $item->setAttribute('scmVendorName', null);
                        $item->setAttribute('scmVendorCode', null);
                        $item->setAttribute('scmVendorPhone', null);
                    }
                }

                return $item;
            });
        }

        // Check if any pr_infos found
        if ($pp_infos->isEmpty()) {
            return response()->json(['message' => 'No Payment Payable Info found', 'data' => []], 200);
        }

        // Use the PaymentPayableResource to transform the data
        $transformedPaymentPayable = PaymentPayableInfoResource::collection($pp_infos);

        // Return Payment receive transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedPaymentPayable
        ], 200);
    }



    public function index0002(
        Request $request,
        ScmVendorLookupService $scmVendorLookupService
    ) {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $voucherNo = $request->voucherNo ?? null;
        $chartOfHeadId = $request->chartOfHeadId ?? null;
        $companyId = $request->companyId;
        $paymentType = $request->paymentType ?? null;
        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);
        $status = $request->status ?? null;
        $limit = $request->input('limit', 100);

        $query = PaymentPayableInfo::query();

        // Filter by voucherNo
        if ($voucherNo) {
            $query->where(
                'voucherNo',
                'LIKE',
                '%' . $voucherNo . '%'
            );
        }

        // Filter by dealerId
        if ($chartOfHeadId) {
            $query->where(
                'chartOfHeadId',
                '=',
                $chartOfHeadId
            );
        }

        // Filter by companyId
        if ($companyId) {
            $query->where(
                'companyId',
                '=',
                $companyId
            );
        }

        // Filter by paymentType
        if ($paymentType) {
            $query->where(
                'paymentType',
                '=',
                $paymentType
            );
        }

        // Filter paidDate
        if ($startDate && $endDate) {
            $query->whereBetween(
                'paidDate',
                [$startDate, $endDate]
            );
        }

        // Filter by status
        if (!is_null($status)) {
            $query->where('status', $status);
        }

        // Fetch pp_infos with pagination
        $pp_infos = $query->latest()->paginate($limit);

        /*
     |--------------------------------------------------------------------------
     | SCM Vendor Mapping
     |--------------------------------------------------------------------------
     | Apply mapping only on current page records.
     | Keep pagination and query unchanged.
     */

        $paymentItems = collect($pp_infos->items());

        if ($paymentItems->isNotEmpty()) {

            $vendorMap = $scmVendorLookupService->getVendorMap();

            $paymentItems->transform(function ($item) use ($vendorMap) {

                if ((int) $item->paidType === 3) {

                    $vendor = $vendorMap->get(
                        (string) $item->chartOfHeadId
                    );

                    if ($vendor) {

                        $item->setAttribute(
                            'scmVendorName',
                            $vendor['legal_name']
                                ?? $vendor['display_name']
                                ?? null
                        );

                        $item->setAttribute(
                            'scmVendorCode',
                            $vendor['vendor_code'] ?? null
                        );

                        $item->setAttribute(
                            'scmVendorPhone',
                            $vendor['phone'] ?? null
                        );
                    } else {

                        $item->setAttribute(
                            'scmVendorName',
                            null
                        );

                        $item->setAttribute(
                            'scmVendorCode',
                            null
                        );

                        $item->setAttribute(
                            'scmVendorPhone',
                            null
                        );

                        $item->setAttribute('scmVendorEmail', null);
                    }
                }

                return $item;
            });
        }

        // Check if any pp_infos found on current page
        if ($paymentItems->isEmpty()) {
            return response()->json([
                'message' => 'No Payment Payable Info found',
                'data' => [],
            ], 200);
        }

        /*
     |--------------------------------------------------------------------------
     | Resource + Pagination Response
     |--------------------------------------------------------------------------
     */

        return response()->json([
            'message' => 'Success!',

            'data' => PaymentPayableInfoResource::collection(
                $paymentItems
            ),

            'meta' => [
                'current_page' => $pp_infos->currentPage(),
                'last_page' => $pp_infos->lastPage(),
                'per_page' => $pp_infos->perPage(),
                'total' => $pp_infos->total(),
            ],
        ], 200);
    }

    
public function index(
    Request $request,
    ScmVendorLookupService $scmVendorLookupService
) {
    $totalStart = microtime(true);

    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $voucherNo = $request->voucherNo ?? null;
    $chartOfHeadId = $request->chartOfHeadId ?? null;
    $companyId = $request->companyId;
    $paymentType = $request->paymentType ?? null;
    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);
    $status = $request->status ?? null;

    $limit = max(
        1,
        min((int) $request->input('limit', 100), 500)
    );

    $query = PaymentPayableInfo::query();

    // Voucher filter
    if ($voucherNo) {
        $query->where(
            'voucherNo',
            'LIKE',
            '%' . $voucherNo . '%'
        );
    }

    // Chart of head filter
    if ($chartOfHeadId) {
        $query->where('chartOfHeadId', $chartOfHeadId);
    }

    // Company filter
    if ($companyId) {
        $query->where('companyId', $companyId);
    }

    // Payment type filter
    if ($paymentType) {
        $query->where('paymentType', $paymentType);
    }

    // Paid date filter
    if ($startDate && $endDate) {
        $query->whereBetween(
            'paidDate',
            [$startDate, $endDate]
        );
    }

    // Status filter
    if ($status !== null && $status !== '') {
        $query->where('status', $status);
    }

    /*
    |--------------------------------------------------------------------------
    | Pagination
    |--------------------------------------------------------------------------
    */

    $paginationStart = microtime(true);

    $pp_infos = $query
        ->latest()
        ->paginate($limit);

    $paginationTime = round(
        microtime(true) - $paginationStart,
        3
    );

    /*
    |--------------------------------------------------------------------------
    | SCM Vendor Mapping
    |--------------------------------------------------------------------------
    */

    $paymentItems = collect($pp_infos->items());

    $vendorStart = microtime(true);

    $hasVendorPayments = $paymentItems->contains(
        function ($item) {
            return (int) $item->paidType === 3;
        }
    );

    if ($hasVendorPayments) {
        $vendorMap = $scmVendorLookupService->getVendorMap();

        $paymentItems->each(function ($item) use ($vendorMap) {
            if ((int) $item->paidType !== 3) {
                return;
            }

            $vendor = $vendorMap->get(
                (string) $item->chartOfHeadId
            );

            $item->setAttribute(
                'scmVendorName',
                $vendor['legal_name']
                    ?? $vendor['display_name']
                    ?? null
            );

            $item->setAttribute(
                'scmVendorCode',
                $vendor['vendor_code'] ?? null
            );

            $item->setAttribute(
                'scmVendorPhone',
                $vendor['phone'] ?? null
            );

            $item->setAttribute(
                'scmVendorEmail',
                $vendor['email'] ?? null
            );
        });
    }

    $vendorTime = round(
        microtime(true) - $vendorStart,
        3
    );

    /*
    |--------------------------------------------------------------------------
    | Resource
    |--------------------------------------------------------------------------
    */

    $resourceStart = microtime(true);

    $data = PaymentPayableInfoResource::collection(
        $paymentItems
    )->resolve($request);

    $resourceTime = round(
        microtime(true) - $resourceStart,
        3
    );

    /*
    |--------------------------------------------------------------------------
    | Performance Log
    |--------------------------------------------------------------------------
    */

    \Log::info('Payment Payable Index Performance', [
        'pagination_seconds' => $paginationTime,
        'vendor_mapping_seconds' => $vendorTime,
        'resource_seconds' => $resourceTime,
        'total_seconds' => round(
            microtime(true) - $totalStart,
            3
        ),
        'records_on_page' => $paymentItems->count(),
        'total_records' => $pp_infos->total(),
    ]);

    /*
    |--------------------------------------------------------------------------
    | Response
    |--------------------------------------------------------------------------
    */

    return response()->json([
        'message' => $paymentItems->isEmpty()
            ? 'No Payment Payable Info found'
            : 'Success!',

        'data' => $data,

        'meta' => [
            'current_page' => $pp_infos->currentPage(),
            'last_page' => $pp_infos->lastPage(),
            'per_page' => $pp_infos->perPage(),
            'total' => $pp_infos->total(),
        ],
    ], 200);
}



    public function store(PaymentPayableFormRequest $request)
    {
        $dataArray = [];
        DB::beginTransaction();
        try {
            foreach ($request->payments as $key => $singlePayment) {
                $pp_info = new PaymentPayableInfo();
                $pp_info->voucherNo = $singlePayment['voucherNo'];
                $pp_info->companyId = $singlePayment['companyId'];
                $pp_info->paidType = $singlePayment['paidType'];
                $pp_info->chartOfHeadId = $singlePayment['payableId'];
                $pp_info->amount = $singlePayment['amount'];
                $pp_info->paidDate = $singlePayment['paidDate'];
                $pp_info->paymentType = $singlePayment['paymentType'];
                $pp_info->paymentMode = $singlePayment['paymentMode'];
                $pp_info->paymentFor = $singlePayment['paymentFor'];
                $pp_info->note = $singlePayment['note'];
                $pp_info->invoiceType = $singlePayment['invoiceType'];
                $pp_info->checkNo = $singlePayment['checkNo'];
                $pp_info->checkDate = $singlePayment['checkDate'];
                $pp_info->trxId = $singlePayment['trxId'];
                $pp_info->ref = $singlePayment['ref'];
                $pp_info->paymentConcern = $singlePayment['paymentConcern'] ?? auth()->user()->employeeId ?? null;
                $pp_info->createdBy = auth()->user()->id;
                $pp_info->save();
                $paymentPayableId = $pp_info->id;

                $paidAmount = $singlePayment['amount'];
                if (isset($singlePayment['purcchaseOrder']) && is_array($singlePayment['purcchaseOrder']) && count($singlePayment['purcchaseOrder']) > 0) {
                    foreach ($singlePayment['purcchaseOrder'] as $detail) {
                        $purchaseId = $detail['id'] ?? null;
                        $dueAmount = $detail['dueAmount'] ?? 0;
                        $tAmount = $detail['totalAmount'] ?? 0;

                        if ($purchaseId) {
                            $dbDetail = new InvoiceWisePaymentPayable();
                            $dbDetail->paymentPayableId = $paymentPayableId;
                            $dbDetail->purchaseInvoiceId = $purchaseId;
                            $dbDetail->dueAmount = $dueAmount;
                            $dbDetail->paidAmount = min($paidAmount, $dueAmount);
                            $dbDetail->paidDate = $pp_info->paidDate;
                            $dbDetail->save();

                            $paidAmount -= $dueAmount;
                            if ($paidAmount <= 0) {
                                break;
                            }
                        } else {
                            // \Log::warning('Missing Purchase ID in purchase order detail:', $detail);
                        }
                    }
                } else {
                    // \Log::warning('Purchase order is missing or invalid for payment index ' . $key);
                }

                $dataArray[] = new PaymentPayableInfoResource($pp_info);
            }
            DB::commit();
            return response()->json([
                'message' => 'Payment Paid successfully',
                'data' => $dataArray,
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function show0000($id)
    {
        $pp_info = PaymentPayableInfo::find($id);

        if (!$pp_info) {
            return response()->json(['message' => 'Payment Payable Info not found'], 404);
        }
        return new PaymentPayableInfoResource($pp_info);
    }

    public function show(
        $id,
        ScmVendorLookupService $scmVendorLookupService
    ) {
        $ppInfo = PaymentPayableInfo::find($id);

        if (!$ppInfo) {
            return response()->json([
                'message' => 'Payment Payable Info not found',
                'data' => null,
            ], 404);
        }

        /*
        |--------------------------------------------------------------------------
        | Vendor Information
        |--------------------------------------------------------------------------
        | paidType = 3
        | chartOfHeadId = Vendor partyId / SCM Vendor ID
        |--------------------------------------------------------------------------
        */
        if ((int) $ppInfo->paidType === 3) {

            /*
            |--------------------------------------------------------------------------
            | Account Ledger Vendor
            |--------------------------------------------------------------------------
            */
            $vendorLedger = AccountLedgerName::query()
                ->where('partyId', $ppInfo->chartOfHeadId)
                ->where('partyType', 'V')
                ->where('is_active', true)
                ->first();

            /*
            |--------------------------------------------------------------------------
            | SCM Vendor
            |--------------------------------------------------------------------------
            */
            $scmVendor = $scmVendorLookupService->find(
                $ppInfo->chartOfHeadId
            );

            /*
            |--------------------------------------------------------------------------
            | Vendor Name
            |--------------------------------------------------------------------------
            */
            $vendorName =
                $vendorLedger?->name
                ?? $scmVendor['legal_name']
                ?? $scmVendor['display_name']
                ?? null;

            /*
            |--------------------------------------------------------------------------
            | Vendor Code
            |--------------------------------------------------------------------------
            */
            $vendorCode =
                $vendorLedger?->code
                ?? $scmVendor['vendor_code']
                ?? null;

            /*
            |--------------------------------------------------------------------------
            | Phone
            |--------------------------------------------------------------------------
            */
            $vendorPhone =
                $scmVendor['phone']
                ?? null;

            /*
            |--------------------------------------------------------------------------
            | Email
            |--------------------------------------------------------------------------
            */
            $vendorEmail =
                $scmVendor['email']
                ?? null;

            $ppInfo->setAttribute(
                'scmVendorName',
                $vendorName
            );

            $ppInfo->setAttribute(
                'scmVendorCode',
                $vendorCode
            );

            $ppInfo->setAttribute(
                'scmVendorPhone',
                $vendorPhone
            );

            $ppInfo->setAttribute(
                'scmVendorEmail',
                $vendorEmail
            );
        }

        return response()->json([
            'message' => 'Success!',
            'data' => new PaymentPayableInfoResource($ppInfo),
        ], 200);
    }

    public function update(PaymentPayableUpdateFormRequest $request, $id)
    {
        $pp_info = PaymentPayableInfo::find($id);
        if (!$pp_info) {
            return response()->json(['message' => 'Payment Payable Info not found'], 404);
        }

        /*
    |--------------------------------------------------------------------------
    | Approved হলে Update করা যাবে না
    |--------------------------------------------------------------------------
    */
        if (
            (int) $pp_info->status === 1 ||
            strtolower((string) $pp_info->status) === 'approved'
        ) {
            return response()->json([
                'message' =>
                'This Payment Payable has already been approved and cannot be updated.',
            ], 403);
        }

        DB::beginTransaction();
        try {
            $pp_info->companyId = $request->companyId;
            $pp_info->paidType = $request->paidType;
            $pp_info->chartOfHeadId = $request->payableId;
            $pp_info->amount = $request->amount;
            $pp_info->paidDate = $request->paidDate;
            $pp_info->paymentType = $request->paymentType;
            $pp_info->paymentMode = $request->paymentMode;
            $pp_info->paymentFor = $request->paymentFor;
            $pp_info->note = $request->note;
            $pp_info->invoiceType = $request->invoiceType;
            $pp_info->checkNo = $request->checkNo;
            $pp_info->checkDate = $request->checkDate;
            $pp_info->trxId = $request->trxId;
            $pp_info->ref = $request->ref;
            $pp_info->paymentConcern = $request->paymentConcern;

            $pp_info->modifiedBy = auth()->user()->id;
            $pp_info->save();
            $paidAmount = $request->amount;
            InvoiceWisePaymentPayable::where('paymentPayableId', $id)->delete();
            if (isset($request->purcchaseOrder) && is_array($request->purcchaseOrder) && count($request->purcchaseOrder) > 0) {
                foreach ($request->purcchaseOrder as $detail) {
                    $purchaseId = $detail['id'] ?? null;
                    $dueAmount = $detail['dueAmount'] ?? 0;
                    $tAmount = $detail['totalAmount'] ?? 0;

                    if ($purchaseId) {
                        $dbDetail = new InvoiceWisePaymentPayable();
                        $dbDetail->paymentPayableId = $id;
                        $dbDetail->purchaseInvoiceId = $purchaseId;
                        $dbDetail->dueAmount = $dueAmount;
                        $dbDetail->paidAmount = min($paidAmount, $dueAmount);
                        $dbDetail->paidDate = $pp_info->paidDate;
                        $dbDetail->save();

                        $paidAmount -= $dueAmount;
                        if ($paidAmount <= 0) {
                            break;
                        }
                    } else {
                        // \Log::warning('Missing Purchase ID in purchase order detail:', $detail);
                    }
                }
            } else {
                // \Log::warning('Purchase order is missing or invalid for payment index ' . $key);
            }
            DB::commit();
            return response()->json([
                'message' => 'Payment Payable Info updated successfully',
                'data' => new PaymentPayableInfoResource($pp_info),
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function updateStatus00(Request $request, $id)
    {
        $pp_info = PaymentPayableInfo::find($id);
        if (!$pp_info) {
            return response()->json(['message' => 'Payment Payable Info not found'], 404);
        }
        DB::beginTransaction();
        try {
            $pp_info->status = $request->status;
            $pp_info->modifiedBy = auth()->user()->id;
            if ($request->status == 1) {
                $voucherNo = $pp_info->voucherNo;
                $voucherType = 'PaymentPayable';
                $voucherDate = $pp_info->paidDate;
                $companyId = $pp_info->companyId;
                if ($pp_info->paidType == 1) {
                    $dealerHead = AccountLedgerName::where(['partyId' => $pp_info->chartOfHeadId, 'partyType' => 'D'])->first();

                    $paymentHead = AccountLedgerName::where(['partyId' => $pp_info->paymentType, 'partyType' => 'B'])->first();
                }

                // Debit Logic
                $this->accountDebit->setDebitData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Payable approved debit entry',
                    debit: $pp_info->amount,
                );

                // Credit Logic
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $paymentHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Payable approved Credit entry',
                    credit: $pp_info->amount
                );

                $dealerHead->update([
                    'current_balance' => $dealerHead->current_balance + $pp_info->amount
                ]);
                $paymentHead->update([
                    'current_balance' => $paymentHead->current_balance - $pp_info->amount
                ]);
            }
            $pp_info->save();
            DB::commit();
            return response()->json([
                'message' => 'Payment Payable Info status updated successfully',
                'data' => new PaymentPayableInfoResource($pp_info),
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => [
                'required',
                'integer',
                'in:1,2,3',
            ],
        ]);

        DB::beginTransaction();

        try {

            /*
        |--------------------------------------------------------------------------
        | Get Payment Payable
        |--------------------------------------------------------------------------
        */
            $ppInfo = PaymentPayableInfo::lockForUpdate()->find($id);

            if (!$ppInfo) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Payment Payable Info not found',
                ], 404);
            }

            $newStatus = (int) $request->status;
            $currentUserId = (int) auth()->id();
            $currentUser = auth()->user();

            /*
        |--------------------------------------------------------------------------
        | Super Admin
        |--------------------------------------------------------------------------
        */
            $isSuperAdmin =
                (int) data_get($currentUser, 'isSuperAdmin', 0) === 1;

            // User ID 9 = special Super Admin
            $canAuthorizeAndApprove =
                $isSuperAdmin || $currentUserId === 9;


            /*
        |--------------------------------------------------------------------------
        | Already Approved Protection
        |--------------------------------------------------------------------------
        */
            if ((int) $ppInfo->status === 1) {
                DB::rollBack();

                return response()->json([
                    'message' =>
                    'Status change is not allowed for already approved records.',
                ], 403);
            }


            /*
        |--------------------------------------------------------------------------
        | Must be Authorized before Approved
        |--------------------------------------------------------------------------
        */
            if (
                $newStatus === 1 &&
                (int) $ppInfo->status !== 3
            ) {
                DB::rollBack();

                return response()->json([
                    'message' =>
                    'Payment Payable must be authorized before approval.',
                ], 403);
            }


            /*
        |--------------------------------------------------------------------------
        | Same Authorizer cannot Approve
        |--------------------------------------------------------------------------
        */
            if (
                !$canAuthorizeAndApprove &&
                $newStatus === 1 &&
                !empty($ppInfo->authBy) &&
                (int) $ppInfo->authBy === $currentUserId
            ) {
                DB::rollBack();

                return response()->json([
                    'message' =>
                    'The user who authorized this Payment Payable cannot approve it.',
                ], 403);
            }


            /*
        |--------------------------------------------------------------------------
        | Update Status
        |--------------------------------------------------------------------------
        */
            $ppInfo->status = $newStatus;
            $ppInfo->modifiedBy = $currentUserId;


            /*
        |--------------------------------------------------------------------------
        | Authorized
        |--------------------------------------------------------------------------
        | status = 3
        |--------------------------------------------------------------------------
        */
            if ($newStatus === 3) {
                $ppInfo->authBy = $currentUserId;
            }


            /*
        |--------------------------------------------------------------------------
        | Approved
        |--------------------------------------------------------------------------
        | status = 1
        |--------------------------------------------------------------------------
        */
            if ($newStatus === 1) {

                $voucherNo = $ppInfo->voucherNo;
                $voucherType = 'PaymentPayable';
                $voucherDate = $ppInfo->paidDate;
                $companyId = (int) $ppInfo->companyId;
                $amount = (float) $ppInfo->amount;

                $receiverHead = null;
                $paymentHead = null;


                /*
            |--------------------------------------------------------------------------
            | Receiver Ledger
            |--------------------------------------------------------------------------
            |
            | 1 = Dealer
            | 2 = Employee
            | 3 = Vendor
            |
            |--------------------------------------------------------------------------
            */


                /*
            |--------------------------------------------------------------------------
            | Dealer
            |--------------------------------------------------------------------------
            | Dealer company-wise
            |--------------------------------------------------------------------------
            */
                if ((int) $ppInfo->paidType === 1) {

                    $receiverHead = AccountLedgerName::query()
                        ->where('partyId', $ppInfo->chartOfHeadId)
                        ->where('partyType', 'D')
                        ->where('company_id', $companyId)
                        ->where('is_active', true)
                        ->lockForUpdate()
                        ->first();
                }


                /*
            |--------------------------------------------------------------------------
            | Employee
            |--------------------------------------------------------------------------
            */ elseif ((int) $ppInfo->paidType === 2) {

                    $receiverHead = AccountLedgerName::query()
                        ->where('partyId', $ppInfo->chartOfHeadId)
                        ->where('partyType', 'E')
                        ->where('company_id', $companyId)
                        ->where('is_active', true)
                        ->lockForUpdate()
                        ->first();
                } elseif ((int) $ppInfo->paidType === 3) {

                    $receiverHead = AccountLedgerName::query()
                        ->where('partyId', $ppInfo->chartOfHeadId)
                        ->where('partyType', 'V')
                        ->where('is_active', true)
                        ->lockForUpdate()
                        ->first();
                }


                /*
            |--------------------------------------------------------------------------
            | Invalid Receiver Type
            |--------------------------------------------------------------------------
            */ else {

                    throw new \Exception(
                        'Invalid Payment Receiver Type: ' .
                            $ppInfo->paidType
                    );
                }


                /*
            |--------------------------------------------------------------------------
            | Payment / Bank Ledger
            |--------------------------------------------------------------------------
            | Bank company-wise
            |--------------------------------------------------------------------------
            */
                $paymentHead = AccountLedgerName::query()
                    ->where('partyId', $ppInfo->paymentType)
                    ->where('partyType', 'B')
                    ->where('company_id', $companyId)
                    ->where('is_active', true)
                    ->lockForUpdate()
                    ->first();


                /*
            |--------------------------------------------------------------------------
            | Receiver Validation
            |--------------------------------------------------------------------------
            */
                if (!$receiverHead) {

                    throw new \Exception(
                        'Payment receiver ledger head was not found.' .
                            ' PaidType: ' . $ppInfo->paidType .
                            ', Receiver Party ID: ' . $ppInfo->chartOfHeadId
                    );
                }


                /*
            |--------------------------------------------------------------------------
            | Payment Ledger Validation
            |--------------------------------------------------------------------------
            */
                if (!$paymentHead) {

                    throw new \Exception(
                        'Payment ledger head was not found.' .
                            ' Payment Type Party ID: ' .
                            $ppInfo->paymentType .
                            ', Company ID: ' .
                            $companyId
                    );
                }


                /*
            |--------------------------------------------------------------------------
            | Debit Receiver
            |--------------------------------------------------------------------------
            */
                $this->accountDebit->setDebitData(
                    chartOfHeadId: $receiverHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Payable approved debit entry',
                    debit: $amount
                );


                /*
            |--------------------------------------------------------------------------
            | Credit Bank / Cash
            |--------------------------------------------------------------------------
            */
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $paymentHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Payable approved credit entry',
                    credit: $amount
                );


                /*
            |--------------------------------------------------------------------------
            | Balance Update
            |--------------------------------------------------------------------------
            */

                $receiverHead->decrement(
                    'current_balance',
                    $amount
                );

                $paymentHead->decrement(
                    'current_balance',
                    $amount
                );


                /*
            |--------------------------------------------------------------------------
            | Approved By
            |--------------------------------------------------------------------------
            */
                $ppInfo->appBy = $currentUserId;
            }


            /*
        |--------------------------------------------------------------------------
        | Save
        |--------------------------------------------------------------------------
        */
            $ppInfo->save();

            DB::commit();


            return response()->json([
                'message' =>
                'Payment Payable Info status updated successfully.',

                'data' => [
                    'id' => $ppInfo->id,
                    'voucherNo' => $ppInfo->voucherNo,

                    'status' => $ppInfo->status,

                    'authBy' => $ppInfo->authBy,
                    'appBy' => $ppInfo->appBy,
                    'modifiedBy' => $ppInfo->modifiedBy,

                    'paidType' => $ppInfo->paidType,
                    'chartOfHeadId' => $ppInfo->chartOfHeadId,

                    'receiverLedgerId' =>
                    isset($receiverHead)
                        ? $receiverHead->id
                        : null,

                    'receiverLedgerName' =>
                    isset($receiverHead)
                        ? $receiverHead->name
                        : null,

                    'receiverPartyId' =>
                    isset($receiverHead)
                        ? $receiverHead->partyId
                        : null,

                    'paymentLedgerId' =>
                    isset($paymentHead)
                        ? $paymentHead->id
                        : null,

                    'paymentLedgerName' =>
                    isset($paymentHead)
                        ? $paymentHead->name
                        : null,
                ],
            ], 200);
        } catch (\Throwable $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating Payment Payable status.', 500);
        }
    }

    //
    public function multiStatus(Request $request)
    {
        $request->validate([
            'ids' => [
                'required',
                'array',
                'min:1',
            ],
            'ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:payment_payable_infos,id',
            ],
            'status' => [
                'required',
                'integer',
                'in:1,2,3',
            ],
        ]);

        DB::beginTransaction();

        try {

            /*
        |--------------------------------------------------------------------------
        | Basic Data
        |--------------------------------------------------------------------------
        */
            $ids = collect($request->ids)
                ->map(fn($id) => (int) $id)
                ->unique()
                ->sort()
                ->values();

            $newStatus = (int) $request->status;

            $currentUserId = (int) auth()->id();
            $currentUser = auth()->user();

            /*
        |--------------------------------------------------------------------------
        | Super Admin
        |--------------------------------------------------------------------------
        */
            $isSuperAdmin =
                (int) data_get($currentUser, 'isSuperAdmin', 0) === 1;

            // User ID 9 = special Super Admin
            $canAuthorizeAndApprove =
                $isSuperAdmin || $currentUserId === 9;


            /*
        |--------------------------------------------------------------------------
        | Lock All Selected Payment Payables
        |--------------------------------------------------------------------------
        */
            $ppInfos = PaymentPayableInfo::query()
                ->whereIn('id', $ids)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            /*
        |--------------------------------------------------------------------------
        | Ensure All IDs Exist
        |--------------------------------------------------------------------------
        */
            if ($ppInfos->count() !== $ids->count()) {

                $foundIds = $ppInfos
                    ->pluck('id')
                    ->map(fn($id) => (int) $id);

                $missingIds = $ids
                    ->diff($foundIds)
                    ->values();

                throw new \Exception(
                    'Some Payment Payable records were not found. Missing IDs: ' .
                        $missingIds->implode(', ')
                );
            }


            /*
        |--------------------------------------------------------------------------
        | Result Collection
        |--------------------------------------------------------------------------
        */
            $updatedRecords = [];


            /*
        |--------------------------------------------------------------------------
        | Process Selected Payment Payables
        |--------------------------------------------------------------------------
        */
            foreach ($ppInfos as $ppInfo) {

                /*
            |--------------------------------------------------------------------------
            | Already Approved Protection
            |--------------------------------------------------------------------------
            */
                if ((int) $ppInfo->status === 1) {

                    throw new \Exception(
                        'Voucher ' .
                            $ppInfo->voucherNo .
                            ' is already approved. Approved records cannot be changed.'
                    );
                }


                /*
            |--------------------------------------------------------------------------
            | Must be Authorized before Approved
            |--------------------------------------------------------------------------
            */
                if (
                    $newStatus === 1 &&
                    (int) $ppInfo->status !== 3
                ) {

                    throw new \Exception(
                        'Voucher ' .
                            $ppInfo->voucherNo .
                            ' must be authorized before approval.'
                    );
                }


                /*
            |--------------------------------------------------------------------------
            | Same Authorizer Cannot Approve
            |--------------------------------------------------------------------------
            */
                if (
                    !$canAuthorizeAndApprove &&
                    $newStatus === 1 &&
                    !empty($ppInfo->authBy) &&
                    (int) $ppInfo->authBy === $currentUserId
                ) {

                    throw new \Exception(
                        'Voucher ' .
                            $ppInfo->voucherNo .
                            ': the user who authorized this Payment Payable cannot approve it.'
                    );
                }


                /*
            |--------------------------------------------------------------------------
            | Status Update
            |--------------------------------------------------------------------------
            */
                $ppInfo->status = $newStatus;
                $ppInfo->modifiedBy = $currentUserId;


                /*
            |--------------------------------------------------------------------------
            | Authorized
            |--------------------------------------------------------------------------
            | status = 3
            |--------------------------------------------------------------------------
            */
                if ($newStatus === 3) {

                    $ppInfo->authBy = $currentUserId;
                }


                /*
            |--------------------------------------------------------------------------
            | Approved
            |--------------------------------------------------------------------------
            | status = 1
            |--------------------------------------------------------------------------
            */
                $receiverHead = null;
                $paymentHead = null;

                if ($newStatus === 1) {

                    $voucherNo = $ppInfo->voucherNo;
                    $voucherType = 'PaymentPayable';
                    $voucherDate = $ppInfo->paidDate;
                    $companyId = (int) $ppInfo->companyId;
                    $amount = (float) $ppInfo->amount;


                    /*
                |--------------------------------------------------------------------------
                | Receiver Ledger
                |--------------------------------------------------------------------------
                |
                | paidType:
                | 1 = Dealer
                | 2 = Employee
                | 3 = Vendor
                |
                |--------------------------------------------------------------------------
                */


                    /*
                |--------------------------------------------------------------------------
                | Dealer
                |--------------------------------------------------------------------------
                | Dealer company-wise
                |--------------------------------------------------------------------------
                */
                    if ((int) $ppInfo->paidType === 1) {

                        $receiverHead = AccountLedgerName::query()
                            ->where(
                                'partyId',
                                $ppInfo->chartOfHeadId
                            )
                            ->where(
                                'partyType',
                                'D'
                            )
                            ->where(
                                'company_id',
                                $companyId
                            )
                            ->where(
                                'is_active',
                                true
                            )
                            ->lockForUpdate()
                            ->first();
                    }


                    /*
                |--------------------------------------------------------------------------
                | Employee
                |--------------------------------------------------------------------------
                */ elseif ((int) $ppInfo->paidType === 2) {

                        $receiverHead = AccountLedgerName::query()
                            ->where(
                                'partyId',
                                $ppInfo->chartOfHeadId
                            )
                            ->where(
                                'partyType',
                                'E'
                            )
                            ->where(
                                'company_id',
                                $companyId
                            )
                            ->where(
                                'is_active',
                                true
                            )
                            ->lockForUpdate()
                            ->first();
                    }


                    /*
                |--------------------------------------------------------------------------
                | Vendor
                |--------------------------------------------------------------------------
                */ elseif ((int) $ppInfo->paidType === 3) {

                        $receiverHead = AccountLedgerName::query()
                            ->where(
                                'partyId',
                                $ppInfo->chartOfHeadId
                            )
                            ->where(
                                'partyType',
                                'V'
                            )
                            ->where(
                                'is_active',
                                true
                            )
                            ->lockForUpdate()
                            ->first();
                    }


                    /*
                |--------------------------------------------------------------------------
                | Invalid Receiver Type
                |--------------------------------------------------------------------------
                */ else {

                        throw new \Exception(
                            'Voucher ' .
                                $ppInfo->voucherNo .
                                ': Invalid Payment Receiver Type: ' .
                                $ppInfo->paidType
                        );
                    }


                    /*
                |--------------------------------------------------------------------------
                | Payment / Bank Ledger
                |--------------------------------------------------------------------------
                | Bank company-wise
                |--------------------------------------------------------------------------
                */
                    $paymentHead = AccountLedgerName::query()
                        ->where(
                            'partyId',
                            $ppInfo->paymentType
                        )
                        ->where(
                            'partyType',
                            'B'
                        )
                        ->where(
                            'company_id',
                            $companyId
                        )
                        ->where(
                            'is_active',
                            true
                        )
                        ->lockForUpdate()
                        ->first();


                    /*
                |--------------------------------------------------------------------------
                | Receiver Validation
                |--------------------------------------------------------------------------
                */
                    if (!$receiverHead) {

                        throw new \Exception(
                            'Voucher ' .
                                $ppInfo->voucherNo .
                                ': Payment receiver ledger head was not found.' .
                                ' PaidType: ' .
                                $ppInfo->paidType .
                                ', Receiver Party ID: ' .
                                $ppInfo->chartOfHeadId
                        );
                    }


                    /*
                |--------------------------------------------------------------------------
                | Payment Ledger Validation
                |--------------------------------------------------------------------------
                */
                    if (!$paymentHead) {

                        throw new \Exception(
                            'Voucher ' .
                                $ppInfo->voucherNo .
                                ': Payment ledger head was not found.' .
                                ' Payment Type Party ID: ' .
                                $ppInfo->paymentType .
                                ', Company ID: ' .
                                $companyId
                        );
                    }


                    /*
                |--------------------------------------------------------------------------
                | Debit Receiver
                |--------------------------------------------------------------------------
                */
                    $this->accountDebit->setDebitData(
                        chartOfHeadId: $receiverHead->id,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: 'Payment Payable approved debit entry',
                        debit: $amount
                    );


                    /*
                |--------------------------------------------------------------------------
                | Credit Bank / Cash
                |--------------------------------------------------------------------------
                */
                    $this->accountCredit->setCreditData(
                        chartOfHeadId: $paymentHead->id,
                        companyId: $companyId,
                        voucherNo: $voucherNo,
                        voucherType: $voucherType,
                        voucherDate: $voucherDate,
                        note: 'Payment Payable approved credit entry',
                        credit: $amount
                    );


                    /*
                |--------------------------------------------------------------------------
                | Balance Update
                |--------------------------------------------------------------------------
                */
                    $receiverHead->decrement(
                        'current_balance',
                        $amount
                    );

                    $paymentHead->decrement(
                        'current_balance',
                        $amount
                    );


                    /*
                |--------------------------------------------------------------------------
                | Approved By
                |--------------------------------------------------------------------------
                */
                    $ppInfo->appBy = $currentUserId;
                }


                /*
            |--------------------------------------------------------------------------
            | Save Individual Payment Payable
            |--------------------------------------------------------------------------
            */
                $ppInfo->save();


                /*
            |--------------------------------------------------------------------------
            | Add To Response
            |--------------------------------------------------------------------------
            */
                $updatedRecords[] = [
                    'id' => $ppInfo->id,

                    'voucherNo' =>
                    $ppInfo->voucherNo,

                    'status' =>
                    $ppInfo->status,

                    'authBy' =>
                    $ppInfo->authBy,

                    'appBy' =>
                    $ppInfo->appBy,

                    'modifiedBy' =>
                    $ppInfo->modifiedBy,

                    'paidType' =>
                    $ppInfo->paidType,

                    'chartOfHeadId' =>
                    $ppInfo->chartOfHeadId,

                    'receiverLedgerId' =>
                    $receiverHead
                        ? $receiverHead->id
                        : null,

                    'receiverLedgerName' =>
                    $receiverHead
                        ? $receiverHead->name
                        : null,

                    'receiverPartyId' =>
                    $receiverHead
                        ? $receiverHead->partyId
                        : null,

                    'paymentLedgerId' =>
                    $paymentHead
                        ? $paymentHead->id
                        : null,

                    'paymentLedgerName' =>
                    $paymentHead
                        ? $paymentHead->name
                        : null,
                ];
            }


            /*
        |--------------------------------------------------------------------------
        | Commit All
        |--------------------------------------------------------------------------
        */
            DB::commit();


            /*
        |--------------------------------------------------------------------------
        | Status Name
        |--------------------------------------------------------------------------
        */
            $statusName = match ($newStatus) {
                1 => 'Approved',
                2 => 'Rejected',
                3 => 'Authorized',
                default => 'Unknown',
            };


            return response()->json([
                'message' =>
                $ppInfos->count() .
                    ' Payment Payable record(s) ' .
                    $statusName .
                    ' successfully.',

                'data' => [
                    'status' => $newStatus,
                    'statusName' => $statusName,
                    'totalUpdated' =>
                    count($updatedRecords),

                    'records' =>
                    $updatedRecords,
                ],
            ], 200);
        } catch (\Throwable $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating multiple Payment Payable statuses.', 500);
        }
    }
    //


    public function autoGeneratePayVouNo()
    {
        try {
            $latestId = PaymentPayableInfo::max('id');
            $nextId = $latestId ? $latestId + 1 : 1;
            $newVouNo = 'PPI' . date('y') . date('m') . str_pad($nextId, 4, '0', STR_PAD_LEFT);

            return response()->json(['voucherNo' => $newVouNo], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to generate PPI ID: ', 500);
        }
    }

    public function delete(Request $request, $id)
    {
        $pp_info = PaymentPayableInfo::with('invoiceWisePaymentPayable')->find($id);

        if (!$pp_info) {
            return response()->json(['message' => 'Payment Payable Info not found'], 404);
        }
        DB::beginTransaction();
        try {
            $pp_info->deletedBy = auth()->user()->id;
            $pp_info->invoiceWisePaymentPayable->delete();
            $pp_info->save();
            $pp_info->delete();
            DB::commit();
            return response()->json(['message' => 'Payment Payable Info deleted successfully'], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    //
    public function getLast10ByPayAndHead00Old(Request $request)
    {
        $paymentFor    = $request->query('paymentFor');
        $chartOfHeadId = $request->query('chartOfHeadId');
        $companyId     = $request->query('companyId'); // optional

        if (!$paymentFor || !$chartOfHeadId) {
            return response()->json([
                'message' => 'paymentFor and chartOfHeadId are required'
            ], 422);
        }

        $q = DB::table('view_payment_payable_infos')
            ->whereNull('deleted_at')
            ->where('paymentFor', (int)$paymentFor)
            ->where('chartOfHeadId', (int)$chartOfHeadId)
            //  only pending + approved
            ->whereIn('status', [0, 1]);

        if ($companyId) {
            $q->where('companyId', (int)$companyId);
        }

        $rows = $q->select([
            'id',
            'voucherNo',
            'paidDate',
            'amount',
            'paymentMode',
            'paymentType',

            'bankname',
            'shortname',

            'checkNo',
            'checkDate',
            'trxId',
            'ref',
            'status',
            'chartOfHeadId',
            'chartofheadname',
            'paymentFor',
            'paymentforname',
            'createdbyname',
            'appbyname',
            'created_at',
        ])
            ->orderBy('paidDate', 'desc')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        return response()->json(['data' => $rows], 200);
    }

    public function getLast10ByPayAndHead(
        Request $request,
        ScmVendorLookupService $scmVendorLookupService
    ) {
        $paymentFor    = $request->query('paymentFor');
        $chartOfHeadId = $request->query('chartOfHeadId');
        $companyId     = $request->query('companyId');

        if (!$paymentFor || !$chartOfHeadId) {
            return response()->json([
                'message' => 'paymentFor and chartOfHeadId are required'
            ], 422);
        }

        $q = DB::table('view_payment_payable_infos')
            ->whereNull('deleted_at')
            ->where('paymentFor', (int) $paymentFor)
            ->where('chartOfHeadId', (int) $chartOfHeadId)
            ->whereIn('status', [0, 1]);

        if ($companyId) {
            $q->where('companyId', (int) $companyId);
        }

        $rows = $q->select([
            'id',
            'voucherNo',
            'paidType',
            'paidDate',
            'amount',
            'paymentMode',
            'paymentType',

            'bankname',
            'shortname',

            'checkNo',
            'checkDate',
            'trxId',
            'ref',
            'status',

            'chartOfHeadId',
            'chartofheadname',

            'paymentFor',
            'paymentforname',

            'createdbyname',
            'appbyname',
            'created_at',
        ])
            ->orderBy('paidDate', 'desc')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        $vendorMap = $scmVendorLookupService->getVendorMap();

        $rows = $rows->map(function ($item) use ($vendorMap) {

            if ((int) $item->paidType === 3) {

                $vendor = $vendorMap->get(
                    (string) $item->chartOfHeadId
                );

                if ($vendor) {

                    $item->chartofheadname =
                        $vendor['legal_name']
                        ?? $vendor['display_name']
                        ?? null;

                    $item->payeeName =
                        $vendor['legal_name']
                        ?? $vendor['display_name']
                        ?? null;

                    $item->payeeCode =
                        $vendor['vendor_code']
                        ?? null;

                    $item->payeePhone =
                        $vendor['phone']
                        ?? null;
                }
            }

            return $item;
        });

        return response()->json([
            'data' => $rows
        ], 200);
    }

    //
    private function attachPayeeInfo($item, $vendorMap)
    {
        /*
        * paidType:
        * 1 = Dealer
        * 2 = Employee
        * 3 = Vendor
        */

        if ((int) $item->paidType === 3) {

            $vendorId = $item->chartOfHeadId;

            $vendor = $vendorMap->get((string) $vendorId);

            if ($vendor) {
                $item->payeeName =
                    $vendor['legal_name']
                    ?? $vendor['display_name']
                    ?? null;

                $item->payeeCode =
                    $vendor['vendor_code']
                    ?? null;

                $item->payeePhone =
                    $vendor['phone']
                    ?? null;


                $item->chartofheadname =
                    $vendor['legal_name']
                    ?? $vendor['display_name']
                    ?? null;
            } else {
                $item->payeeName = null;
                $item->payeeCode = null;
                $item->payeePhone = null;
                $item->chartofheadname = null;
            }
        }

        return $item;
    }

    ////
    public function getVendorLedgers()
    {
        $vendorLedgers = AccountLedgerName::query()
            ->where('partyType', 'V')
            ->where('is_active', true)
            ->whereNotNull('partyId')
            ->select([
                'id',
                'name',
                'code',
                'partyId',
                'partyType',
                'company_id',
                'current_balance',
            ])
            ->orderBy('name', 'asc')
            ->get();

        return response()->json([
            'message' => 'Vendor ledger list loaded successfully.',
            'data' => $vendorLedgers,
        ], 200);
    }
}
