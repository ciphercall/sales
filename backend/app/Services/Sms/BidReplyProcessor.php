<?php

namespace App\Services\Sms;

use App\Models\Dealer;
use App\Models\EggBid;
use App\Models\EggSmsMessage;
use App\Models\EggTender;
use App\Models\EggTenderDealer;
use App\Models\EggTenderItem;
use App\Services\Sms\Contracts\BidReplyParser;
use App\Services\Sms\Dto\SmsReplyContext;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

class BidReplyProcessor
{
    private BidReplyParser $parser;

    private MramSmsService $sms;

    public function __construct(?BidReplyParser $parser = null, ?MramSmsService $smsService = null)
    {
        $this->parser = $parser ?? app(BidReplyParser::class);
        $this->sms = $smsService ?? app(MramSmsService::class);
    }

    public function process(EggSmsMessage $message): ?EggBid
    {
        return DB::transaction(function () use ($message) {
            $dealer = $this->resolveDealer($message);

            if ($dealer === null) {
                $message->forceFill(['parseStatus' => 'no_dealer'])->save();

                return null;
            }

            $minConfidence = (int) config('egg_module.parser.min_confidence', 60);
            [$tenders, $notifiedIds] = $this->candidateTenders($message, $dealer);

            $context = new SmsReplyContext(
                $dealer->id,
                $this->contextTenders($tenders, $notifiedIds),
                $minConfidence
            );

            $reply = $this->parser->parse((string) $message->message, $context);

            $message->forceFill([
                'dealerId' => $dealer->id,
                'tenderId' => $reply->tenderId,
                'tenderItemId' => $reply->tenderItemId,
                'price' => $reply->unitBidPrice,
                'qty' => $reply->bidQuantity,
                'parseConfidence' => $reply->confidence,
                'parseNotes' => json_encode([
                    'notes' => $reply->notes,
                    'normalized' => $reply->normalizedMessage,
                ]),
            ]);

            if ($reply->tenderId === null) {
                $message->parseStatus = 'no_tender';
                $message->save();

                return null;
            }

            $item = $reply->tenderItemId === null
                ? null
                : $this->findItem($tenders, $reply->tenderId, $reply->tenderItemId);

            if (
                $item === null
                || !$reply->hasValues()
                || (float) $reply->unitBidPrice <= 0
                || (float) $reply->bidQuantity <= 0
            ) {
                $message->parseStatus = 'unparsed';
                $message->save();

                return null;
            }

            EggBid::query()
                ->where('tenderId', $reply->tenderId)
                ->where('tenderItemId', $item->id)
                ->where('dealerId', $dealer->id)
                ->where('isLatest', true)
                ->update(['isLatest' => false]);

            $tender = $tenders->firstWhere('id', $reply->tenderId);
            $tenderStatus = strtolower((string) ($tender->status ?? ''));

            $reviewNotes = [];
            $needsReview = $reply->confidence < $minConfidence || $tenderStatus === 'closed';

            if ($tenderStatus === 'closed') {
                $reviewNotes[] = 'tender_closed';
            }

            if ($reply->unitBidPrice < (float) $item->unitOfferPrice) {
                $needsReview = true;
                $reviewNotes[] = 'below_offer_price';
            }

            if ($reply->bidQuantity > (float) $item->quantity) {
                $needsReview = true;
                $reviewNotes[] = 'above_tender_quantity';
            }

            $bid = EggBid::create([
                'tenderId' => $reply->tenderId,
                'tenderItemId' => $item->id,
                'dealerId' => $dealer->id,
                'smsMessageId' => $message->id,
                'offerQuantity' => $item->quantity,
                'unitOfferPrice' => $item->unitOfferPrice,
                'bidQuantity' => $reply->bidQuantity,
                'unitBidPrice' => $reply->unitBidPrice,
                'totalBidPrice' => round($reply->unitBidPrice * $reply->bidQuantity, 2),
                'status' => 'pending',
                'isLatest' => true,
                'parseSource' => $reply->source,
                'parseConfidence' => $reply->confidence,
                'parseNotes' => json_encode(array_merge($reply->notes, $reviewNotes)),
                'needsReview' => $needsReview,
                'rawReply' => $message->message,
            ]);

            $message->forceFill([
                'parseStatus' => $needsReview ? 'review' : 'parsed',
                'bidId' => $bid->id,
            ])->save();

            return $bid;
        });
    }

    public function resolveManually(EggSmsMessage $message, array $data, int $userId): EggBid
    {
        return DB::transaction(function () use ($message, $data, $userId) {
            $tenderItemId = (int) $data['tenderItemId'];
            $dealerId = (int) $data['dealerId'];
            $unitBidPrice = (float) $data['unitBidPrice'];
            $bidQuantity = (float) $data['bidQuantity'];

            $item = EggTenderItem::query()
                ->where('tenderId', (int) $data['tenderId'])
                ->findOrFail($tenderItemId);

            EggBid::query()
                ->where('tenderItemId', $tenderItemId)
                ->where('dealerId', $dealerId)
                ->where('isLatest', true)
                ->update(['isLatest' => false]);

            $attributes = [
                'tenderId' => (int) $data['tenderId'],
                'tenderItemId' => $tenderItemId,
                'dealerId' => $dealerId,
                'offerQuantity' => $item->quantity,
                'unitOfferPrice' => $item->unitOfferPrice,
                'bidQuantity' => $bidQuantity,
                'unitBidPrice' => $unitBidPrice,
                'totalBidPrice' => round($unitBidPrice * $bidQuantity, 2),
                'isLatest' => true,
                'parseSource' => 'manual',
                'needsReview' => false,
                'parseNotes' => null,
                'editedBy' => $userId,
            ];

            $bid = $message->bidId ? EggBid::query()->find($message->bidId) : null;

            if ($bid !== null) {
                $bid->update($attributes);
            } else {
                $bid = EggBid::create($attributes + [
                    'smsMessageId' => $message->id,
                    'status' => 'pending',
                    'rawReply' => $message->message,
                ]);
            }

            $message->forceFill([
                'tenderId' => (int) $data['tenderId'],
                'tenderItemId' => $tenderItemId,
                'dealerId' => $dealerId,
                'price' => $unitBidPrice,
                'qty' => $bidQuantity,
                'parseStatus' => 'parsed',
                'bidId' => $bid->id,
                'reviewedBy' => $userId,
                'reviewedAt' => now(),
            ])->save();

            return $bid->refresh();
        });
    }

