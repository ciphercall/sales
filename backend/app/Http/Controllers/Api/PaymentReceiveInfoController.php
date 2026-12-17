<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PaymentReceiveFormUpdateRequest;
use App\Http\Requests\PaymentReceiveInfoRequest;
use App\Http\Resources\PaymentReceiveInfoResource;
use App\Models\AccountLedgerName;
use App\Models\ChicksSales;
use App\Models\InvoiceWisePaymentReceive;
use App\Models\PaymentReceiveInfo;
use App\Models\SalesOrder;
use App\Services\AccountsCreditService;
use App\Services\AccountsDebitService;
use App\Services\InvoiceWisePaymentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\FeedOrder;
use App\Models\LbOrder;
use App\Models\FeedOrderDetails;
use App\Services\CacheService;
use Illuminate\Support\Facades\Log;

class PaymentReceiveInfoController extends Controller
{
    private $accountDebit;
    private $accountCredit;
    protected $invoiceWisePayment;
    protected $cacheService;
    public function __construct(AccountsDebitService $accountDebit, AccountsCreditService $accountCredit, InvoiceWisePaymentService $invoiceWisePayment, CacheService $cacheService)
    {
        $this->accountDebit = $accountDebit;
        $this->accountCredit = $accountCredit;
        $this->invoiceWisePayment = $invoiceWisePayment;
        $this->cacheService = $cacheService;
    }
    public function indexOld(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $voucherNo = $request->voucherNo ?? null;
        $chartOfHeadId = $request->chartOfHeadId ?? null;
        $companyId = $request->companyId ?? null;
        $paymentFor = $request->paymentFor ?? null;
        // $bankId = $request->bankId ?? null;
        $paymentType = $request->paymentType ?? null;
        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);
        $status = $request->status ?? null;
        $query = PaymentReceiveInfo::query();

        // Filter by voucherNo
        if ($voucherNo) {
            $query->where('voucherNo', 'LIKE', '%' . $voucherNo . '%');
        }

        // Filter by chartOfHeadId
        if ($chartOfHeadId) {
            $query->where('chartOfHeadId', operator: $chartOfHeadId);
        }

        // Filter by companyId
        if ($companyId) {
            $query->where('companyId', operator: $companyId);
        }

        // Filter by paymentFor
        if ($paymentFor) {
            $query->orWhere('paymentFor', operator: $paymentFor);
        }

        // Filter by paymentType
        if ($paymentType) {
            $query->orWhere('paymentType', operator: $paymentType);
        }

        //filter recDate
        if ($startDate && $endDate) {
            $query->whereBetween('recDate', [$startDate, $endDate]);
        }

        // Filter by status
        if (!is_null($status)) {  // Ensure status can be 0
            $query->where('status', $status);
        }

        // Fetch pr_infos with eager loading of related data
        //$pr_infos = $query->latest()->get();
        $pr_infos = $query->with(['company', 'dealer', 'employee', 'bank', 'pFor', 'invoicePaymentReceivesList.saleInvoice'])->latest()->get();

        // Check if any pr_infos found
        if ($pr_infos->isEmpty()) {
            return response()->json(['message' => 'No Payment Receive Info found', 'data' => []], 200);
        }

        // Use the PaymentReceiveInfoResource to transform the data
        $transformedPaymentReceives = PaymentReceiveInfoResource::collection($pr_infos);

        // Return Payment receive transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedPaymentReceives
        ], 200);
    }

    public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $voucherNo       = $request->voucherNo;
        $chartOfHeadId   = $request->chartOfHeadId;
        $companyId       = $request->companyId;
        $paymentFor      = $request->paymentFor;
        $paymentType     = $request->paymentType;
        $amount          = $request->amount;
        $startDate       = $request->input('startDate', $oneYearAgo);
        $endDate         = $request->input('endDate', $today);
        $status          = $request->status;
        $limit           = $request->input('limit', 100); // Default 100

        $query = PaymentReceiveInfo::query();

        // Filter by voucherNo
        if ($voucherNo) {
            $query->where('voucherNo', 'LIKE', '%' . $voucherNo . '%');
        }

        // Filter by chartOfHeadId
        if ($chartOfHeadId) {
            $query->where('chartOfHeadId', operator: $chartOfHeadId);
        }

        // Filter by companyId
        if ($companyId) {
            $query->where('companyId', operator: $companyId);
        }

        // Filter by paymentFor
        if ($paymentFor) {
            $query->where('paymentFor', operator: $paymentFor);
        }

        // Filter by paymentType
        if ($paymentType) {
            $query->where('paymentType', operator: $paymentType);
        }

        // Filter by amount
        if ($amount) {
            $query->where('amount', operator: $amount);
        }

        //filter recDate
        if ($startDate && $endDate) {
            $query->whereBetween('recDate', [$startDate, $endDate]);
        }

        // Filter by status
        if (!is_null($status)) {  // Ensure status can be 0
            $query->where('status', $status);
        }

        // Fetch pr_infos with eager loading of related data
        //$pr_infos = $query->latest()->get();
        $pr_infos = $query->with(['company', 'dealer', 'employee', 'bank', 'pFor', 'invoicePaymentReceivesList.saleInvoice'])->latest()->paginate($limit);

        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => PaymentReceiveInfoResource::collection($pr_infos),
            'meta' => [
                'current_page' => $pr_infos->currentPage(),
                'last_page' => $pr_infos->lastPage(),
                'per_page' => $pr_infos->perPage(),
                'total' => $pr_infos->total(),
            ]
        ], 200);
    }


    
