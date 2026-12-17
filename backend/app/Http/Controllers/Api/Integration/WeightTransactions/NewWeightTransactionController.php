<?php

namespace App\Http\Controllers\Api\Integration\WeightTransactions;

use App\Http\Controllers\Controller;
use App\Models\NewWeightTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use App\Models\Sector;
use App\Models\Dealer;
use App\Models\User;

class NewWeightTransactionController extends Controller
{
    /**
     * =====================================================
     * PUBLIC INDEX
     * GET LIST + FILTER + PAGINATION
     * =====================================================
     */
    public function publicIndex(Request $request)
    {
        try {

            $limit = (int) $request->input('limit', 500);

            if ($limit <= 0) {
                $limit = 500;
            }

            if ($limit > 500) {
                $limit = 500;
            }

            $query = NewWeightTransaction::query();

            // ---------------------------------------------
            // ID
            // ---------------------------------------------
            if ($request->filled('id')) {
                $query->where('id', $request->id);
            }

            // ---------------------------------------------
            // Transaction ID
            // ---------------------------------------------
            if ($request->filled('transaction_id')) {
                $query->where(
                    'transaction_id',
                    'ILIKE',
                    '%' . $request->transaction_id . '%'
                );
            }

            // ---------------------------------------------
            // Weight Type
            // ---------------------------------------------
            if ($request->filled('weight_type')) {
                $query->where(
                    'weight_type',
                    'ILIKE',
                    '%' . $request->weight_type . '%'
                );
            }

            // ---------------------------------------------
            // Transfer Type
            // ---------------------------------------------
            if ($request->filled('transfer_type')) {
                $query->where(
                    'transfer_type',
                    'ILIKE',
                    '%' . $request->transfer_type . '%'
                );
            }

            // ---------------------------------------------
            // Select Mode
            // ---------------------------------------------
            if ($request->filled('select_mode')) {
                $query->where(
                    'select_mode',
                    'ILIKE',
                    '%' . $request->select_mode . '%'
                );
            }

            // ---------------------------------------------
            // Vehicle Type
            // ---------------------------------------------
            if ($request->filled('vehicle_type')) {
                $query->where(
                    'vehicle_type',
                    'ILIKE',
                    '%' . $request->vehicle_type . '%'
                );
            }

            // ---------------------------------------------
            // Vehicle Number
            // ---------------------------------------------
            if ($request->filled('vehicle_no')) {
                $query->where(
                    'vehicle_no',
                    'ILIKE',
                    '%' . $request->vehicle_no . '%'
                );
            }

            // ---------------------------------------------
            // Material
            // ---------------------------------------------
            if ($request->filled('material')) {
                $query->where(
                    'material',
                    'ILIKE',
                    '%' . $request->material . '%'
                );
            }

            // ---------------------------------------------
            // Product Type
            // ---------------------------------------------
            if ($request->filled('productType')) {
                $query->where(
                    'productType',
                    'ILIKE',
                    '%' . $request->productType . '%'
                );
            }

            // ---------------------------------------------
            // Customer
            // ---------------------------------------------
            if ($request->filled('customer_id')) {
                $query->where(
                    'customer_id',
                    $request->customer_id
                );
            }

            if ($request->filled('customer_name')) {
                $query->where(
                    'customer_name',
                    'ILIKE',
                    '%' . $request->customer_name . '%'
                );
            }

            // ---------------------------------------------
            // Vendor
            // ---------------------------------------------
            if ($request->filled('vendor_id')) {
                $query->where(
                    'vendor_id',
                    $request->vendor_id
                );
            }

            if ($request->filled('vendor_name')) {
                $query->where(
                    'vendor_name',
                    'ILIKE',
                    '%' . $request->vendor_name . '%'
                );
            }

            // ---------------------------------------------
            // Sale
            // ---------------------------------------------
            if ($request->filled('sale_id')) {
                $query->where(
                    'sale_id',
                    'ILIKE',
                    '%' . $request->sale_id . '%'
                );
            }

            // ---------------------------------------------
            // Purchase
            // ---------------------------------------------
            if ($request->filled('purchase_id')) {
                $query->where(
                    'purchase_id',
                    'ILIKE',
                    '%' . $request->purchase_id . '%'
                );
            }

            // ---------------------------------------------
            // Sector
            // ---------------------------------------------
            if ($request->filled('sector_id')) {
                $query->where(
                    'sector_id',
                    $request->sector_id
                );
            }

            if ($request->filled('sector_name')) {
                $query->where(
                    'sector_name',
                    'ILIKE',
                    '%' . $request->sector_name . '%'
                );
            }

            // ---------------------------------------------
            // Username
            // ---------------------------------------------
            if ($request->filled('username')) {
                $query->where(
                    'username',
                    'ILIKE',
                    '%' . $request->username . '%'
                );
            }

            // ---------------------------------------------
            // Status
            // ---------------------------------------------
            if ($request->filled('status')) {
                $query->where(
                    'status',
                    $request->status
                );
            }

            // ---------------------------------------------
            // Gross Operator
            // ---------------------------------------------
            if ($request->filled('gross_operator')) {
                $query->where(
                    'gross_operator',
                    'ILIKE',
                    '%' . $request->gross_operator . '%'
                );
            }

            // ---------------------------------------------
            // Tare Operator
            // ---------------------------------------------
            if ($request->filled('tare_operator')) {
                $query->where(
                    'tare_operator',
                    'ILIKE',
                    '%' . $request->tare_operator . '%'
                );
            }

            // ---------------------------------------------
            // Detection
            // ---------------------------------------------
            if ($request->filled('detection')) {
                $query->where(
                    'detection',
                    'ILIKE',
                    '%' . $request->detection . '%'
                );
            }

            // ---------------------------------------------
            // Created Date exact
            // ---------------------------------------------
            if ($request->filled('date')) {
                $query->whereDate(
                    'created_at',
                    $request->date
                );
            }

            // ---------------------------------------------
            // Date Range
            // ---------------------------------------------
            if ($request->filled('startDate')) {
                $query->whereDate(
                    'created_at',
                    '>=',
                    $request->startDate
                );
            }

            if ($request->filled('endDate')) {
                $query->whereDate(
                    'created_at',
                    '<=',
                    $request->endDate
                );
            }

            // ---------------------------------------------
            // Gross Time Range
            // ---------------------------------------------
            if ($request->filled('grossStartDate')) {
                $query->whereDate(
                    'gross_time',
                    '>=',
                    $request->grossStartDate
                );
            }

            if ($request->filled('grossEndDate')) {
                $query->whereDate(
                    'gross_time',
                    '<=',
                    $request->grossEndDate
                );
            }

            // ---------------------------------------------
            // Tare Time Range
            // ---------------------------------------------
            if ($request->filled('tareStartDate')) {
                $query->whereDate(
                    'tare_time',
                    '>=',
                    $request->tareStartDate
                );
            }

            if ($request->filled('tareEndDate')) {
                $query->whereDate(
                    'tare_time',
                    '<=',
                    $request->tareEndDate
                );
            }

            // ---------------------------------------------
            // Search
            // transaction id / vehicle / material /
            // customer / vendor / sector
            // ---------------------------------------------
            if ($request->filled('search')) {

                $search = trim($request->search);

                $query->where(function ($q) use ($search) {

                    $q->where(
                        'transaction_id',
                        'ILIKE',
                        "%{$search}%"
                    )
                        ->orWhere(
                            'vehicle_no',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'material',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'productType',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'customer_name',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'vendor_name',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'sector_name',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'sale_id',
                            'ILIKE',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'purchase_id',
                            'ILIKE',
                            "%{$search}%"
                        );
                });
            }


            // ---------------------------------------------
            // Pagination
            // ---------------------------------------------
            // Pagination এবং date format
            $transactions = $query
                ->withCasts([
                    'gross_time' => 'datetime:Y-m-d H:i:s',
                    'tare_time'  => 'datetime:Y-m-d H:i:s',
                ])
                ->orderBy('id', 'desc')
                ->paginate($limit);

            // সরাসরি JSON array return
            return response()->json(
                $transactions->items(),
                200
            );
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load weight transactions.', 500);
        }
    }


