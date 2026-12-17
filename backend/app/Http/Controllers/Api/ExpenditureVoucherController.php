<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenditureVoucherRequest;
use App\Http\Requests\UpdateExpenditureVoucherRequest;
use App\Http\Resources\ExpenditureVoucherResource;
use App\Models\ExpenditureVoucher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ExpenditureVoucherController extends Controller
{
    
   public function index(Request $request)
    {
        $query = ExpenditureVoucher::query()
            //->with('items')
              ->with([
                'company',
                'sector',
                'dealer',
                  'payableAccountLedgerName',
                 'createdByUser:id,name',
                'approvedByUser:id,name',
                'items.ledger',
                'items.payableAccountLedgerName',
                'items.department',
                'items.vehicle',
                'items.flock',
                'items.employee',
            ])
            ->orderByDesc('id');

        if ($request->filled('companyId')) {
            $query->where('companyId', $request->companyId);
        }

        if ($request->filled('sectorId')) {
            $query->where('sectorId', $request->sectorId);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('partyType')) {
            $query->where('partyType', $request->partyType);
        }

        if ($request->filled('partyId')) {
            $query->where('partyId', $request->partyId);
        }

        if ($request->filled('startDate')) {
            $query->whereDate(
                'voucherDate',
                '>=',
                $request->startDate
            );
        }

        if ($request->filled('endDate')) {
            $query->whereDate(
                'voucherDate',
                '<=',
                $request->endDate
            );
        }

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('voucherNo', 'ilike', "%{$search}%")
                  ->orWhere('invoiceNo', 'ilike', "%{$search}%")
                  ->orWhere('purpose', 'ilike', "%{$search}%");
            });
        }

        $perPage = min(
            max((int) $request->input('limit', 20), 1),
            200
        );

        return ExpenditureVoucherResource::collection(
            $query->paginate($perPage)
        );
    }

   
   public function store(StoreExpenditureVoucherRequest $request)
    {
        $validated = $request->validated();

        $voucher = DB::transaction(function () use ($validated) {
            $items = $validated['items'];
            unset($validated['items']);

            $validated['status'] = 'draft';
            $validated['createdBy'] = auth()->id();

            $totals = $this->calculateTotals(
                $items,
                $validated['discountAmount'] ?? 0
            );

            $voucher = ExpenditureVoucher::create(
                array_merge($validated, $totals)
            );

            $this->saveItems($voucher, $items);

           // return $voucher->load('items');

           
            return $voucher->load([
                'company',
                'sector',
                'dealer',
                'payableAccountLedgerName',
                 'createdByUser:id,name',
                'approvedByUser:id,name',
                'items.ledger',
                'items.payableAccountLedgerName',
                'items.department',
                'items.vehicle',
                'items.flock',
                'items.employee',
            ]);

        });

        return (new ExpenditureVoucherResource($voucher))
            ->additional([
                'success' => true,
                'message' => 'Expenditure voucher created successfully.'
            ])
            ->response()
            ->setStatusCode(201);
    }

    
    public function show(ExpenditureVoucher $expenditureVoucher)
    {
        return new ExpenditureVoucherResource(
            //$expenditureVoucher->load('items')
         $expenditureVoucher->load([
            'company',
            'sector',
            'dealer',
            'payableAccountLedgerName',
             'settlement',
             'createdByUser:id,name',
            'approvedByUser:id,name',
            'items.ledger',
             'items.payableAccountLedgerName',
            'items.department',
            'items.vehicle',
            'items.flock',
            'items.employee',
        ])
        );
    }


   
    public function update(
        UpdateExpenditureVoucherRequest $request,
        ExpenditureVoucher $expenditureVoucher
    ) {
        $validated = $request->validated();

        $voucher = DB::transaction(function () use (
            $expenditureVoucher,
            $validated
        ) {
            $voucher = ExpenditureVoucher::query()
                ->lockForUpdate()
                ->findOrFail($expenditureVoucher->id);

            if ($voucher->status !== 'draft') {
                throw ValidationException::withMessages([
                    'status' => 'Only draft vouchers can be updated.'
                ]);
            }

            $items = $validated['items'];
            unset($validated['items']);

            $totals = $this->calculateTotals(
                $items,
                $validated['discountAmount'] ?? 0
            );

            $voucher->update(
                array_merge($validated, $totals)
            );

            $voucher->items()->delete();

            $this->saveItems($voucher, $items);

            //return $voucher->load('items');
            
            return $voucher->load([
                'company',
                'sector',
                'dealer',
                'payableAccountLedgerName',
                'createdByUser:id,name',
                'approvedByUser:id,name',
                'items.ledger',
                'items.payableAccountLedgerName',
                'items.department',
                'items.vehicle',
                'items.flock',
                'items.employee',
            ]);

            
        });

        return (new ExpenditureVoucherResource($voucher))
            ->additional([
                'success' => true,
                'message' => 'Expenditure voucher updated successfully.'
            ]);
    }

   public function destroy(ExpenditureVoucher $expenditureVoucher)
    {
        DB::transaction(function () use ($expenditureVoucher) {
            $voucher = ExpenditureVoucher::query()
                ->lockForUpdate()
                ->findOrFail($expenditureVoucher->id);

            if ($voucher->status !== 'draft') {
                throw ValidationException::withMessages([
                    'status' => 'Only draft vouchers can be deleted.'
                ]);
            }

            $voucher->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Expenditure voucher deleted successfully.'
        ]);
    }


    
