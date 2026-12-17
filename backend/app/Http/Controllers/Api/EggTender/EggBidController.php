<?php

namespace App\Http\Controllers\Api\EggTender;

use App\Http\Controllers\Controller;
use App\Http\Requests\EggTender\EggBidUpdateRequest;
use App\Http\Resources\EggTender\EggBidResource;
use App\Models\EggBid;
use App\Models\EggSmsMessage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Throwable;

class EggBidController extends Controller
{
    /**
     * Bid list with filters, search and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $limit = min(
                max((int) $request->input('limit', 50), 1),
                500
            );

            $query = EggBid::query()
                ->with([
                    'tender:id,tenderCode',
                    'tenderItem:id,tenderId,productId,unitOfferPrice,quantity',
                    'tenderItem.product:id,productName,shortName',
                    'dealer:id,tradeName,dealerCode,phone',
                    'smsMessage:id,mobile,message,timeMo',
                ]);

            if ($request->filled('q')) {
                $search = trim((string) $request->input('q'));

                $query->where(function ($subQuery) use ($search) {
                    if (is_numeric($search)) {
                        $subQuery->orWhere('id', (int) $search);
                    }

                    $subQuery
                        ->orWhere('rawReply', 'ILIKE', "%{$search}%")
                        ->orWhereHas(
                            'dealer',
                            function ($dealerQuery) use ($search) {
                                $dealerQuery
                                    ->where('tradeName', 'ILIKE', "%{$search}%")
                                    ->orWhere('phone', 'ILIKE', "%{$search}%")
                                    ->orWhere('dealerCode', 'ILIKE', "%{$search}%");
                            }
                        )
                        ->orWhereHas(
                            'tender',
                            function ($tenderQuery) use ($search) {
                                $tenderQuery->where(
                                    'tenderCode',
                                    'ILIKE',
                                    "%{$search}%"
                                );
                            }
                        );
                });
            }

            if ($request->filled('tenderId')) {
                $query->where('tenderId', (int) $request->input('tenderId'));
            }

            if ($request->filled('dealerId')) {
                $query->where('dealerId', (int) $request->input('dealerId'));
            }

            if ($request->filled('dateFrom')) {
                $query->whereDate(
                    'created_at',
                    '>=',
                    $request->input('dateFrom')
                );
            }

            if ($request->filled('dateTo')) {
                $query->whereDate(
                    'created_at',
                    '<=',
                    $request->input('dateTo')
                );
            }

            $needsReview = $this->booleanFilter(
                $request->input('needsReview')
            );

            if ($needsReview !== null) {
                $query->where('needsReview', $needsReview);
            }

            $sale = $this->booleanFilter($request->input('sale'));

            if ($sale !== null) {
                $query->where('sale', $sale);
            }

            $latest = $this->booleanFilter($request->input('latest'));

            if ($latest !== null) {
                $query->where('isLatest', $latest);
            }

            if ($request->filled('parseSource')) {
                $query->where(
                    'parseSource',
                    $request->input('parseSource')
                );
            }

            $bids = $query
                ->orderByDesc('id')
                ->paginate($limit);

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => EggBidResource::collection($bids),
                'meta' => $this->meta($bids),
            ], 200);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load bids.',
                500,
                $e
            );
        }
    }

    /**
     * Update the quantity / price of a bid.
     */
    public function update(
        int $id,
        EggBidUpdateRequest $request
    ): JsonResponse {
        try {
            $bid = EggBid::query()->findOrFail($id);

            $validated = $request->validated();

            $bidQuantity = (float) $validated['bidQuantity'];
            $unitBidPrice = (float) $validated['unitBidPrice'];

            $bid->forceFill([
                'bidQuantity' => $bidQuantity,
                'unitBidPrice' => $unitBidPrice,
                'totalBidPrice' => round($unitBidPrice * $bidQuantity, 2),
                'editedBy' => Auth::id(),
            ])->save();

            return response()->json([
                'success' => true,
                'message' => 'Bid updated successfully.',
                'data' => new EggBidResource($this->loadBidRelations($bid)),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Bid not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to update bid.',
                500,
                $e
            );
        }
    }

    /**
     * Mark a bid as sold at its bid price.
     */
    public function sale(int $id): JsonResponse
    {
        try {
            $bid = EggBid::query()->findOrFail($id);

            $bid->forceFill([
                'sale' => true,
                'salePrice' => $bid->unitBidPrice,
                'status' => 'accepted',
                'editedBy' => Auth::id(),
            ])->save();

            return response()->json([
                'success' => true,
                'message' => 'Bid marked as sale.',
                'data' => new EggBidResource($this->loadBidRelations($bid)),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Bid not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to mark bid as sale.',
                500,
                $e
            );
        }
    }

    /**
     * Delete a bid and unlink the SMS message pointing at it.
     */
    public function destroy(int $id): JsonResponse
    {
        try {
            $bid = EggBid::query()->findOrFail($id);
            $wasLatest = (bool) $bid->isLatest;

            EggSmsMessage::query()
                ->where('bidId', $bid->id)
                ->update([
                    'bidId' => null,
                    'parseStatus' => 'unparsed',
                    'reviewedBy' => null,
                    'reviewedAt' => null,
                ]);

            $bid->delete();

            if ($wasLatest) {
                $previous = EggBid::query()
                    ->where('tenderId', $bid->tenderId)
                    ->where('tenderItemId', $bid->tenderItemId)
                    ->where('dealerId', $bid->dealerId)
                    ->orderByDesc('id')
                    ->first();

                if ($previous !== null) {
                    $previous->forceFill(['isLatest' => true])->save();
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Bid deleted.',
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('Bid not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to delete bid.',
                500,
                $e
            );
        }
    }

    /**
     * Load the relations used by the bid resource.
     */
    private function loadBidRelations(EggBid $bid): EggBid
    {
        return $bid->load([
            'tender:id,tenderCode',
            'tenderItem:id,tenderId,productId,unitOfferPrice,quantity',
            'tenderItem.product:id,productName,shortName',
            'dealer:id,tradeName,dealerCode,phone',
            'smsMessage:id,mobile,message,timeMo',
        ]);
    }

    /**
     * Parse a boolean query parameter, keeping "not provided" as null.
     */
    private function booleanFilter(mixed $value): ?bool
    {
        if ($value === null || $value === '') {
            return null;
        }

        return filter_var(
            $value,
            FILTER_VALIDATE_BOOLEAN,
            FILTER_NULL_ON_FAILURE
        );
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