public function dealerPaymentStatusSummary(Request $request, $dealerId)
{
    $request->merge(['dealerId' => $dealerId]);

    $validated = $request->validate([
        'dealerId' => ['required', 'integer', 'min:1'],
    ]);

    $dealerId = (int) $validated['dealerId'];

    // Feed payment only
    // recType = 1      => Dealer
    // companyId = 2    => Demo Feed
    // paymentFor = 1   => Feed
    // chartOfHeadId    => Dealer ID

    $summary = PaymentReceiveInfo::query()
        ->where('recType', 1)
        ->where('chartOfHeadId', $dealerId)
        ->where('companyId', 2)
        ->where('paymentFor', 1)
        ->whereIn('status', [0, 3])
        ->selectRaw("
            COALESCE(
                SUM(CASE
                    WHEN status = 0 THEN amount
                    ELSE 0
                END), 0
            ) AS pending_amount,

            COALESCE(
                SUM(CASE
                    WHEN status = 3 THEN amount
                    ELSE 0
                END), 0
            ) AS authorized_amount,

            COUNT(*) FILTER (
                WHERE status = 0
            ) AS pending_count,

            COUNT(*) FILTER (
                WHERE status = 3
            ) AS authorized_count
        ")
        ->first();

    return response()->json([
        'success' => true,
        'message' => 'Dealer payment summary fetched successfully',
        'data' => [
            'dealerId' => $dealerId,
            'pendingAmount' => (float) ($summary->pending_amount ?? 0),
            'authorizedAmount' => (float) ($summary->authorized_amount ?? 0),
            'pendingCount' => (int) ($summary->pending_count ?? 0),
            'authorizedCount' => (int) ($summary->authorized_count ?? 0),
        ],
    ], 200);
}


    public function store(PaymentReceiveInfoRequest $request)
    {
        $dataArray = [];
        DB::beginTransaction();
        try {
            foreach ($request->payments as $key => $singlePayment) {
                $pr_infos = new PaymentReceiveInfo();
                $pr_infos->voucherNo = $singlePayment['voucherNo'] ?? null;
                $pr_infos->companyId = $singlePayment['companyId'];
                $pr_infos->recType = $singlePayment['recType'];
                $pr_infos->chartOfHeadId = $singlePayment['receiverId'];
                $pr_infos->amount = $singlePayment['amount'];
                $pr_infos->recDate = $singlePayment['recDate'];
                $pr_infos->paymentType = $singlePayment['paymentType'];
                $pr_infos->paymentMode = $singlePayment['paymentMode'];
                $pr_infos->paymentFor = $singlePayment['paymentFor'];
                $pr_infos->note = $singlePayment['note'];
                $pr_infos->invoiceType = $singlePayment['invoiceType'];
                $pr_infos->checkNo = $singlePayment['checkNo'];
                $pr_infos->checkDate = $singlePayment['checkDate'];
                $pr_infos->trxId = $singlePayment['trxId'];
                $pr_infos->ref = $singlePayment['ref'];
                // $pr_infos->paymentConcern = $singlePayment['paymentConcern'] ?? null;
                $pr_infos->paymentConcern = $singlePayment['paymentConcern'] ?? auth()->user()->employeeId ?? null;
                // Tally
                $pr_infos->tallySessionId = $singlePayment['tallySessionId'] ?? null;
                $pr_infos->isTallyPosting = $singlePayment['isTallyPosting'] ?? false;

                $pr_infos->createdBy = auth()->user()->id;
                $pr_infos->save();
                $paidAmount = $singlePayment['amount'];
                $paymentReceiveId = $pr_infos->id;
                if (isset($singlePayment['sale_order']) && is_array($singlePayment['sale_order']) && count($singlePayment['sale_order']) > 0) {
                    foreach ($singlePayment['sale_order'] as $detail) {
                        $saleId = $detail['id'] ?? null;
                        $dueAmount = $detail['dueAmount'] ?? 0;
                        $tAmount = $detail['totalAmount'] ?? 0;
                        // $dueAmount = $tAmount - $paidAmount;

                        if ($saleId) {
                            $dbDetail = new InvoiceWisePaymentReceive();
                            $dbDetail->paymentReceiveId = $paymentReceiveId;
                            $dbDetail->saleInvoiceId = $saleId;
                            $dbDetail->dueAmount = $dueAmount;
                            $dbDetail->paidAmount = min($paidAmount, $dueAmount);
                            $dbDetail->paidDate = $pr_infos->recDate;
                            $dbDetail->dealerId = $detail['dealerId'] ?? null;
                            $dbDetail->voucherNumber = $detail['voucherNumber'] ?? null;
                            $dbDetail->invoiceDate = $detail['invoiceDate'] ?? null;

                            $dbDetail->save();

                            $paidAmount -= $dueAmount;
                            if ($paidAmount <= 0) {
                                break;
                            }
                        } else {
                            // \Log::warning('Missing sale ID in sale order detail:', $detail);
                        }
                    }
                } else {
                    // \Log::warning('Sale order is missing or invalid for payment index ' . $key);
                }
                $dataArray[] = new PaymentReceiveInfoResource($pr_infos);
            }
            DB::commit();
            return response()->json([
                'message' => 'Payment Receive Info created successfully',
                'data' => $dataArray,
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $pr_info = PaymentReceiveInfo::with('invoicePaymentReceivesList')->find($id);

        if (!$pr_info) {
            return response()->json(['message' => 'Payment Receive Info not found'], 404);
        }
        return new PaymentReceiveInfoResource($pr_info);
    }


    public function update(PaymentReceiveFormUpdateRequest $request, $id)
    {
        DB::beginTransaction();
        try {
            $pr_infos = PaymentReceiveInfo::find($id);
            if (!$pr_infos) {
                return $this->sendError('Payment Receive Info not found.');
            }

            // Check if the status is 'Approved' (integer value 1)
            if ($pr_infos->status === 1) {
                return response()->json([
                    'message' => 'Updates are not allowed. Payment Receive Info is already approved.'
                ], 403);
            }


            $pr_infos->voucherNo = $request->voucherNo;
            $pr_infos->companyId = $request->companyId;
            $pr_infos->recType = $request->recType;
            $pr_infos->chartOfHeadId = $request->receiverId;
            $pr_infos->amount = $request->amount;
            $pr_infos->recDate = $request->recDate;
            $pr_infos->paymentType = $request->paymentType;
            $pr_infos->paymentMode = $request->paymentMode;
            $pr_infos->paymentFor = $request->paymentFor;
            $pr_infos->note = $request->note;
            $pr_infos->invoiceType = $request->invoiceType;
            $pr_infos->checkNo = $request->checkNo;
            $pr_infos->checkDate = $request->checkDate;
            $pr_infos->trxId = $request->trxId;
            $pr_infos->ref = $request->ref;
            $pr_infos->paymentConcern = $request->paymentConcern;
            // Tally
            $pr_infos->tallySessionId = $request->tallySessionId;
            $pr_infos->isTallyPosting = $request->boolean('isTallyPosting');
            $pr_infos->modifiedBy = auth()->user()->id;

            $pr_infos->save();
            $paidAmount = $request->amount;
            InvoiceWisePaymentReceive::where('paymentReceiveId', $id)->delete();
            if (isset($request->sale_order) && count($request->sale_order) > 0 && $request->invoiceType == 1) {
                foreach ($request->sale_order as $detail) {
                    $saleId = $detail['id'] ?? null;
                    $dueAmount = $detail['dueAmount'] ?? 0;
                    $tAmount = $detail['totalAmount'] ?? 0;

                    if ($saleId) {
                        $dbDetail = new InvoiceWisePaymentReceive();
                        $dbDetail->paymentReceiveId = $id;
                        $dbDetail->saleInvoiceId = $saleId;
                        $dbDetail->dueAmount = $dueAmount;
                        $dbDetail->paidAmount = min($paidAmount, $dueAmount);
                        $dbDetail->paidDate = $pr_infos->recDate;

                        $dbDetail->dealerId = $detail['dealerId'] ?? null;
                        $dbDetail->voucherNumber = $detail['voucherNumber'] ?? null;
                        $dbDetail->invoiceDate = $detail['invoiceDate'] ?? null;


                        $dbDetail->save();

                        $paidAmount -= $dueAmount;
                        if ($paidAmount <= 0) {
                            break;
                        }
                    } else {
                        // \Log::warning('Missing sale ID in sale order detail:', $detail);
                    }
                }
            }

            DB::commit();
            return response()->json([
                'message' => 'Payment Receive Updated successfully',
                'data' => new PaymentReceiveInfoResource($pr_infos),
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function destroy($id)
    {
        $pr_infos = PaymentReceiveInfo::find($id);
        if (!$pr_infos) {
            return response()->json(['message' => 'Payment Receive not found'], 404);
        }

        $pr_infos->delete();
        return response()->json([
            'message' => 'Payment Receive deleted successfully',
        ], 200);
    }


    public function updateStatus000(Request $request, $id)
    {
        DB::beginTransaction();
        try {
            $pr_infos = PaymentReceiveInfo::with(
                'invoicePaymentReceivesList',
                'invoicePaymentReceivesList.saleInvoice'
            )->find($id);

            if (!$pr_infos) {
                return response()->json(['message' => 'Payment Receive not found'], 404);
            }

            // 🚫 Block if already approved
            if ($pr_infos->status == 'approved' || $pr_infos->status == 1) {
                return response()->json([
                    'message' => 'Status change is not allowed for already approved records.'
                ], 403);
            }

            $pr_infos->status = $request->status;

            if ($request->status == 1) {
                // ===== Voucher Info =====
                $voucherNo   = $pr_infos->voucherNo;
                $voucherType = 'PaymentReceive';
                $voucherDate = $pr_infos->recDate;
                $companyId   = $pr_infos->companyId;

                // ===== Ledger Heads =====
                if ($pr_infos->recType == 1) {
                    $dealerHead  = AccountLedgerName::where([
                        'partyId'   => $pr_infos->chartOfHeadId,
                        'partyType' => 'D'
                    ])->first();

                    $paymentHead = AccountLedgerName::where([
                        'partyId'   => $pr_infos->paymentType,
                        'partyType' => 'B'
                    ])->first();
                }

                // ===== Ledger Entries =====
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Receive approved credit entry',
                    credit: $pr_infos->amount,
                    trCategory: $pr_infos->paymentFor
                );

                $this->accountDebit->setDebitData(
                    chartOfHeadId: $paymentHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Receive approved debit entry',
                    debit: $pr_infos->amount,
                    trCategory: $pr_infos->paymentFor
                );

                // ===== Ledger Balance Update =====
                if ((int)$pr_infos->paymentFor === 2) {
                    // 🔹 Chicks Payment: update chicks balance
                    $dealerHead->decrement('chicksCurrentBalance', $pr_infos->amount);
                    $paymentHead->increment('current_balance', $pr_infos->amount);
                } else {
                    // 🔹 Default: feed/sales
                    $dealerHead->decrement('current_balance', $pr_infos->amount);
                    $paymentHead->increment('current_balance', $pr_infos->amount);
                }
            }

            // ===== Invoice Payment Allocation =====
            if ($pr_infos->paymentFor != 14) {
                if ($pr_infos->invoicePaymentReceivesList && count($pr_infos->invoicePaymentReceivesList) > 0) {
                    foreach ($pr_infos->invoicePaymentReceivesList as $invoicePaymentReceive) {
                        $saleInvoice = $invoicePaymentReceive->saleInvoice;
                        $newDueAmount = $saleInvoice->dueAmount - $invoicePaymentReceive->paidAmount;
                        $paymentStatus = $newDueAmount == 0 ? 'Paid' : 'Partial';

                        $saleInvoice->update([
                            'dueAmount'     => $newDueAmount,
                            'paymentStatus' => $paymentStatus
                        ]);
                    }
                } else {
                    // 🔀 Choose model based on paymentFor
                    if ($pr_infos->paymentFor == 5) {
                        $orderModel = SalesOrder::class;
                    } elseif ($pr_infos->paymentFor == 1 && $pr_infos->companyId == 2) {
                        $orderModel = FeedOrder::class;
                    } elseif ($pr_infos->paymentFor == 7 && $pr_infos->companyId == 8) {
                        $orderModel = FeedOrder::class;
                    } elseif ($pr_infos->paymentFor == 2 && $pr_infos->companyId == 3) {
                        $orderModel = ChicksSales::class;
                    } elseif ($pr_infos->paymentFor == 3 && $pr_infos->companyId == 3) {
                        $orderModel = LbOrder::class;
                    } elseif ($pr_infos->paymentFor == 3 && $pr_infos->companyId == 7) {
                        $orderModel = LbOrder::class;
                    } elseif ($pr_infos->paymentFor == 4 && $pr_infos->companyId == 3) {
                        $orderModel = LbOrder::class;
                    } elseif ($pr_infos->paymentFor == 4 && $pr_infos->companyId == 7) {
                        $orderModel = LbOrder::class;
                    } else {
                        throw new \Exception('Unsupported paymentFor or companyId combination.');
                    }

                    $sales_orders = $orderModel::where('companyId', $pr_infos->companyId)
                        ->where('dealerId', $pr_infos->chartOfHeadId)
                        ->where('dueAmount', '>', 0)
                        ->whereIn('status', ['approved', 'delivered']) // ✅ approved + delivered
                        ->where(function ($q) {
                            $q->whereNull('paymentStatus')
                                ->orWhere('paymentStatus', '!=', 'Paid');
                        })
                        ->orderBy('invoiceDate', 'asc')
                        ->get();

                    $totalAmount = $pr_infos->amount;
                    $lastTotal   = $totalAmount;

                    foreach ($sales_orders as $sales_order) {
                        if ($lastTotal <= 0) break;

                        $dueAmount   = $sales_order->dueAmount;
                        $totalAmount = $totalAmount - $dueAmount;

                        if ($totalAmount >= 0) {
                            $sales_order->update([
                                'dueAmount'     => 0,
                                'paymentStatus' => 'Paid'
                            ]);
                            $invoiceStatus    = 'Paid';
                            $invoiceNote      = 'Paid in full';
                            $paidAmount       = $dueAmount;
                            $invoicedueAmount = 0;
                            $lastTotal        = $totalAmount;
                        } else {
                            $sales_order->update([
                                'dueAmount'     => $dueAmount - $lastTotal,
                                'paymentStatus' => 'Partial'
                            ]);
                            $invoiceStatus    = 'Partial';
                            $invoiceNote      = 'Partially paid';
                            $paidAmount       = $lastTotal;
                            $invoicedueAmount = $dueAmount - $lastTotal;
                            $lastTotal        = -1;
                        }

                        $this->invoiceWisePayment->setPaymentInvoice(
                            paymentReceiveId: $pr_infos->id,
                            saleInvoiceId: $sales_order->id,
                            dueAmount: $invoicedueAmount,
                            paidAmount: $paidAmount,
                            paidDate: $voucherDate,
                            note: $invoiceNote,
                            status: $invoiceStatus,
                            invoiceType: $pr_infos->paymentFor,
                            dealerId: $sales_order->dealerId ?? null,
                            voucherNumber: $sales_order->voucherNumber ?? $pr_infos->voucherNo,
                            invoiceDate: $sales_order->invoiceDate ?? null,
                        );
                    }
                }
            }

            // ===== Final Save =====
            $pr_infos->appBy = auth()->id();
            $pr_infos->save();

            DB::commit();
            return response()->json([
                'message' => 'Payment Receive Status changed successfully',
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function updateStatus002(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            $pr_infos = PaymentReceiveInfo::with(
                'invoicePaymentReceivesList',
                'invoicePaymentReceivesList.saleInvoice'
            )->find($id);

            if (!$pr_infos) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Payment Receive not found'
                ], 404);
            }

            $newStatus     = (int) $request->status;
            $currentUserId = (int) auth()->id();
            $currentUser   = auth()->user();

            $isSuperAdmin = (int) data_get(
                $currentUser,
                'isSuperAdmin',
                0
            ) === 1;

            $canAuthorizeAndApprove =
                $isSuperAdmin
                || $currentUserId === 9;

            // 🚫 Block if already approved
            if ($pr_infos->status == 'approved' || $pr_infos->status == 1) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Status change is not allowed for already approved records.'
                ], 403);
            }

            /*
           |--------------------------------------------------------------------------
           | Authorized before Approved
           |--------------------------------------------------------------------------
           */
            if (
                $newStatus === 1
                && $pr_infos->status != 3
                && $pr_infos->status != 'authorized'
            ) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Payment Receive must be authorized before approval.'
                ], 403);
            }

            /*
           |--------------------------------------------------------------------------
           | Same user cannot Authorize and Approve
            | Super Admin can do both
           |--------------------------------------------------------------------------
           */
            if (
                // !$isSuperAdmin
                !$canAuthorizeAndApprove
                && $newStatus === 1
                && $pr_infos->authBy !== null
                && (int) $pr_infos->authBy === $currentUserId
            ) {
                DB::rollBack();

                return response()->json([
                    'message' => 'The user who authorized this Payment Receive cannot approve it.'
                ], 403);
            }

            $pr_infos->status = $request->status;

            /*
           |--------------------------------------------------------------------------
           | Authorized
           |--------------------------------------------------------------------------
           */
            if ($newStatus === 3) {
                $pr_infos->authBy = $currentUserId;
            }

            /*
           |--------------------------------------------------------------------------
           | Approved
           |--------------------------------------------------------------------------
           */
            if ($newStatus === 1) {
                // ===== Voucher Info =====
                $voucherNo   = $pr_infos->voucherNo;
                $voucherType = 'PaymentReceive';
                $voucherDate = $pr_infos->recDate;
                $companyId   = $pr_infos->companyId;

                // ===== Ledger Heads =====
                $dealerHead  = null;
                $paymentHead = null;

                if ($pr_infos->recType == 1) {
                    $dealerHead = AccountLedgerName::where([
                        'partyId'   => $pr_infos->chartOfHeadId,
                        'partyType' => 'D'
                    ])->first();

                    $paymentHead = AccountLedgerName::where([
                        'partyId'   => $pr_infos->paymentType,
                        'partyType' => 'B'
                    ])->first();
                }

                if (!$dealerHead) {
                    throw new \Exception(
                        'Dealer ledger head was not found for this Payment Receive.'
                    );
                }

                if (!$paymentHead) {
                    throw new \Exception(
                        'Payment ledger head was not found for this Payment Receive.'
                    );
                }

                // ===== Ledger Entries =====
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Receive approved credit entry',
                    credit: $pr_infos->amount,
                    trCategory: $pr_infos->paymentFor
                );

                $this->accountDebit->setDebitData(
                    chartOfHeadId: $paymentHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Receive approved debit entry',
                    debit: $pr_infos->amount,
                    trCategory: $pr_infos->paymentFor
                );

                // ===== Ledger Balance Update =====
                if ((int) $pr_infos->paymentFor === 2) {
                    // 🔹 Chicks Payment: update chicks balance
                    $dealerHead->decrement(
                        'chicksCurrentBalance',
                        $pr_infos->amount
                    );

                    $paymentHead->increment(
                        'current_balance',
                        $pr_infos->amount
                    );
                } else {
                    // 🔹 Default: feed/sales
                    $dealerHead->decrement(
                        'current_balance',
                        $pr_infos->amount
                    );

                    $paymentHead->increment(
                        'current_balance',
                        $pr_infos->amount
                    );
                }

                /*
               |--------------------------------------------------------------------------
               | Invoice Payment Allocation
               |--------------------------------------------------------------------------
               */
                if ($pr_infos->paymentFor != 14) {
                    if (
                        $pr_infos->invoicePaymentReceivesList
                        && count($pr_infos->invoicePaymentReceivesList) > 0
                    ) {
                        foreach (
                            $pr_infos->invoicePaymentReceivesList
                            as $invoicePaymentReceive
                        ) {
                            $saleInvoice = $invoicePaymentReceive->saleInvoice;

                            if (!$saleInvoice) {
                                continue;
                            }

                            $newDueAmount =
                                $saleInvoice->dueAmount
                                - $invoicePaymentReceive->paidAmount;

                            $paymentStatus = $newDueAmount == 0
                                ? 'Paid'
                                : 'Partial';

                            $saleInvoice->update([
                                'dueAmount'     => $newDueAmount,
                                'paymentStatus' => $paymentStatus
                            ]);
                        }
                    } else {
                        // 🔀 Choose model based on paymentFor
                        if ($pr_infos->paymentFor == 5) {
                            $orderModel = SalesOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 1
                            && $pr_infos->companyId == 2
                        ) {
                            $orderModel = FeedOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 7
                            && $pr_infos->companyId == 8
                        ) {
                            $orderModel = FeedOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 2
                            && $pr_infos->companyId == 3
                        ) {
                            $orderModel = ChicksSales::class;
                        } elseif (
                            $pr_infos->paymentFor == 3
                            && $pr_infos->companyId == 3
                        ) {
                            $orderModel = LbOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 3
                            && $pr_infos->companyId == 7
                        ) {
                            $orderModel = LbOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 4
                            && $pr_infos->companyId == 3
                        ) {
                            $orderModel = LbOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 4
                            && $pr_infos->companyId == 7
                        ) {
                            $orderModel = LbOrder::class;
                        } else {
                            throw new \Exception(
                                'Unsupported paymentFor or companyId combination.'
                            );
                        }

                        $sales_orders = $orderModel::where(
                            'companyId',
                            $pr_infos->companyId
                        )
                            ->where(
                                'dealerId',
                                $pr_infos->chartOfHeadId
                            )
                            ->where('dueAmount', '>', 0)
                            ->whereIn('status', [
                                'approved',
                                'delivered'
                            ])
                            ->where(function ($q) {
                                $q->whereNull('paymentStatus')
                                    ->orWhere(
                                        'paymentStatus',
                                        '!=',
                                        'Paid'
                                    );
                            })
                            ->orderBy('invoiceDate', 'asc')
                            ->get();

                        $totalAmount = $pr_infos->amount;
                        $lastTotal   = $totalAmount;

                        foreach ($sales_orders as $sales_order) {
                            if ($lastTotal <= 0) {
                                break;
                            }

                            $dueAmount   = $sales_order->dueAmount;
                            $totalAmount = $totalAmount - $dueAmount;

                            if ($totalAmount >= 0) {
                                $sales_order->update([
                                    'dueAmount'     => 0,
                                    'paymentStatus' => 'Paid'
                                ]);

                                $invoiceStatus    = 'Paid';
                                $invoiceNote      = 'Paid in full';
                                $paidAmount       = $dueAmount;
                                $invoicedueAmount = 0;
                                $lastTotal        = $totalAmount;
                            } else {
                                $sales_order->update([
                                    'dueAmount'     => $dueAmount - $lastTotal,
                                    'paymentStatus' => 'Partial'
                                ]);

                                $invoiceStatus    = 'Partial';
                                $invoiceNote      = 'Partially paid';
                                $paidAmount       = $lastTotal;
                                $invoicedueAmount = $dueAmount - $lastTotal;
                                $lastTotal        = -1;
                            }

                            $this->invoiceWisePayment->setPaymentInvoice(
                                paymentReceiveId: $pr_infos->id,
                                saleInvoiceId: $sales_order->id,
                                dueAmount: $invoicedueAmount,
                                paidAmount: $paidAmount,
                                paidDate: $voucherDate,
                                note: $invoiceNote,
                                status: $invoiceStatus,
                                invoiceType: $pr_infos->paymentFor,
                                dealerId: $sales_order->dealerId ?? null,
                                voucherNumber: $sales_order->voucherNumber
                                    ?? $pr_infos->voucherNo,
                                invoiceDate: $sales_order->invoiceDate ?? null,
                            );
                        }
                    }
                }

                $pr_infos->appBy = $currentUserId;
            }

            // ===== Final Save =====
            $pr_infos->save();

            DB::commit();

            return response()->json([
                'message' => 'Payment Receive Status changed successfully',
                'data' => [
                    'id'     => $pr_infos->id,
                    'status' => $pr_infos->status,
                    'authBy' => $pr_infos->authBy,
                    'appBy'  => $pr_infos->appBy,
                ],
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function updateStatus(Request $request, $id)
    {
        DB::beginTransaction();

        try {
            $pr_infos = PaymentReceiveInfo::with(
                'invoicePaymentReceivesList',
                'invoicePaymentReceivesList.saleInvoice'
            )->find($id);

            if (!$pr_infos) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Payment Receive not found'
                ], 404);
            }

            $newStatus     = (int) $request->status;
            $currentUserId = (int) auth()->id();
            $currentUser   = auth()->user();

            $isSuperAdmin = (int) data_get(
                $currentUser,
                'isSuperAdmin',
                0
            ) === 1;

            $canAuthorizeAndApprove =
                $isSuperAdmin
                || $currentUserId === 9;

            // 🚫 Block if already approved
            if ($pr_infos->status == 'approved' || $pr_infos->status == 1) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Status change is not allowed for already approved records.'
                ], 403);
            }

            /*
           |--------------------------------------------------------------------------
           | Authorized before Approved
           |--------------------------------------------------------------------------
           */
            if (
                $newStatus === 1
                && $pr_infos->status != 3
                && $pr_infos->status != 'authorized'
            ) {
                DB::rollBack();

                return response()->json([
                    'message' => 'Payment Receive must be authorized before approval.'
                ], 403);
            }

            /*
           |--------------------------------------------------------------------------
           | Same user cannot Authorize and Approve
            | Super Admin can do both
           |--------------------------------------------------------------------------
           */
            if (
                // !$isSuperAdmin
                !$canAuthorizeAndApprove
                && $newStatus === 1
                && $pr_infos->authBy !== null
                && (int) $pr_infos->authBy === $currentUserId
            ) {
                DB::rollBack();

                return response()->json([
                    'message' => 'The user who authorized this Payment Receive cannot approve it.'
                ], 403);
            }

            $pr_infos->status = $request->status;

            /*
           |--------------------------------------------------------------------------
           | Authorized
           |--------------------------------------------------------------------------
           */
            if ($newStatus === 3) {
                $pr_infos->authBy = $currentUserId;
            }

            /*
           |--------------------------------------------------------------------------
           | Approved
           |--------------------------------------------------------------------------
           */
            if ($newStatus === 1) {
                // ===== Voucher Info =====
                $voucherNo   = $pr_infos->voucherNo;
                $voucherType = 'PaymentReceive';
                $voucherDate = $pr_infos->recDate;
                $companyId   = $pr_infos->companyId;

                // ===== Ledger Heads =====
                $dealerHead  = null;
                $paymentHead = null;

                if ($pr_infos->recType == 1) {
                    $dealerHead = AccountLedgerName::where([
                        'partyId'   => $pr_infos->chartOfHeadId,
                        'partyType' => 'D'
                    ])->first();

                    $paymentHead = AccountLedgerName::where([
                        'partyId'   => $pr_infos->paymentType,
                        'partyType' => 'B'
                    ])->first();
                }

                if (!$dealerHead) {
                    throw new \Exception(
                        'Dealer ledger head was not found for this Payment Receive.'
                    );
                }

                if (!$paymentHead) {
                    throw new \Exception(
                        'Payment ledger head was not found for this Payment Receive.'
                    );
                }

                // ===== Ledger Entries =====
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Receive approved credit entry',
                    credit: $pr_infos->amount,
                    trCategory: $pr_infos->paymentFor
                );

                $this->accountDebit->setDebitData(
                    chartOfHeadId: $paymentHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: 'Payment Receive approved debit entry',
                    debit: $pr_infos->amount,
                    trCategory: $pr_infos->paymentFor
                );

                // ===== Ledger Balance Update =====
                if ((int) $pr_infos->paymentFor === 2) {
                    // 🔹 Chicks Payment: update chicks balance
                    $dealerHead->decrement(
                        'chicksCurrentBalance',
                        $pr_infos->amount
                    );

                    $paymentHead->increment(
                        'current_balance',
                        $pr_infos->amount
                    );
                } else {
                    // 🔹 Default: feed/sales
                    $dealerHead->decrement(
                        'current_balance',
                        $pr_infos->amount
                    );

                    $paymentHead->increment(
                        'current_balance',
                        $pr_infos->amount
                    );
                }

                /*
               |--------------------------------------------------------------------------
               | Invoice Payment Allocation
               |--------------------------------------------------------------------------
               */
                // Egg Hatching (15) belongs to Sales & Accounts (company 3).
                // No invoice rows are linked for this receipt, so do not
                // auto-allocate it against unrelated sales-order models.
                $isEggHatching = (int) $pr_infos->paymentFor === 15
                    && (int) $pr_infos->companyId === 3;

                if ((int) $pr_infos->paymentFor === 15 && !$isEggHatching) {
                    throw new \Exception('Egg Hatching payment requires companyId 3.');
                }

                // Others (9): Ledger posting only, no automatic invoice allocation.
                // Existing ledger credit/debit and balance updates remain unchanged.
                $isOthers = (int) $pr_infos->paymentFor === 9;

                if (
                    (int) $pr_infos->paymentFor !== 14
                    && !$isEggHatching
                    && !$isOthers
                ) {
                    
                // if ($pr_infos->paymentFor != 14) {
                    if (
                        $pr_infos->invoicePaymentReceivesList
                        && count($pr_infos->invoicePaymentReceivesList) > 0
                    ) {
                        foreach (
                            $pr_infos->invoicePaymentReceivesList
                            as $invoicePaymentReceive
                        ) {
                            $saleInvoice = $invoicePaymentReceive->saleInvoice;

                            if (!$saleInvoice) {
                                continue;
                            }

                            $newDueAmount =
                                $saleInvoice->dueAmount
                                - $invoicePaymentReceive->paidAmount;

                            $paymentStatus = $newDueAmount == 0
                                ? 'Paid'
                                : 'Partial';

                            $saleInvoice->update([
                                'dueAmount'     => $newDueAmount,
                                'paymentStatus' => $paymentStatus
                            ]);
                        }
                    } else {
                        // 🔀 Choose model based on paymentFor
                        if ($pr_infos->paymentFor == 5) {
                            $orderModel = SalesOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 1
                            && $pr_infos->companyId == 2
                        ) {
                            $orderModel = FeedOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 7
                            && $pr_infos->companyId == 8
                        ) {
                            $orderModel = FeedOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 2
                            && $pr_infos->companyId == 3
                        ) {
                            $orderModel = ChicksSales::class;
                        } elseif (
                            $pr_infos->paymentFor == 3
                            && $pr_infos->companyId == 3
                        ) {
                            $orderModel = LbOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 3
                            && $pr_infos->companyId == 7
                        ) {
                            $orderModel = LbOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 4
                            && $pr_infos->companyId == 3
                        ) {
                            $orderModel = LbOrder::class;
                        } elseif (
                            $pr_infos->paymentFor == 4
                            && $pr_infos->companyId == 7
                        ) {
                            $orderModel = LbOrder::class;
                        } else {
                            throw new \Exception(
                                'Unsupported paymentFor or companyId combination.'
                            );
                        }

                        $sales_orders = $orderModel::where(
                            'companyId',
                            $pr_infos->companyId
                        )
                            ->where(
                                'dealerId',
                                $pr_infos->chartOfHeadId
                            )
                            ->where('dueAmount', '>', 0)
                            ->whereIn('status', [
                                'approved',
                                'delivered'
                            ])
                            ->where(function ($q) {
                                $q->whereNull('paymentStatus')
                                    ->orWhere(
                                        'paymentStatus',
                                        '!=',
                                        'Paid'
                                    );
                            })
                            ->orderBy('invoiceDate', 'asc')
                            ->get();

                        $totalAmount = $pr_infos->amount;
                        $lastTotal   = $totalAmount;

                        foreach ($sales_orders as $sales_order) {
                            if ($lastTotal <= 0) {
                                break;
                            }

                            $dueAmount   = $sales_order->dueAmount;
                            $totalAmount = $totalAmount - $dueAmount;

                            if ($totalAmount >= 0) {
                                $sales_order->update([
                                    'dueAmount'     => 0,
                                    'paymentStatus' => 'Paid'
                                ]);

                                $invoiceStatus    = 'Paid';
                                $invoiceNote      = 'Paid in full';
                                $paidAmount       = $dueAmount;
                                $invoicedueAmount = 0;
                                $lastTotal        = $totalAmount;
                            } else {
                                $sales_order->update([
                                    'dueAmount'     => $dueAmount - $lastTotal,
                                    'paymentStatus' => 'Partial'
                                ]);

                                $invoiceStatus    = 'Partial';
                                $invoiceNote      = 'Partially paid';
                                $paidAmount       = $lastTotal;
                                $invoicedueAmount = $dueAmount - $lastTotal;
                                $lastTotal        = -1;
                            }

                            $this->invoiceWisePayment->setPaymentInvoice(
                                paymentReceiveId: $pr_infos->id,
                                saleInvoiceId: $sales_order->id,
                                dueAmount: $invoicedueAmount,
                                paidAmount: $paidAmount,
                                paidDate: $voucherDate,
                                note: $invoiceNote,
                                status: $invoiceStatus,
                                invoiceType: $pr_infos->paymentFor,
                                dealerId: $sales_order->dealerId ?? null,
                                voucherNumber: $sales_order->voucherNumber
                                    ?? $pr_infos->voucherNo,
                                invoiceDate: $sales_order->invoiceDate ?? null,
                            );
                        }
                    }
                }

                $pr_infos->appBy = $currentUserId;
            }

            // ===== Final Save =====
            $pr_infos->save();

            DB::commit();

            return response()->json([
                'message' => 'Payment Receive Status changed successfully',
                'data' => [
                    'id'     => $pr_infos->id,
                    'status' => $pr_infos->status,
                    'authBy' => $pr_infos->authBy,
                    'appBy'  => $pr_infos->appBy,
                ],
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function autoGenerateNextVouNo()
    {
        try {
            $latestId = PaymentReceiveInfo::max('id');
            $nextId = $latestId ? $latestId + 1 : 1;
            $newVouNo = 'PRI' . date('y') . date('m') . str_pad($nextId, 4, '0', STR_PAD_LEFT);

            return response()->json(['voucherNo' => $newVouNo], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to generate PRI ID: ', 500);
        }
    }


    public function updateMultiStatus0000(Request $request)
    {
        try {
            $targetStatus = (int) $request->status;

            // Block records that are already approved
            $alreadyApproved = PaymentReceiveInfo::whereIn('id', $request->ids)
                ->where(function ($q) {
                    $q->where('status', 1);
                })
                ->pluck('id')
                ->toArray();

            if (!empty($alreadyApproved)) {
                return response()->json([
                    'status'    => 'error',
                    'message'   => 'One or more records are already approved — these cannot be updated.',
                    'unchanged' => $alreadyApproved,
                ], 422);
            }

            DB::beginTransaction();

            $ids            = $request->ids;
            $invalidDateIds = [];
            $dateSet        = [];

            foreach ($ids as $id) {
                $pr_infos = PaymentReceiveInfo::with(
                    'invoicePaymentReceivesList',
                    'invoicePaymentReceivesList.saleInvoice'
                )->findOrFail($id);

                if (is_null($pr_infos->recDate)) {
                    $invalidDateIds[] = $pr_infos->id;
                    continue;
                }

                if ($targetStatus === 1) {
                    $dateSet[$pr_infos->recDate] = true;
                    if (count($dateSet) > 1) {
                        DB::rollBack();
                        return response()->json([
                            'status'            => 'error',
                            'message'           => 'Records with multiple different recDate values cannot be approved together.',
                            'conflicting_date'  => $pr_infos->recDate,
                            'invalid_dates'     => $invalidDateIds,
                        ], 422);
                    }
                }

                $pr_infos->status = $targetStatus;

                if ($targetStatus === 1) {
                    // ===== Voucher Info =====
                    $voucherNo   = $pr_infos->voucherNo;
                    $voucherType = 'PaymentReceive';
                    $voucherDate = $pr_infos->recDate;
                    $companyId   = $pr_infos->companyId;

                    // ===== Ledger Heads =====
                    $dealerHead  = null;
                    $paymentHead = null;

                    if ((int) $pr_infos->recType === 1) {
                        // Dealer (D), Bank/Cash (B)
                        $dealerHead = AccountLedgerName::where([
                            'partyId'   => $pr_infos->chartOfHeadId,
                            'partyType' => 'D',
                        ])->first();

                        $paymentHead = AccountLedgerName::where([
                            'partyId'   => $pr_infos->paymentType,
                            'partyType' => 'B',
                        ])->first();

                        if (!$dealerHead || !$paymentHead) {
                            throw new \Exception('Dealer/Payment ledger head not found.');
                        }

                        // ===== Ledger Entries (Credit / Debit) =====
                        $this->accountCredit->setCreditData(
                            chartOfHeadId: $dealerHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: 'Payment Receive approved credit entry',
                            credit: $pr_infos->amount,
                            trCategory: $pr_infos->paymentFor
                        );

                        $this->accountDebit->setDebitData(
                            chartOfHeadId: $paymentHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: 'Payment Receive approved debit entry',
                            debit: $pr_infos->amount,
                            trCategory: $pr_infos->paymentFor
                        );

                        // ===== Ledger Balance Update =====
                        if ((int) $pr_infos->paymentFor === 2) {
                            $dealerHead->decrement('chicksCurrentBalance', $pr_infos->amount);
                            $paymentHead->increment('current_balance', $pr_infos->amount);
                        } else {
                            $dealerHead->decrement('current_balance', $pr_infos->amount);
                            $paymentHead->increment('current_balance', $pr_infos->amount);
                        }
                    }

                    // ===== Invoice Payment Allocation =====
                    if ((int) $pr_infos->paymentFor !== 14) {
                        if ($pr_infos->invoicePaymentReceivesList && count($pr_infos->invoicePaymentReceivesList) > 0) {
                            foreach ($pr_infos->invoicePaymentReceivesList as $invoicePaymentReceive) {
                                $saleInvoice   = $invoicePaymentReceive->saleInvoice;
                                $newDueAmount  = ($saleInvoice->dueAmount ?? 0) - ($invoicePaymentReceive->paidAmount ?? 0);
                                $paymentStatus = $newDueAmount <= 0 ? 'Paid' : 'Partial';

                                $saleInvoice->update([
                                    'dueAmount'     => max(0, $newDueAmount),
                                    'paymentStatus' => $paymentStatus,
                                ]);
                            }
                        } else {
                            if ((int) $pr_infos->paymentFor === 5) {
                                $orderModel = SalesOrder::class;
                            } elseif ((int) $pr_infos->paymentFor === 1 && (int) $pr_infos->companyId === 2) {
                                $orderModel = FeedOrder::class;
                            } elseif ((int) $pr_infos->paymentFor === 7 && (int) $pr_infos->companyId === 8) {
                                $orderModel = FeedOrder::class;
                            } elseif ((int) $pr_infos->paymentFor === 2 && (int) $pr_infos->companyId === 3) {
                                $orderModel = ChicksSales::class;
                            } else {
                                throw new \Exception('Unsupported paymentFor or companyId combination.');
                            }

                            $sales_orders = $orderModel::where('companyId', $pr_infos->companyId)
                                ->where('dealerId', $pr_infos->chartOfHeadId)
                                ->where('dueAmount', '>', 0)
                                ->where('status', 'approved')
                                ->where('paymentStatus', '!=', 'Paid')
                                ->orderBy('invoiceDate', 'asc')
                                ->get();

                            $lastTotal = (float) $pr_infos->amount;

                            foreach ($sales_orders as $sales_order) {
                                if ($lastTotal <= 0) break;

                                $dueAmount   = (float) $sales_order->dueAmount;
                                $remaining   = $lastTotal - $dueAmount;

                                if ($remaining >= 0) {
                                    $sales_order->update([
                                        'dueAmount'     => 0,
                                        'paymentStatus' => 'Paid',
                                    ]);

                                    $invoiceStatus    = 'Paid';
                                    $invoiceNote      = 'Paid in full';
                                    $paidAmount       = $dueAmount;
                                    $invoicedueAmount = 0;
                                    $lastTotal        = $remaining;
                                } else {
                                    $sales_order->update([
                                        'dueAmount'     => $dueAmount - $lastTotal,
                                        'paymentStatus' => 'Partial',
                                    ]);

                                    $invoiceStatus    = 'Partial';
                                    $invoiceNote      = 'Partially paid';
                                    $paidAmount       = $lastTotal;
                                    $invoicedueAmount = $dueAmount - $lastTotal;
                                    $lastTotal        = 0;
                                }

                                $this->invoiceWisePayment->setPaymentInvoice(
                                    saleInvoiceId: $sales_order->id,
                                    paymentReceiveId: $pr_infos->id,
                                    dueAmount: $invoicedueAmount,
                                    paidAmount: $paidAmount,
                                    paidDate: $voucherDate,
                                    note: $invoiceNote,
                                    status: $invoiceStatus,
                                    invoiceType: $pr_infos->paymentFor,
                                    dealerId: $sales_order->dealerId ?? null,
                                    voucherNumber: $sales_order->voucherNumber ?? null,
                                    invoiceDate: $sales_order->invoiceDate ?? null,

                                );
                            }
                        }
                    }
                }

                $pr_infos->appBy = auth()->id();
                $pr_infos->save();
            }

            DB::commit();

            // Clear cache if available
            if (property_exists($this, 'cacheService') && $this->cacheService) {
                try {
                    $this->cacheService->clearAllCache();
                } catch (\Throwable $e) { /* ignore */
                }
            }

            return response()->json([
                'status'        => 'success',
                'message'       => 'Total ' . count($ids) . ' record(s) status updated successfully.',
                'invalid_dates' => $invalidDateIds,
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating statuses.', 500);
        }
    }

    public function updateMultiStatus0001(Request $request)
    {
        try {

            $targetStatus = (int) $request->status;

            /*
            |--------------------------------------------------------------------------
            | Authorized User Info
            |--------------------------------------------------------------------------
            */
            $currentUserId = (int) auth()->id();
            $currentUser   = auth()->user();

            $isSuperAdmin = (int) data_get(
                $currentUser,
                'isSuperAdmin',
                0
            ) === 1;

            $canAuthorizeAndApprove =
                $isSuperAdmin
                || $currentUserId === 9;

            /*
            |--------------------------------------------------------------------------
            | Block records that are already approved
            |--------------------------------------------------------------------------
            */
            $alreadyApproved = PaymentReceiveInfo::whereIn(
                'id',
                $request->ids
            )
                ->where(function ($q) {
                    $q->where('status', 1);
                })
                ->pluck('id')
                ->toArray();

            if (!empty($alreadyApproved)) {

                return response()->json([
                    'status'    => 'error',
                    'message'   => 'One or more records are already approved — these cannot be updated.',
                    'unchanged' => $alreadyApproved,
                ], 422);
            }

            DB::beginTransaction();

            $ids             = $request->ids;
            $invalidDateIds  = [];
            $dateSet         = [];

            foreach ($ids as $id) {

                $pr_infos = PaymentReceiveInfo::with(
                    'invoicePaymentReceivesList',
                    'invoicePaymentReceivesList.saleInvoice'
                )->findOrFail($id);

                if (is_null($pr_infos->recDate)) {

                    $invalidDateIds[] = $pr_infos->id;

                    continue;
                }

                /*
                |--------------------------------------------------------------------------
                | Existing Date Validation For Approval
                |--------------------------------------------------------------------------
                */
                if ($targetStatus === 1) {

                    $dateSet[$pr_infos->recDate] = true;

                    if (count($dateSet) > 1) {

                        DB::rollBack();

                        return response()->json([
                            'status'           => 'error',
                            'message'          => 'Records with multiple different recDate values cannot be approved together.',
                            'conflicting_date' => $pr_infos->recDate,
                            'invalid_dates'    => $invalidDateIds,
                        ], 422);
                    }
                }

                /*
                |--------------------------------------------------------------------------
                | Authorized before Approved
                |--------------------------------------------------------------------------
                */
                if (
                    $targetStatus === 1
                    && $pr_infos->status != 3
                    && $pr_infos->status != 'authorized'
                ) {

                    DB::rollBack();

                    return response()->json([
                        'status'  => 'error',
                        'message' => 'Payment Receive must be authorized before approval.',
                        'id'      => $pr_infos->id,
                    ], 403);
                }

                /*
                |--------------------------------------------------------------------------
                | Same user cannot Authorize and Approve
                | Super Admin / User ID 9 can do both
                |--------------------------------------------------------------------------
                */
                if (
                    !$canAuthorizeAndApprove
                    && $targetStatus === 1
                    && $pr_infos->authBy !== null
                    && (int) $pr_infos->authBy === $currentUserId
                ) {

                    DB::rollBack();

                    return response()->json([
                        'status'  => 'error',
                        'message' => 'The user who authorized this Payment Receive cannot approve it.',
                        'id'      => $pr_infos->id,
                    ], 403);
                }

                /*
                |--------------------------------------------------------------------------
                | Existing Status Update
                |--------------------------------------------------------------------------
                */
                $pr_infos->status = $targetStatus;

                /*
                |--------------------------------------------------------------------------
                | Authorized
                |--------------------------------------------------------------------------
                */
                if ($targetStatus === 3) {

                    $pr_infos->authBy = $currentUserId;
                }

                /*
                |--------------------------------------------------------------------------
                | Approved
                |--------------------------------------------------------------------------
                */
                if ($targetStatus === 1) {

                    // ===== Voucher Info =====
                    $voucherNo   = $pr_infos->voucherNo;
                    $voucherType = 'PaymentReceive';
                    $voucherDate = $pr_infos->recDate;
                    $companyId   = $pr_infos->companyId;

                    // ===== Ledger Heads =====
                    $dealerHead  = null;
                    $paymentHead = null;

                    if ((int) $pr_infos->recType === 1) {

                        // Dealer (D), Bank/Cash (B)
                        $dealerHead = AccountLedgerName::where([
                            'partyId'   => $pr_infos->chartOfHeadId,
                            'partyType' => 'D',
                        ])->first();

                        $paymentHead = AccountLedgerName::where([
                            'partyId'   => $pr_infos->paymentType,
                            'partyType' => 'B',
                        ])->first();

                        if (!$dealerHead || !$paymentHead) {

                            throw new \Exception(
                                'Dealer/Payment ledger head not found.'
                            );
                        }

                        // ===== Ledger Entries (Credit / Debit) =====
                        $this->accountCredit->setCreditData(
                            chartOfHeadId: $dealerHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: 'Payment Receive approved credit entry',
                            credit: $pr_infos->amount,
                            trCategory: $pr_infos->paymentFor
                        );

                        $this->accountDebit->setDebitData(
                            chartOfHeadId: $paymentHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: 'Payment Receive approved debit entry',
                            debit: $pr_infos->amount,
                            trCategory: $pr_infos->paymentFor
                        );

                        // ===== Ledger Balance Update =====
                        if ((int) $pr_infos->paymentFor === 2) {

                            $dealerHead->decrement(
                                'chicksCurrentBalance',
                                $pr_infos->amount
                            );

                            $paymentHead->increment(
                                'current_balance',
                                $pr_infos->amount
                            );
                        } else {

                            $dealerHead->decrement(
                                'current_balance',
                                $pr_infos->amount
                            );

                            $paymentHead->increment(
                                'current_balance',
                                $pr_infos->amount
                            );
                        }
                    }

                    /*
                    |--------------------------------------------------------------------------
                    | Invoice Payment Allocation
                    |--------------------------------------------------------------------------
                    */
                    if ((int) $pr_infos->paymentFor !== 14) {

                        if (
                            $pr_infos->invoicePaymentReceivesList
                            && count(
                                $pr_infos->invoicePaymentReceivesList
                            ) > 0
                        ) {

                            foreach (
                                $pr_infos->invoicePaymentReceivesList
                                as $invoicePaymentReceive
                            ) {

                                $saleInvoice =
                                    $invoicePaymentReceive->saleInvoice;

                                $newDueAmount =
                                    ($saleInvoice->dueAmount ?? 0)
                                    -
                                    ($invoicePaymentReceive->paidAmount ?? 0);

                                $paymentStatus =
                                    $newDueAmount <= 0
                                    ? 'Paid'
                                    : 'Partial';

                                $saleInvoice->update([
                                    'dueAmount' =>
                                    max(
                                        0,
                                        $newDueAmount
                                    ),

                                    'paymentStatus' =>
                                    $paymentStatus,
                                ]);
                            }
                        } else {

                            /*
                            |--------------------------------------------------------------------------
                            | Choose Model
                            |--------------------------------------------------------------------------
                            */
                            if (
                                (int) $pr_infos->paymentFor === 5
                            ) {

                                $orderModel =
                                    SalesOrder::class;
                            } elseif (
                                (int) $pr_infos->paymentFor === 1
                                &&
                                (int) $pr_infos->companyId === 2
                            ) {

                                $orderModel =
                                    FeedOrder::class;
                            } elseif (
                                (int) $pr_infos->paymentFor === 7
                                &&
                                (int) $pr_infos->companyId === 8
                            ) {

                                $orderModel =
                                    FeedOrder::class;
                            } elseif (
                                (int) $pr_infos->paymentFor === 2
                                &&
                                (int) $pr_infos->companyId === 3
                            ) {

                                $orderModel =
                                    ChicksSales::class;
                            } else {

                                throw new \Exception(
                                    'Unsupported paymentFor or companyId combination.'
                                );
                            }

                            /*
                            |--------------------------------------------------------------------------
                            | Get Sales Orders
                            |--------------------------------------------------------------------------
                            */
                            $sales_orders =
                                $orderModel::where(
                                    'companyId',
                                    $pr_infos->companyId
                                )
                                ->where(
                                    'dealerId',
                                    $pr_infos->chartOfHeadId
                                )
                                ->where(
                                    'dueAmount',
                                    '>',
                                    0
                                )
                                ->where(
                                    'status',
                                    'approved'
                                )
                                ->where(
                                    'paymentStatus',
                                    '!=',
                                    'Paid'
                                )
                                ->orderBy(
                                    'invoiceDate',
                                    'asc'
                                )
                                ->get();

                            $lastTotal =
                                (float) $pr_infos->amount;

                            foreach (
                                $sales_orders
                                as $sales_order
                            ) {

                                if ($lastTotal <= 0) {
                                    break;
                                }

                                $dueAmount =
                                    (float)
                                    $sales_order->dueAmount;

                                $remaining =
                                    $lastTotal
                                    -
                                    $dueAmount;

                                if ($remaining >= 0) {

                                    $sales_order->update([
                                        'dueAmount'     => 0,
                                        'paymentStatus' => 'Paid',
                                    ]);

                                    $invoiceStatus =
                                        'Paid';

                                    $invoiceNote =
                                        'Paid in full';

                                    $paidAmount =
                                        $dueAmount;

                                    $invoicedueAmount =
                                        0;

                                    $lastTotal =
                                        $remaining;
                                } else {

                                    $sales_order->update([
                                        'dueAmount' =>
                                        $dueAmount
                                            -
                                            $lastTotal,

                                        'paymentStatus' =>
                                        'Partial',
                                    ]);

                                    $invoiceStatus =
                                        'Partial';

                                    $invoiceNote =
                                        'Partially paid';

                                    $paidAmount =
                                        $lastTotal;

                                    $invoicedueAmount =
                                        $dueAmount
                                        -
                                        $lastTotal;

                                    $lastTotal =
                                        0;
                                }

                                $this
                                    ->invoiceWisePayment
                                    ->setPaymentInvoice(

                                        saleInvoiceId: $sales_order->id,

                                        paymentReceiveId: $pr_infos->id,

                                        dueAmount: $invoicedueAmount,

                                        paidAmount: $paidAmount,

                                        paidDate: $voucherDate,

                                        note: $invoiceNote,

                                        status: $invoiceStatus,

                                        invoiceType: $pr_infos->paymentFor,

                                        dealerId: $sales_order->dealerId
                                            ?? null,

                                        voucherNumber: $sales_order->voucherNumber
                                            ?? null,

                                        invoiceDate: $sales_order->invoiceDate
                                            ?? null,
                                    );
                            }
                        }
                    }
                }

                /*
                |--------------------------------------------------------------------------
                | Existing appBy Logic
                |--------------------------------------------------------------------------
                | Same as your old code
                |--------------------------------------------------------------------------
                */
                $pr_infos->appBy = auth()->id();

                $pr_infos->save();
            }

            DB::commit();

            /*
            |--------------------------------------------------------------------------
            | Clear Cache If Available
            |--------------------------------------------------------------------------
            */
            if (
                property_exists(
                    $this,
                    'cacheService'
                )
                &&
                $this->cacheService
            ) {

                try {

                    $this
                        ->cacheService
                        ->clearAllCache();
                } catch (\Throwable $e) {

                    /* ignore */
                }
            }

            return response()->json([
                'status' =>
                'success',

                'message' =>
                'Total '
                    . count($ids)
                    . ' record(s) status updated successfully.',

                'invalid_dates' =>
                $invalidDateIds,

            ], 200);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating statuses.', 500);
        }
    }


    public function updateMultiStatus(Request $request)
    {
        try {
            $targetStatus = (int) $request->status;

            /*
        |--------------------------------------------------------------------------
        | Authorized User Info
        |--------------------------------------------------------------------------
        */
            $currentUserId = (int) auth()->id();
            $currentUser = auth()->user();

            $isSuperAdmin = (int) data_get(
                $currentUser,
                'isSuperAdmin',
                0
            ) === 1;

            $canAuthorizeAndApprove =
                $isSuperAdmin || $currentUserId === 9;

            /*
        |--------------------------------------------------------------------------
        | Block records that are already approved
        |--------------------------------------------------------------------------
        */
            $alreadyApproved = PaymentReceiveInfo::whereIn(
                'id',
                $request->ids
            )
                ->where('status', 1)
                ->pluck('id')
                ->toArray();

            if (!empty($alreadyApproved)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'One or more records are already approved — these cannot be updated.',
                    'unchanged' => $alreadyApproved,
                ], 422);
            }

            DB::beginTransaction();

            $ids = $request->ids;
            $invalidDateIds = [];
            $dateSet = [];

            foreach ($ids as $id) {

                $pr_infos = PaymentReceiveInfo::with(
                    'invoicePaymentReceivesList',
                    'invoicePaymentReceivesList.saleInvoice'
                )->findOrFail($id);

                if (is_null($pr_infos->recDate)) {
                    $invalidDateIds[] = $pr_infos->id;
                    continue;
                }

                /*
            |--------------------------------------------------------------------------
            | Existing Date Validation For Approval
            |--------------------------------------------------------------------------
            */
                if ($targetStatus === 1) {

                    $dateSet[$pr_infos->recDate] = true;

                    if (count($dateSet) > 1) {
                        DB::rollBack();

                        return response()->json([
                            'status' => 'error',
                            'message' => 'Records with multiple different recDate values cannot be approved together.',
                            'conflicting_date' => $pr_infos->recDate,
                            'invalid_dates' => $invalidDateIds,
                        ], 422);
                    }
                }

                /*
            |--------------------------------------------------------------------------
            | Authorized before Approved
            |--------------------------------------------------------------------------
            */
                if (
                    $targetStatus === 1 &&
                    $pr_infos->status != 3 &&
                    $pr_infos->status != 'authorized'
                ) {
                    DB::rollBack();

                    return response()->json([
                        'status' => 'error',
                        'message' => 'Payment Receive must be authorized before approval.',
                        'id' => $pr_infos->id,
                    ], 403);
                }

                /*
            |--------------------------------------------------------------------------
            | Same user cannot Authorize and Approve
            | Super Admin / User ID 9 can do both
            |--------------------------------------------------------------------------
            */
                if (
                    !$canAuthorizeAndApprove &&
                    $targetStatus === 1 &&
                    $pr_infos->authBy !== null &&
                    (int) $pr_infos->authBy === $currentUserId
                ) {
                    DB::rollBack();

                    return response()->json([
                        'status' => 'error',
                        'message' => 'The user who authorized this Payment Receive cannot approve it.',
                        'id' => $pr_infos->id,
                    ], 403);
                }

                /*
            |--------------------------------------------------------------------------
            | Existing Status Update
            |--------------------------------------------------------------------------
            */
                $pr_infos->status = $targetStatus;

                /*
            |--------------------------------------------------------------------------
            | Authorized
            |--------------------------------------------------------------------------
            */
                if ($targetStatus === 3) {
                    $pr_infos->authBy = $currentUserId;
                }

                /*
            |--------------------------------------------------------------------------
            | Approved
            |--------------------------------------------------------------------------
            */
                if ($targetStatus === 1) {

                    // ===== Voucher Info =====
                    $voucherNo = $pr_infos->voucherNo;
                    $voucherType = 'PaymentReceive';
                    $voucherDate = $pr_infos->recDate;
                    $companyId = $pr_infos->companyId;

                    // ===== Ledger Heads =====
                    $dealerHead = null;
                    $paymentHead = null;

                    if ((int) $pr_infos->recType === 1) {

                        // Dealer (D), Bank/Cash (B)
                        $dealerHead = AccountLedgerName::where([
                            'partyId' => $pr_infos->chartOfHeadId,
                            'partyType' => 'D',
                        ])->first();

                        $paymentHead = AccountLedgerName::where([
                            'partyId' => $pr_infos->paymentType,
                            'partyType' => 'B',
                        ])->first();

                        if (!$dealerHead || !$paymentHead) {
                            throw new \Exception(
                                'Dealer/Payment ledger head not found.'
                            );
                        }

                        /*
                    |--------------------------------------------------------------------------
                    | Ledger Entries (Credit / Debit)
                    |--------------------------------------------------------------------------
                    */
                        $this->accountCredit->setCreditData(
                            chartOfHeadId: $dealerHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: 'Payment Receive approved credit entry',
                            credit: $pr_infos->amount,
                            trCategory: $pr_infos->paymentFor
                        );

                        $this->accountDebit->setDebitData(
                            chartOfHeadId: $paymentHead->id,
                            companyId: $companyId,
                            voucherNo: $voucherNo,
                            voucherType: $voucherType,
                            voucherDate: $voucherDate,
                            note: 'Payment Receive approved debit entry',
                            debit: $pr_infos->amount,
                            trCategory: $pr_infos->paymentFor
                        );

                        /*
                    |--------------------------------------------------------------------------
                    | Ledger Balance Update
                    |--------------------------------------------------------------------------
                    */
                        if ((int) $pr_infos->paymentFor === 2) {

                            $dealerHead->decrement(
                                'chicksCurrentBalance',
                                $pr_infos->amount
                            );

                            $paymentHead->increment(
                                'current_balance',
                                $pr_infos->amount
                            );
                        } else {

                            $dealerHead->decrement(
                                'current_balance',
                                $pr_infos->amount
                            );

                            $paymentHead->increment(
                                'current_balance',
                                $pr_infos->amount
                            );
                        }
                    }

                    /*
                |--------------------------------------------------------------------------
                | Invoice Payment Allocation
                |--------------------------------------------------------------------------
                */
                    if ((int) $pr_infos->paymentFor !== 14) {

                        if (
                            $pr_infos->invoicePaymentReceivesList &&
                            count($pr_infos->invoicePaymentReceivesList) > 0
                        ) {

                            /*
                        |--------------------------------------------------------------------------
                        | Existing Invoice Allocation
                        |--------------------------------------------------------------------------
                        */
                            foreach (
                                $pr_infos->invoicePaymentReceivesList
                                as $invoicePaymentReceive
                            ) {

                                $saleInvoice =
                                    $invoicePaymentReceive->saleInvoice;

                                $newDueAmount =
                                    ($saleInvoice->dueAmount ?? 0)
                                    - ($invoicePaymentReceive->paidAmount ?? 0);

                                $paymentStatus = $newDueAmount <= 0
                                    ? 'Paid'
                                    : 'Partial';

                                $saleInvoice->update([
                                    'dueAmount' => max(0, $newDueAmount),
                                    'paymentStatus' => $paymentStatus,
                                ]);
                            }
                        } else {

                            /*
                        |--------------------------------------------------------------------------
                        | Choose Model
                        | Existing + Live Bird / Cull Bird
                        |--------------------------------------------------------------------------
                        */

                            $paymentFor = (int) $pr_infos->paymentFor;
                            $paymentCompanyId = (int) $pr_infos->companyId;

                            $isBirdPayment = false;
                            $saleCategoryId = null;

                            // Egg
                            if ($paymentFor === 5) {

                                $orderModel = SalesOrder::class;
                            }
                            // Feed
                            elseif (
                                $paymentFor === 1 &&
                                $paymentCompanyId === 2
                            ) {

                                $orderModel = FeedOrder::class;
                            }
                            // Fertilizer
                            elseif (
                                $paymentFor === 7 &&
                                $paymentCompanyId === 8
                            ) {

                                $orderModel = FeedOrder::class;
                            }
                            // Chicks
                            elseif (
                                $paymentFor === 2 &&
                                $paymentCompanyId === 3
                            ) {

                                $orderModel = ChicksSales::class;
                            }
                            /*
                        |--------------------------------------------------------------------------
                        | NEW: Live Bird / Cull Bird
                        | Company 3 = Demo Trading Ltd.
                        | Company 7 = Fair Farms
                        |--------------------------------------------------------------------------
                        */ elseif (
                                in_array($paymentFor, [3, 4], true) &&
                                in_array($paymentCompanyId, [3, 7], true)
                            ) {

                                $orderModel = LbOrder::class;
                                $isBirdPayment = true;

                                $saleCategoryId = match ($paymentFor) {
                                    3 => 2, // Live Bird
                                    4 => 3, // Cull Bird
                                };
                            } else {

                                throw new \Exception(
                                    'Unsupported paymentFor or companyId combination.'
                                );
                            }

                            /*
                        |--------------------------------------------------------------------------
                        | Get Sales Orders
                        | Existing Query + Bird Category Filter
                        |--------------------------------------------------------------------------
                        */
                            $sales_orders = $orderModel::where(
                                'companyId',
                                $pr_infos->companyId
                            )
                                ->where(
                                    'dealerId',
                                    $pr_infos->chartOfHeadId
                                )
                                ->when(
                                    $isBirdPayment,
                                    function ($query) use ($saleCategoryId) {
                                        $query->where(
                                            'saleCategoryId',
                                            $saleCategoryId
                                        );
                                    }
                                )
                                ->where('dueAmount', '>', 0)
                                ->where('status', 'approved')
                                ->where('paymentStatus', '!=', 'Paid')
                                ->orderBy('invoiceDate', 'asc')
                                ->get();

                            /*
                        |--------------------------------------------------------------------------
                        | Existing Payment Adjustment Logic
                        |--------------------------------------------------------------------------
                        */
                            $lastTotal = (float) $pr_infos->amount;

                            foreach ($sales_orders as $sales_order) {

                                if ($lastTotal <= 0) {
                                    break;
                                }

                                $dueAmount = (float) $sales_order->dueAmount;

                                $remaining = $lastTotal - $dueAmount;

                                if ($remaining >= 0) {

                                    $sales_order->update([
                                        'dueAmount' => 0,
                                        'paymentStatus' => 'Paid',
                                    ]);

                                    $invoiceStatus = 'Paid';
                                    $invoiceNote = 'Paid in full';
                                    $paidAmount = $dueAmount;
                                    $invoicedueAmount = 0;
                                    $lastTotal = $remaining;
                                } else {

                                    $sales_order->update([
                                        'dueAmount' => $dueAmount - $lastTotal,
                                        'paymentStatus' => 'Partial',
                                    ]);

                                    $invoiceStatus = 'Partial';
                                    $invoiceNote = 'Partially paid';
                                    $paidAmount = $lastTotal;
                                    $invoicedueAmount = $dueAmount - $lastTotal;
                                    $lastTotal = 0;
                                }

                                /*
                            |--------------------------------------------------------------------------
                            | Invoice Wise Payment Store
                            |--------------------------------------------------------------------------
                            | For LbOrder, feedId is the sale reference.
                            | Other payment types keep existing mapping.
                            |--------------------------------------------------------------------------
                            */

                                $invoiceVoucherNumber = $isBirdPayment
                                    ? ($sales_order->feedId ?? null)
                                    : ($sales_order->voucherNumber ?? null);

                                $this->invoiceWisePayment->setPaymentInvoice(
                                    saleInvoiceId: $sales_order->id,
                                    paymentReceiveId: $pr_infos->id,
                                    dueAmount: $invoicedueAmount,
                                    paidAmount: $paidAmount,
                                    paidDate: $voucherDate,
                                    note: $invoiceNote,
                                    status: $invoiceStatus,
                                    invoiceType: $pr_infos->paymentFor,
                                    dealerId: $sales_order->dealerId ?? null,
                                    voucherNumber: $invoiceVoucherNumber,
                                    invoiceDate: $sales_order->invoiceDate ?? null,
                                );
                            }
                        }
                    }
                }

                /*
            |--------------------------------------------------------------------------
            | Existing appBy Logic
            | Same as your old code
            |--------------------------------------------------------------------------
            */
                $pr_infos->appBy = auth()->id();
                $pr_infos->save();
            }

            DB::commit();

            /*
        |--------------------------------------------------------------------------
        | Clear Cache If Available
        |--------------------------------------------------------------------------
        */
            if (
                property_exists($this, 'cacheService') &&
                $this->cacheService
            ) {

                try {
                    $this->cacheService->clearAllCache();
                } catch (\Throwable $e) {
                }
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Total '
                    . count($ids)
                    . ' record(s) status updated successfully.',
                'invalid_dates' => $invalidDateIds,
            ], 200);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'An error occurred while updating statuses.', 500);
        }
    }


    //
    public function getLast10ByForAndHead(Request $request)
    {
        $paymentFor    = $request->query('paymentFor');
        $chartOfHeadId = $request->query('chartOfHeadId');
        $companyId     = $request->query('companyId'); // optional

        if (!$paymentFor || !$chartOfHeadId) {
            return response()->json([
                'message' => 'paymentFor and chartOfHeadId are required'
            ], 422);
        }

        $q = DB::table('view_payment_receive_infos')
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
            'recDate',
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
            ->orderBy('recDate', 'desc')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        return response()->json(['data' => $rows], 200);
    }
}
