<?php

namespace App\Http\Controllers\Api\EggTender;

use App\Http\Controllers\Controller;
use App\Http\Requests\EggTender\EggMessageResolveBidRequest;
use App\Http\Resources\EggTender\EggBidResource;
use App\Http\Resources\EggTender\EggSmsMessageResource;
use App\Http\Resources\EggTender\EggTenderSmsHistoryResource;
use App\Models\EggSmsMessage;
use App\Models\EggTenderSmsHistory;
use App\Services\Sms\BidReplyProcessor;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Throwable;

class EggMessageController extends Controller
{
    /**
     * Inbound SMS messages with filters, search and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $limit = min(
                max((int) $request->input('limit', 50), 1),
                500
            );

            $query = EggSmsMessage::query()
                ->with([
                    'dealer:id,tradeName,dealerCode,phone',
                    'tender:id,tenderCode',
                    'tenderItem:id,tenderId,productId',
                    'tenderItem.product:id,productName,shortName',
                    'bid',
                ]);

            if ($request->filled('q')) {
                $search = trim((string) $request->input('q'));

                $query->where(function ($subQuery) use ($search) {
                    $subQuery
                        ->orWhere('mobile', 'ILIKE', "%{$search}%")
                        ->orWhere('message', 'ILIKE', "%{$search}%")
                        ->orWhereHas(
                            'dealer',
                            function ($dealerQuery) use ($search) {
                                $dealerQuery
                                    ->where('tradeName', 'ILIKE', "%{$search}%")
                                    ->orWhere('phone', 'ILIKE', "%{$search}%");
                            }
                        );
                });
            }

            if ($request->filled('dateFrom')) {
                $query->whereDate(
                    'timeMo',
                    '>=',
                    $request->input('dateFrom')
                );
            }

            if ($request->filled('dateTo')) {
                $query->whereDate(
                    'timeMo',
                    '<=',
                    $request->input('dateTo')
                );
            }

            if ($request->filled('parseStatus')) {
                $query->where(
                    'parseStatus',
                    $request->input('parseStatus')
                );
            }

            if ($request->filled('tenderId')) {
                $query->where('tenderId', (int) $request->input('tenderId'));
            }

            if ($request->filled('dealerId')) {
                $query->where('dealerId', (int) $request->input('dealerId'));
            }

            $messages = $query
                ->orderByDesc('timeMo')
                ->orderByDesc('id')
                ->paginate($limit);

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => EggSmsMessageResource::collection($messages),
                'meta' => $this->meta($messages),
            ], 200);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load SMS messages.',
                500,
                $e
            );
        }
    }

    /**
     * Single inbound SMS message with its parsed bid.
     */
    public function show(int $id): JsonResponse
    {
        try {
            $message = EggSmsMessage::query()
                ->with([
                    'dealer:id,tradeName,dealerCode,phone',
                    'tender:id,tenderCode',
                    'tenderItem:id,tenderId,productId',
                    'tenderItem.product:id,productName,shortName',
                    'bid',
                ])
                ->findOrFail($id);

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => new EggSmsMessageResource($message),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse('SMS message not found.', 404, $e);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load SMS message.',
                500,
                $e
            );
        }
    }

    /**
     * Pull the unread replies from the gateway right now.
     */
    public function fetchNow(): JsonResponse
    {
        try {
            Artisan::call('egg:fetch-sms-replies');

            return response()->json([
                'success' => true,
                'message' => 'Messages fetched.',
                'data' => [
                    'output' => Artisan::output(),
                ],
            ], 200);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to fetch SMS messages.',
                500,
                $e
            );
        }
    }

    /**
     * Global outbound SMS history (not tied to a single tender).
     */
    public function smsHistory(Request $request): JsonResponse
    {
        try {
            $limit = min(
                max((int) $request->input('limit', 50), 1),
                500
            );

            $query = EggTenderSmsHistory::query()
                ->with([
                    'tender:id,tenderCode',
                    'dealer:id,tradeName,dealerCode',
                    'sentByUser:id,name',
                ]);

            if ($request->filled('tenderId')) {
                $query->where('tenderId', (int) $request->input('tenderId'));
            }

            if ($request->filled('dealerId')) {
                $query->where('dealerId', (int) $request->input('dealerId'));
            }

            if ($request->filled('status')) {
                $query->where('status', $request->input('status'));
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

            $history = $query
                ->orderByDesc('id')
                ->paginate($limit);

            return response()->json([
                'success' => true,
                'message' => 'Success!',
                'data' => EggTenderSmsHistoryResource::collection($history),
                'meta' => $this->meta($history),
            ], 200);
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to load SMS history.',
                500,
                $e
            );
        }
    }

    /**
     * Manually resolve an unparsed message into a bid.
     */
    public function resolveBid(
        int $id,
        EggMessageResolveBidRequest $request,
        BidReplyProcessor $processor
    ): JsonResponse {
        try {
            $message = EggSmsMessage::query()->findOrFail($id);

            $bid = $processor->resolveManually(
                $message,
                $request->validated(),
                (int) (auth()->id() ?? 0)
            );

            $bid->load([
                'tender:id,tenderCode',
                'tenderItem:id,tenderId,productId,unitOfferPrice,quantity',
                'tenderItem.product:id,productName,shortName',
                'dealer:id,tradeName,dealerCode,phone',
                'smsMessage:id,mobile,message,timeMo',
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Bid saved and message flag cleared.',
                'data' => new EggBidResource($bid),
            ], 200);
        } catch (ModelNotFoundException $e) {
            return $this->errorResponse(
                'SMS message, tender item or dealer not found.',
                404,
                $e
            );
        } catch (Throwable $e) {
            return $this->errorResponse(
                'Failed to resolve bid.',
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
