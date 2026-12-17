<?php

namespace App\Http\Controllers\Api\SCM;


use App\Http\Controllers\Controller;
use App\Http\Resources\Feed\LabourDetailResource;
use App\Services\Integration\Scm\LabourDetailPublicService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Throwable;

class PublicLabourDetailController extends Controller
{
    public function store(
        Request $request,
        LabourDetailPublicService $service
    ): JsonResponse {
        try {

            /*
             * Payload validation
             */
            $validated = $request->validate([
                /*
                 * Source ID may come from SCM.
                 * We don't save it as our labour_details.id.
                 */
                'id' => [
                    'nullable',
                    'integer',
                ],

                /*
                 * Labour
                 */
                'labInfo' => [
                    'required',
                    'array',
                ],

                'labInfo.id' => [
                    'required',
                    'integer',
                    'exists:labour_infos,id',
                ],

                'labInfo.labourName' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                /*
                 * Depot / Sector
                 */
                'depot' => [
                    'required',
                    'array',
                ],

                'depot.id' => [
                    'required',
                    'integer',
                    'exists:sectors,id',
                ],

                'depot.name' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                /*
                 * Unit
                 */
                'unit' => [
                    'required',
                    'array',
                ],

                'unit.id' => [
                    'required',
                    'integer',
                    'exists:units,id',
                ],

                'unit.name' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                /*
                 * Transaction
                 */
                'transactionId' => [
                    'required',
                    'string',
                    'max:255',
                ],

                'transactionType' => [
                    'required',
                    'string',
                    'max:255',
                ],

                'workType' => [
                    'required',
                    'string',
                    'max:255',
                ],

                'tDate' => [
                    'required',
                    'date',
                ],

                /*
                 * Amount
                 */
                'qty' => [
                    'required',
                    'numeric',
                    'min:0',
                ],

                'bAmount' => [
                    'required',
                    'numeric',
                    'min:0',
                ],

                /*
                 * User ID or User Name
                 */
                'crBy' => [
                    'nullable',
                ],

                'appBy' => [
                    'nullable',
                ],

                /*
                 * Other
                 */
                'payStatus' => [
                    'nullable',
                    'string',
                    'max:255',
                ],

                'note' => [
                    'nullable',
                    'string',
                ],

                'status' => [
                    'required',
                    'string',
                    'in:pending,approved,declined',
                ],
            ]);

            $labourDetail = $service->create($validated);

            return response()->json([
                'success' => true,

                'message' => 'Labour Detail created successfully.',

                'data' => new LabourDetailResource($labourDetail),
            ], 201);
        } catch (ValidationException $e) {

            return response()->json([
                'success' => false,

                'message' => 'Validation failed.',

                'errors' => $e->errors(),
            ], 422);
        } catch (Throwable $e) {

            report($e);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to create Labour Detail.', 500);
        }
    }
}
