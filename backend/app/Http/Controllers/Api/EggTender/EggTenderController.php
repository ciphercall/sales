<?php

namespace App\Http\Controllers\Api\EggTender;

use App\Http\Controllers\Controller;
use App\Http\Requests\EggTender\EggTenderSelectPriceRequest;
use App\Http\Requests\EggTender\EggTenderStoreRequest;
use App\Http\Requests\EggTender\EggTenderUpdateRequest;
use App\Http\Resources\EggTender\EggBidResource;
use App\Http\Resources\EggTender\EggTenderItemResource;
use App\Http\Resources\EggTender\EggTenderResource;
use App\Http\Resources\EggTender\EggTenderSmsHistoryResource;
use App\Services\EggTender\EggTenderService;
use App\Services\EggTender\TenderOptionsService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;
use Throwable;

class EggTenderController extends Controller
{
    /**
     * Tender list with filters, search and pagination.
     */
    public function index(
        Request $request,
        EggTenderService $service
    ): JsonResponse {
        try {
            $tenders = $service->list($request->only([
                'q',
                'status',
                'sectorId',
                'dateFrom',
                'dateTo',
                'page',
                'limit',
            ]));

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => EggTenderResource::collection($tenders),
                'meta' => $this->meta($tenders),
            ], 200);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load tenders.',
                500,
                $e
            );
        }
    }

    /**
     * Dropdown options for the tender screen.
     */
    public function options(
        Request $request,
        TenderOptionsService $options
    ): JsonResponse {
        try {
            $module = (string) $request->input('module', 'egg');

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => $options->forModule($module),
            ], 200);
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), 400);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse(
                'Egg module configuration not found.',
                404,
                $e
            );
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load tender options.',
                500,
                $e
            );
        }
    }

    /**
     * Next generated tender code.
     */
    public function nextCode(EggTenderService $service): JsonResponse
    {
        try {
            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => [
                    'tenderCode' => $service->nextCode(),
                ],
            ], 200);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to generate tender code.',
                500,
                $e
            );
        }
    }

    /**
     * Create a new tender.
     */
    public function store(
        EggTenderStoreRequest $request,
        EggTenderService $service
    ): JsonResponse {
        try {
            $tender = $service->create($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Tender created successfully.',
                'data' => new EggTenderResource($tender),
            ], 201);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse(
                'Related tender data not found.',
                404,
                $e
            );
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), 400);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to create tender.',
                500,
                $e
            );
        }
    }

    /**
     * Single tender with items, dealers and bids.
     */
    public function show(int $id, EggTenderService $service): JsonResponse
    {
        try {
            $tender = $service->find($id);

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => new EggTenderResource($tender),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load tender.',
                500,
                $e
            );
        }
    }

    /**
     * Update an existing tender.
     */
    public function update(
        int $id,
        EggTenderUpdateRequest $request,
        EggTenderService $service
    ): JsonResponse {
        try {
            $tender = $service->update($id, $request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Tender updated successfully.',
                'data' => new EggTenderResource($tender),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), 400);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to update tender.',
                500,
                $e
            );
        }
    }

    /**
     * Delete a draft tender.
     */
    public function destroy(int $id, EggTenderService $service): JsonResponse
    {
        try {
            $service->deleteDraft($id);

            return response()->json([
                'success' => true,
                'message' => 'Tender deleted.',
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), 400);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to delete tender.',
                500,
                $e
            );
        }
    }

    /**
     * Preview the SMS body before the tender is saved.
     */
    public function previewSms(
        Request $request,
        EggTenderService $service
    ): JsonResponse {
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.productId' => 'required|integer',
            'items.*.unitOfferPrice' => 'required|numeric|gt:0',
            'items.*.quantity' => 'required|numeric|gt:0',
            'tenderDate' => 'nullable|date',
            'sectorId' => 'nullable|integer',
            'tenderCode' => 'nullable|string',
            'contactTimeFrom' => 'nullable|string',
            'contactTimeTo' => 'nullable|string',
            'replyTo' => 'nullable|string',
        ]);

        try {
            $smsBody = $service->preview($validated);

            return response()->json([
                'success' => true,
                'message' => 'SMS preview generated.',
                'data' => ['smsBody' => $smsBody],
                'smsBody' => $smsBody,
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse(
                'Related tender data not found.',
                404,
                $e
            );
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to generate SMS preview.',
                500,
                $e
            );
        }
    }

    /**
     * Preview the SMS body of a saved tender.
     */
    public function smsPreview(int $id, EggTenderService $service): JsonResponse
    {
        try {
            $smsBody = $service->smsPreview($id);

            return response()->json([
                'success' => true,
                'message' => 'SMS preview generated.',
                'data' => ['smsBody' => $smsBody],
                'smsBody' => $smsBody,
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to generate SMS preview.',
                500,
                $e
            );
        }
    }

    /**
     * Send the tender SMS to the selected dealers.
     */
    public function sendSms(
        int $id,
        Request $request,
        EggTenderService $service
    ): JsonResponse {
        $force = (bool) filter_var(
            $request->input('force', false),
            FILTER_VALIDATE_BOOLEAN
        );

        try {
            $summary = $service->sendSms($id, $force);

            $sent = (int) ($summary['sent'] ?? 0);
            $failed = (int) ($summary['failed'] ?? 0);
            $skipped = (int) ($summary['skipped'] ?? 0);
            $dryRun = (int) ($summary['dry_run'] ?? 0);

            $message = ($sent + $failed + $skipped + $dryRun) === 0
                ? 'No SMS was processed. The tender may not exist or another sending process is running.'
                : sprintf(
                    'SMS sending finished: %d sent, %d failed, %d skipped, %d dry run.',
                    $sent,
                    $failed,
                    $skipped,
                    $dryRun
                );

            return response()->json([
                'success' => true,
                'message' => $message,
                'data' => $summary,
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to send tender SMS.',
                500,
                $e
            );
        }
    }

    /**
     * Bid board of a tender: tender, per item summary and all bids.
     */
    public function bidBoard(int $id, EggTenderService $service): JsonResponse
    {
        try {
            $board = $service->bidBoard($id);

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => [
                    'tender' => new EggTenderResource($board['tender']),
                    'items' => $board['items'],
                    'bids' => EggBidResource::collection($board['bids']),
                    'bidsCount' => (int) ($board['bidsCount'] ?? 0),
                ],
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load bid board.',
                500,
                $e
            );
        }
    }

    /**
     * Outbound SMS history of a single tender.
     */
    public function smsHistory(
        int $id,
        Request $request,
        EggTenderService $service
    ): JsonResponse {
        try {
            $history = $service->smsHistory($id, $request->only([
                'status',
                'page',
                'limit',
            ]));

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => EggTenderSmsHistoryResource::collection($history),
                'meta' => $this->meta($history),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load SMS history.',
                500,
                $e
            );
        }
    }

    /**
     * Accept a bid price for one tender item.
     */
    public function selectPrice(
        int $id,
        EggTenderSelectPriceRequest $request,
        EggTenderService $service
    ): JsonResponse {
        try {
            $validated = $request->validated();

            $item = $service->selectPrice(
                $id,
                (int) $validated['tenderItemId'],
                (float) $validated['price']
            );

            $item->loadMissing('product');

            return response()->json([
                'success' => true,
                'message' => 'Price selected successfully.',
                'data' => new EggTenderItemResource($item),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse(
                'Tender or tender item not found.',
                404,
                $e
            );
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), 400, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to select price.',
                500,
                $e
            );
        }
    }

    /**
     * Change the status of a tender.
     */
    public function status(
        int $id,
        Request $request,
        EggTenderService $service
    ): JsonResponse {
        $validated = $request->validate([
            'status' => 'required|in:draft,pending,running,closed',
        ]);

        try {
            $tender = $service->changeStatus($id, (string) $validated['status']);

            return response()->json([
                'success' => true,
                'message' => 'Tender status updated successfully.',
                'data' => new EggTenderResource($tender),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), 400);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to update tender status.',
                500,
                $e
            );
        }
    }

    /**
     * Close the tender for bidding.
     */
    public function close(int $id, EggTenderService $service): JsonResponse
    {
        try {
            $tender = $service->close($id);

            return response()->json([
                'success' => true,
                'message' => 'Tender closed successfully.',
                'data' => new EggTenderResource($tender),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to close tender.',
                500,
                $e
            );
        }
    }

    /**
     * Finish the tender.
     */
    public function finish(int $id, EggTenderService $service): JsonResponse
    {
        try {
            $tender = $service->finish($id);

            return response()->json([
                'success' => true,
                'message' => 'Tender finished successfully.',
                'data' => new EggTenderResource($tender),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Tender not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to finish tender.',
                500,
                $e
            );
        }
    }

    /**
     * Pagination meta block.
     */
    private function meta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }

    /**
     * Standard error response.
     */
    private function errorResponse(
        string $message,
        int $statusCode = 500,
        ?Throwable $e = null
    ): JsonResponse {
        $payload = [
            'success' => false,
            'message' => $message,
        ];

        if ($e !== null) {
            report($e);
        }

        if ($e !== null && config('app.debug')) {
            $payload['error'] = $e->getMessage();
        }

        return response()->json($payload, $statusCode);
    }
}