    /**
     * =====================================================
     * PUBLIC STORE
     * =====================================================
     */
    public function publicStore(Request $request)
    {
        $validator = Validator::make(
            $request->all(),
            $this->validationRules()
        );

        if ($validator->fails()) {

            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }


        DB::beginTransaction();

        try {

            $transaction = NewWeightTransaction::create(
                $validator->validated()
            );

            DB::commit();

            return response()->json([
                'success' => true,
                'message' =>
                'Weight transaction created successfully.',
                'data' =>
                $transaction,
            ], 201);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Weight transaction could not be created.', 500);
        }
    }


    /**
     * =====================================================
     * PUBLIC SHOW
     * =====================================================
     */
    public function publicShow($id)
    {
        try {

            $transaction = NewWeightTransaction::find($id);

            if (!$transaction) {

                return response()->json([
                    'success' => false,
                    'message' =>
                    'Weight transaction not found.',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' =>
                'Weight transaction loaded successfully.',
                'data' =>
                $transaction,
            ], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load weight transaction.', 500);
        }
    }


    /**
     * =====================================================
     * PUBLIC UPDATE
     * =====================================================
     */
    public function publicUpdate(Request $request, $id)
    {
        $transaction = NewWeightTransaction::find($id);

        if (!$transaction) {

            return response()->json([
                'success' => false,
                'message' =>
                'Weight transaction not found.',
            ], 404);
        }


        $validator = Validator::make(
            $request->all(),
            $this->updateValidationRules()
        );


        if ($validator->fails()) {

            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }


        DB::beginTransaction();

        try {

            $transaction->update(
                $validator->validated()
            );

            $transaction->refresh();

            DB::commit();

            return response()->json([
                'success' => true,
                'message' =>
                'Weight transaction updated successfully.',
                'data' =>
                $transaction,
            ], 200);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Weight transaction could not be updated.', 500);
        }
    }


    /**
     * =====================================================
     * PUBLIC DELETE
     * =====================================================
     */
    public function publicDestroy($id)
    {
        DB::beginTransaction();

        try {

            $transaction = NewWeightTransaction::find($id);

            if (!$transaction) {

                DB::rollBack();

                return response()->json([
                    'success' => false,
                    'message' =>
                    'Weight transaction not found.',
                ], 404);
            }

            $transaction->delete();

            DB::commit();

            return response()->json([
                'success' => true,
                'message' =>
                'Weight transaction deleted successfully.',
            ], 200);
        } catch (\Exception $e) {

            DB::rollBack();

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Weight transaction could not be deleted.', 500);
        }
    }


    /**
     * =====================================================
     * STORE VALIDATION
     * =====================================================
     */
    private function validationRules(): array
    {
        return [

            'transaction_id' => [
                'nullable',
                'string',
                'max:255',
            ],

            'weight_type' => [
                'nullable',
                'string',
                'max:255',
            ],

            'transfer_type' => [
                'nullable',
                'string',
                'max:255',
            ],

            'select_mode' => [
                'nullable',
                'string',
                'max:255',
            ],

            'vehicle_type' => [
                'nullable',
                'string',
                'max:255',
            ],

            'vehicle_no' => [
                'nullable',
                'string',
                'max:255',
            ],

            'material' => [
                'nullable',
                'string',
                'max:255',
            ],

            'productType' => [
                'nullable',
                'string',
                'max:255',
            ],

            'gross_weight' => [
                'nullable',
                'numeric',
                'min:0',
            ],

            'gross_time' => [
                'nullable',
                'date',
            ],

            'gross_operator' => [
                'nullable',
                'string',
                'max:100',
            ],

            'tare_weight' => [
                'nullable',
                'numeric',
                'min:0',
            ],

            'tare_time' => [
                'nullable',
                'date',
            ],

            'tare_operator' => [
                'nullable',
                'string',
                'max:100',
            ],

            'volume' => [
                'nullable',
                'numeric',
            ],

            'price' => [
                'nullable',
                'numeric',
            ],

            'amount' => [
                'nullable',
                'numeric',
            ],

            'discount' => [
                'nullable',
                'numeric',
            ],

            'real_net' => [
                'nullable',
                'numeric',
            ],

            'customer_id' => [
                'nullable',
                'integer',
            ],

            'vendor_id' => [
                'nullable',
                'integer',
            ],

            'customer_name' => [
                'nullable',
                'string',
                'max:255',
            ],

            'sale_id' => [
                'nullable',
                'string',
                'max:255',
            ],

            'purchase_id' => [
                'nullable',
                'string',
                'max:255',
            ],

            'sector_id' => [
                'nullable',
                'integer',
            ],

            'sector_name' => [
                'nullable',
                'string',
                'max:255',
            ],

            'note' => [
                'nullable',
                'string',
            ],

            'others' => [
                'nullable',
                'string',
            ],

            'username' => [
                'nullable',
                'string',
                'max:255',
            ],

            'status' => [
                'nullable',
                'string',
                'max:255',
            ],

            'detractionQty' => [
                'nullable',
                'numeric',
            ],

            'vendor_name' => [
                'nullable',
                'string',
                'max:255',
            ],

            'deduction' => [
                'nullable',
                'numeric',
            ],

            'detection' => [
                'nullable',
                'string',
                'max:255',
            ],

            'isOutSidePosting' => [
                'nullable',
                'boolean',
            ],
        ];
    }


    /**
     * =====================================================
     * UPDATE VALIDATION
     * =====================================================
     */
    private function updateValidationRules(): array
    {
        $rules = $this->validationRules();

        foreach ($rules as $field => $fieldRules) {

            if (is_array($fieldRules)) {

                array_unshift(
                    $rules[$field],
                    'sometimes'
                );
            }
        }

        return $rules;
    }

    public function getFormDropdowns()
    {
        try {

            $sectors = Sector::query()
                ->where('status', 'approved')
                ->select(
                    'id',
                    'name'
                )
                ->orderBy('name')
                ->get();

            $dealers = Dealer::query()
                ->where('status', 'active')
                ->select(
                    'id',
                    'tradeName',
                    'dealerCode'
                )
                ->orderBy('tradeName')
                ->get();

            $users = User::query()
                ->select(
                    'id',
                    'name'
                )
                ->orderBy('name')
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Weight transaction dropdown data loaded successfully.',

                'data' => [
                    'sectors' => $sectors,
                    'dealers' => $dealers,
                    'users' => $users,
                ],
            ], 200);
        } catch (\Throwable $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load dropdown data.', 500);
        }
    }

