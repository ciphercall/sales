<?php

namespace App\Http\Controllers\Api\Integration\Transactions;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class TransactionController extends Controller
{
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

            $query = Transaction::query()
                ->with([
                    'company:id,nameEn',
                    'ledger:id,name,code',
                ]);

            // -----------------------------------------
            // Filters
            // -----------------------------------------

            if ($request->filled('id')) {
                $query->where('id', $request->id);
            }

            if ($request->filled('chartOfHeadId')) {
                $query->where(
                    'chartOfHeadId',
                    $request->chartOfHeadId
                );
            }

            if ($request->filled('companyId')) {
                $query->where(
                    'companyId',
                    $request->companyId
                );
            }

            if ($request->filled('voucherNo')) {
                $query->where(
                    'voucherNo',
                    'ILIKE',
                    '%' . $request->voucherNo . '%'
                );
            }

            if ($request->filled('voucherType')) {
                $query->where(
                    'voucherType',
                    'ILIKE',
                    '%' . $request->voucherType . '%'
                );
            }

            if ($request->filled('voucherDate')) {
                $query->whereDate(
                    'voucherDate',
                    $request->voucherDate
                );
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

            if ($request->filled('status')) {
                $query->where(
                    'status',
                    $request->status
                );
            }

            if ($request->filled('trCategory')) {
                $query->where(
                    'trCategory',
                    $request->trCategory
                );
            }

            $transactions = $query
                ->orderBy('id', 'desc')
                ->paginate($limit);

            return response()->json([
                'success' => true,
                'message' => 'Transactions loaded successfully.',

                'total' => $transactions->total(),
                'current_page' => $transactions->currentPage(),
                'last_page' => $transactions->lastPage(),
                'per_page' => $transactions->perPage(),

                'data' => $transactions->items(),

            ], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load transactions.', 500);
        }
    }

    public function publicStore(Request $request)
    {
        $validator = Validator::make($request->all(), [

            'companyId' => [
                'required',
                'integer',
                'exists:companies,id',
            ],

            // Debit Ledger
            'debitLedgerId' => [
                'required',
                'integer',
                'exists:account_ledger_name,id',
            ],

            // Credit Ledger
            'creditLedgerId' => [
                'required',
                'integer',
                'different:debitLedgerId',
                'exists:account_ledger_name,id',
            ],

            // One common amount
            'amount' => [
                'required',
                'numeric',
                'gt:0',
            ],

            'voucherNo' => [
                'required',
                'string',
                'max:255',
            ],

            'voucherType' => [
                'nullable',
                'string',
                'max:255',
            ],

            'voucherDate' => [
                'required',
                'date',
            ],

            'note' => [
                'nullable',
                'string',
            ],

            'status' => [
                'nullable',
                'integer',
                'in:1,2,3',
            ],

            'createdBy' => [
                'nullable',
                'integer',
            ],

            'modifiedBy' => [
                'nullable',
                'integer',
            ],

            'trCategory' => [
                'nullable',
                'string',
                'max:255',
            ],
        ]);

        if ($validator->fails()) {

            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        DB::beginTransaction();

        try {

            $amount = (float) $request->amount;

            // ==================================================
            // 1. DEBIT ENTRY
            // ==================================================

            $debitTransaction = Transaction::create([

                'chartOfHeadId' => $request->debitLedgerId,

                'companyId' => $request->companyId,

                'voucherNo' => $request->voucherNo,

                'voucherType' => $request->voucherType,

                'voucherDate' => $request->voucherDate,

                'note' => $request->note,

                'debit' => $amount,

                'credit' => 0,

                'status' => $request->status ?? 1,

                'createdBy' => $request->createdBy,

                'modifiedBy' => $request->modifiedBy,

                'trCategory' => $request->trCategory,
            ]);


            // ==================================================
            // 2. CREDIT ENTRY
            // ==================================================

            $creditTransaction = Transaction::create([

                'chartOfHeadId' => $request->creditLedgerId,

                'companyId' => $request->companyId,

                'voucherNo' => $request->voucherNo,

                'voucherType' => $request->voucherType,

                'voucherDate' => $request->voucherDate,

                'note' => $request->note,

                'debit' => 0,

                'credit' => $amount,

                'status' => $request->status ?? 1,

                'createdBy' => $request->createdBy,

                'modifiedBy' => $request->modifiedBy,

                'trCategory' => $request->trCategory,
            ]);


            // ==================================================
            // Load Relations
            // ==================================================

            $debitTransaction->load([
                'company:id,nameEn',
                'ledger:id,name,code',
            ]);

            $creditTransaction->load([
                'company:id,nameEn',
                'ledger:id,name,code',
            ]);


            // ==================================================
            // Commit Both Entries Together
            // ==================================================

            DB::commit();


            return response()->json([
                'success' => true,
                'message' => 'Debit and Credit transactions created successfully.',

                'voucherNo' => $request->voucherNo,

                'amount' => $amount,

                'data' => [

                    'debit_transaction' => $debitTransaction,

                    'credit_transaction' => $creditTransaction,

                ],

            ], 201);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Transaction could not be created.', 500);
        }
    }
}