public function approve(ExpenditureVoucher $expenditureVoucher)
{
    $voucher = DB::transaction(function () use ($expenditureVoucher) {

        $voucher = ExpenditureVoucher::query()
            ->lockForUpdate()
            ->findOrFail($expenditureVoucher->id);

        if (!in_array($voucher->status, ['draft', 'pending'])) {
            throw ValidationException::withMessages([
                'status' => 'Voucher cannot be approved.'
            ]);
        }

        $voucher->update([
            'status' => 'approved',
            'approvedBy' => auth()->id(),
            'approvedAt' => now(),
        ]);

        // Load names and item details
        return $voucher->load([
            'company',
            'sector',
            'dealer',
            'payableAccountLedgerName',
            'createdByUser:id,name',
            'approvedByUser:id,name',
            'items.ledger',
            'items.payableAccountLedgerName',
            'items.department',
            'items.vehicle',
            'items.flock',
            'items.employee',
        ]);
    });

    return (new ExpenditureVoucherResource($voucher))
        ->additional([
            'success' => true,
            'message' => 'Expenditure voucher approved successfully.'
        ]);
}


    private function calculateTotals(
        array $items,
        $discountAmount = 0
    ): array {
        $gross = 0;
        $vat = 0;
        $tax = 0;

        foreach ($items as $item) {
            $amount = round(
                (float) $item['qty'] * (float) $item['rate'],
                2
            );

            $gross += $amount;
            $vat += (float) ($item['vatAmount'] ?? 0);
            $tax += (float) ($item['taxAmount'] ?? 0);
        }

        $gross = round($gross, 2);
        $vat = round($vat, 2);
        $tax = round($tax, 2);
        $discount = round((float) $discountAmount, 2);

        if ($discount > $gross) {
            throw ValidationException::withMessages([
                'discountAmount' =>
                    'Discount cannot exceed gross amount.'
            ]);
        }

        $net = round(
            $gross - $discount + $vat - $tax,
            2
        );

        if ($net < 0) {
            throw ValidationException::withMessages([
                'netAmount' =>
                    'Net amount cannot be negative.'
            ]);
        }

        return [
            'grossAmount' => $gross,
            'discountAmount' => $discount,
            'vatAmount' => $vat,
            'taxAmount' => $tax,
            'netAmount' => $net,
        ];
    }

    private function saveItems(
        ExpenditureVoucher $voucher,
        array $items
    ): void {
        foreach ($items as $item) {
            $amount = round(
                (float) $item['qty'] * (float) $item['rate'],
                2
            );

            $vat = round((float) ($item['vatAmount'] ?? 0), 2);
            $tax = round((float) ($item['taxAmount'] ?? 0), 2);

            $net = round($amount + $vat - $tax, 2);

            $voucher->items()->create([
                'ledgerId' => $item['ledgerId'],
                'description' => $item['description'] ?? null,

                'qty' => $item['qty'],
                'rate' => $item['rate'],
                'amount' => $amount,

                'vatAmount' => $vat,
                'taxAmount' => $tax,
                'netAmount' => $net,

                'departmentId' => $item['departmentId'] ?? null,
                'costCenterId' => $item['costCenterId'] ?? null,

                'vehicleId' => $item['vehicleId'] ?? null,
                'farmId' => $item['farmId'] ?? null,
                'flockId' => $item['flockId'] ?? null,
                'employeeId' => $item['employeeId'] ?? null,
                'projectId' => $item['projectId'] ?? null,
                 'paymentHeadId' => $item['paymentHeadId'] ?? null,
                'paymentMethod' => $item['paymentMethod'] ?? null,
            ]);
        }
    }


    
public function updateStatus(
    Request $request,
    ExpenditureVoucher $expenditureVoucher
) {
    $validated = $request->validate([
        'status' => [
            'required',
            'in:draft,approved,declined'
        ],
    ]);

    $voucher = DB::transaction(function () use (
        $expenditureVoucher,
        $validated
    ) {
        $voucher = ExpenditureVoucher::query()
            ->lockForUpdate()
            ->findOrFail($expenditureVoucher->id);

        $newStatus = $validated['status'];

        // No change needed
        if ($voucher->status === $newStatus) {
            return $voucher;
        }

        // Financially posted vouchers must not be
        // reverted through a simple status update.
        if ($voucher->transactionId !== null) {
            throw ValidationException::withMessages([
                'status' =>
                    'Posted vouchers cannot change status. Reverse the accounting transaction first.'
            ]);
        }

        $voucher->status = $newStatus;

        if ($newStatus === 'approved') {
            $voucher->approvedBy = auth()->id();
            $voucher->approvedAt = now();
        } else {
            $voucher->approvedBy = null;
            $voucher->approvedAt = null;
        }

        $voucher->save();

        return $voucher;
    });

    $voucher->load([
        'company',
        'sector',
        'dealer',
         'payableAccountLedgerName',
        'createdByUser:id,name',
        'approvedByUser:id,name',
        'items.ledger',
         'items.payableAccountLedgerName',
        'items.department',
        'items.vehicle',
        'items.flock',
        'items.employee',
    ]);

    return (new ExpenditureVoucherResource($voucher))
        ->additional([
            'success' => true,
            'message' =>
                'Voucher status changed to ' .
                ucfirst($voucher->status) .
                ' successfully.',
        ]);
}


}