    public function ingestReply(array $reply): EggSmsMessage
    {
        $mobile = $reply['mobile'] ?? null;
        $message = (string) ($reply['message'] ?? '');

        $mobileNormalized = $this->sms->normalizeBdMobile($reply['mobileNormalized'] ?? null)
            ?? $this->sms->normalizeBdMobile($mobile === null ? null : (string) $mobile)
            ?? '';

        $timeMo = $this->toDateTime($reply['timeMo'] ?? null);

        return EggSmsMessage::query()->firstOrCreate(
            [
                'mobileNormalized' => $mobileNormalized,
                'timeMo' => $timeMo,
                'messageHash' => md5($message),
            ],
            [
                'mobile' => $mobile === null ? null : (string) $mobile,
                'message' => $message,
                'replyNumber' => $reply['replyNumber'] ?? null,
            ]
        );
    }

    private function resolveDealer(EggSmsMessage $message): ?Dealer
    {
        $normalized = $message->mobileNormalized ?: $this->sms->normalizeBdMobile($message->mobile);

        if ($normalized === null || $normalized === '') {
            return null;
        }

        $variants = $this->phoneVariants($normalized);

        // Any active dealer may reply; dealers.phone is globally unique, so at
        // most one dealer can match the inbound number.
        return Dealer::query()
            ->where('status', 'active')
            ->where(function ($query) use ($variants) {
                $query->whereIn('phone', $variants);

                if ($this->dealersHaveAlterPhone()) {
                    $query->orWhereIn('alterPhone', $variants);
                }
            })
            ->first();
    }

    /**
     * The stored dealer phone can be 8801…, 01…, 1… or +8801…; query all forms.
     */
    private function phoneVariants(string $normalized): array
    {
        $variants = [$normalized];

        if (str_starts_with($normalized, '880')) {
            $tail = substr($normalized, 3);
            $variants[] = '0' . $tail;
            $variants[] = $tail;
            $variants[] = '+' . $normalized;
        }

        return array_values(array_unique($variants));
    }

    private function dealersHaveAlterPhone(): bool
    {
        static $hasColumn = null;

        if ($hasColumn === null) {
            $hasColumn = Schema::hasColumn('dealers', 'alterPhone');
        }

        return $hasColumn;
    }

    private function candidateTenders(EggSmsMessage $message, Dealer $dealer): array
    {
        $lookbackDays = (int) config('egg_module.parser.lookback_days', 7);

        $notifiedIds = EggTenderDealer::query()
            ->where('dealerId', $dealer->id)
            ->whereNotNull('notifiedAt')
            ->pluck('tenderId')
            ->all();

        $tenders = EggTender::query()
            ->with(['items.product'])
            ->where(function ($query) use ($lookbackDays, $message) {
                $query->where('bidEndAt', '>=', now()->subDays($lookbackDays));

                if ($message->tenderId) {
                    $query->orWhere('id', $message->tenderId);
                }
            })
            ->orderByDesc('id')
            ->get();

        $tenders = $tenders
            ->sortByDesc(fn (EggTender $tender) => in_array($tender->id, $notifiedIds, true) ? 1 : 0)
            ->values();

        return [$tenders, $notifiedIds];
    }

    private function contextTenders(Collection $tenders, array $notifiedIds): array
    {
        return $tenders->map(fn (EggTender $tender) => [
            'id' => $tender->id,
            'code' => $tender->tenderCode,
            'status' => $tender->status,
            'finished' => (bool) $tender->finished,
            'notified' => in_array($tender->id, $notifiedIds, true),
            'items' => $tender->items->map(fn (EggTenderItem $item) => [
                'id' => $item->id,
                'productId' => $item->productId,
                'productName' => $item->product?->productName,
                'shortName' => $item->product?->shortName,
                'batchNo' => $item->product?->batchNo,
                'unitOfferPrice' => (float) $item->unitOfferPrice,
                'quantity' => (float) $item->quantity,
            ])->all(),
        ])->all();
    }

    private function findItem(Collection $tenders, int $tenderId, int $tenderItemId): ?EggTenderItem
    {
        $tender = $tenders->firstWhere('id', $tenderId);

        if ($tender === null) {
            return null;
        }

        return $tender->items->firstWhere('id', $tenderItemId);
    }

    private function toDateTime(mixed $value): ?Carbon
    {
        if ($value === null || (is_string($value) && trim($value) === '')) {
            return null;
        }

        if ($value instanceof \DateTimeInterface) {
            return Carbon::instance($value);
        }

        try {
            return Carbon::parse((string) $value);
        } catch (Throwable $e) {
            return null;
        }
    }
}