    //
    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|string|in:pending,active,completed,cancelled',
        ]);

        try {
            $row = NewWeightTransaction::findOrFail($id);

            $row->status = $request->status;
            $row->save();

            return response()->json([
                'success' => true,
                'message' => 'Status updated successfully.',
                'data' => [
                    'id' => $row->id,
                    'status' => $row->status,
                ],
            ], 200);
        } catch (\Throwable $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Status update failed.', 500);
        }
    }


    //
    public function getWeightTransactionList()
    {
        $transactions = NewWeightTransaction::query()
            ->orderBy('id', 'desc')
            ->get()
            ->map(function ($item) {
                return [
                    'id' => $item->id,
                    'transaction_id' => $item->transaction_id,
                    'weight_type' => $item->weight_type,
                    'transfer_type' => $item->transfer_type,
                    'select_mode' => $item->select_mode,

                    'vehicle_type' => $item->vehicle_type,
                    'vehicle_no' => $item->vehicle_no,

                    'material' => $item->material,
                    'productType' => $item->productType,

                    'gross_weight' => $item->gross_weight,
                    'gross_time' => $item->gross_time,
                    'gross_operator' => $item->gross_operator,

                    'tare_weight' => $item->tare_weight,
                    'tare_time' => $item->tare_time,
                    'tare_operator' => $item->tare_operator,

                    'volume' => $item->volume,
                    'price' => $item->price,
                    'amount' => $item->amount,
                    'discount' => $item->discount,
                    'real_net' => $item->real_net,

                    'customer_id' => $item->customer_id,
                    'vendor_id' => $item->vendor_id,
                    'customer_name' => $item->customer_name,

                    'sale_id' => $item->sale_id,
                    'purchase_id' => $item->purchase_id,

                    'sector_id' => $item->sector_id,
                    'sector_name' => $item->sector_name,

                    'note' => $item->note,
                    'others' => $item->others,

                    'username' => $item->username,
                    'status' => $item->status,

                    'created_at' => $item->created_at,
                    'updated_at' => $item->updated_at,

                    'detractionQty' => $item->detractionQty,
                    'vendor_name' => $item->vendor_name,
                    'deduction' => $item->deduction,
                    'detection' => $item->detection,
                ];
            });

        return response()->json([
            'data' => $transactions
        ], 200);
    }
}
