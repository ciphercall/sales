<?php

namespace App\Services\EggTender;

use App\Jobs\SendTenderSmsJob;
use App\Models\Category;
use App\Models\Dealer;
use App\Models\EggBid;
use App\Models\EggTender;
use App\Models\EggTenderDealer;
use App\Models\EggTenderItem;
use App\Models\EggTenderSmsHistory;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class EggTenderService
{
    private TenderSmsBodyGenerator $bodyGenerator;

    public function __construct(?TenderSmsBodyGenerator $bodyGenerator = null)
    {
        $this->bodyGenerator = $bodyGenerator ?? new TenderSmsBodyGenerator();
    }

    public function list(array $filters): LengthAwarePaginator
    {
        $limit = min(max((int) ($filters['limit'] ?? 50), 1), 500);

        $query = EggTender::query()
            ->with(['items', 'dealers', 'sector', 'addedByUser'])
            ->withCount(['items', 'dealers'])
            ->withSum('items', 'totalOfferPrice')
            ->withSum('items', 'quantity');

        if (!empty($filters['q'])) {
            $search = trim((string) $filters['q']);
            $query->where('tenderCode', 'ILIKE', "%{$search}%");
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['sectorId'])) {
            $query->where('sectorId', (int) $filters['sectorId']);
        }

        if (!empty($filters['dateFrom'])) {
            $query->whereDate('tenderDate', '>=', $filters['dateFrom']);
        }

        if (!empty($filters['dateTo'])) {
            $query->whereDate('tenderDate', '<=', $filters['dateTo']);
        }

        return $query->orderByDesc('id')
            ->paginate($limit, ['*'], 'page', (int) ($filters['page'] ?? 1))
            ->through(function (EggTender $tender) {
                $tender->setAttribute('totalOfferValue', (float) ($tender->items_sum_total_offer_price ?? 0));
                $tender->setAttribute('totalQuantity', (float) ($tender->items_sum_quantity ?? 0));

                return $tender;
            });
    }

    public function find(int $id): EggTender
    {
        return EggTender::query()
            ->with(['items.product', 'dealers.dealer', 'sector', 'bids'])
            ->findOrFail($id);
    }

    public function nextCode(): string
    {
        return EggTender::generateCode();
    }

    public function create(array $data): EggTender
    {
        return DB::transaction(function () use ($data) {
            $payload = $this->tenderPayload($data);
            $payload['tenderCode'] = EggTender::generateCode();
            $payload['tenderDate'] = $payload['tenderDate'] ?? now()->toDateString();
            $payload['categoryId'] = $payload['categoryId'] ?? $this->defaultCategoryId();

            if (empty($payload['categoryId'])) {
                throw new InvalidArgumentException('Egg tender category is not configured.');
            }

            $payload['status'] = $payload['status'] ?? 'draft';
            $payload['addedBy'] = auth()->id();

            $tender = EggTender::create($payload);

            $this->syncItems($tender, (array) ($data['items'] ?? []));
            $this->syncDealers($tender, (array) ($data['dealerIds'] ?? []));
            $this->applySmsBody($tender, $data);

            return $tender->load(['items.product', 'dealers.dealer', 'sector']);
        });
    }

    public function update(int $id, array $data): EggTender
    {
        return DB::transaction(function () use ($id, $data) {
            $tender = EggTender::query()->findOrFail($id);

            $payload = $this->tenderPayload($data);
            $payload['editedBy'] = auth()->id();

            $tender->update($payload);

            if (array_key_exists('items', $data)) {
                $this->syncItems($tender, (array) $data['items']);
            }

            if (array_key_exists('dealerIds', $data)) {
                $this->syncDealers($tender, (array) $data['dealerIds']);
            }

            $this->applySmsBody($tender->refresh(), $data);

            return $tender->load(['items.product', 'dealers.dealer', 'sector']);
        });
    }

    public function deleteDraft(int $id): void
    {
        DB::transaction(function () use ($id) {
            $tender = EggTender::query()->findOrFail($id);

            if ($tender->status !== 'draft') {
                throw new InvalidArgumentException('Only draft tenders can be deleted.');
            }

            EggBid::query()->where('tenderId', $tender->id)->delete();

            $tender->items()->delete();
            $tender->dealers()->delete();
            $tender->delete();
        });
    }

    public function changeStatus(int $id, string $status): EggTender
    {
        $tender = EggTender::query()->findOrFail($id);

        $tender->update([
            'status' => $status,
            'editedBy' => auth()->id(),
        ]);

        return $tender;
    }

    public function close(int $id): EggTender
    {
        $tender = EggTender::query()->findOrFail($id);

        $tender->update([
            'status' => 'closed',
            'closedAt' => now(),
            'closedBy' => auth()->id(),
            'editedBy' => auth()->id(),
        ]);

        return $tender;
    }

    public function finish(int $id): EggTender
    {
        $tender = EggTender::query()->findOrFail($id);

        $tender->update([
            'finished' => true,
            'editedBy' => auth()->id(),
        ]);

        return $tender;
    }

    public function selectPrice(int $tenderId, int $tenderItemId, float $price): EggTenderItem
    {
        $tender = EggTender::query()->findOrFail($tenderId);

        if ($tender->finished || $tender->status === 'closed') {
            throw new InvalidArgumentException('The tender is closed.');
        }

        $item = EggTenderItem::query()
            ->where('tenderId', $tenderId)
            ->findOrFail($tenderItemId);

        $item->update([
            'unitBidAcceptedPrice' => $price,
            'totalBidPrice' => round($price * (float) $item->quantity, 2),
        ]);

        return $item;
    }

    public function preview(array $data): string
    {
        return $this->bodyGenerator->generateForPreview($data);
    }

    public function smsPreview(int $tenderId): string
    {
        $tender = EggTender::query()
            ->with(['items.product', 'sector'])
            ->findOrFail($tenderId);

        return $this->bodyGenerator->generate($tender, $tender->items, $tender->sector?->name);
    }

    /**
     * The job's handle() is called directly so the caller receives the summary;
     * the job still implements ShouldQueue for future queued dispatch.
     */
    public function sendSms(int $tenderId, bool $force = false): array
    {
        return (new SendTenderSmsJob($tenderId, $force))->handle();
    }

    public function bidBoard(int $tenderId): array
    {
        $tender = EggTender::query()
            ->with(['items.product', 'dealers.dealer', 'sector', 'addedByUser'])
            ->findOrFail($tenderId);

        $bids = EggBid::query()
            ->with(['dealer', 'tenderItem.product', 'smsMessage'])
            ->where('tenderId', $tenderId)
            ->where('isLatest', true)
            ->orderByDesc('unitBidPrice')
            ->orderByDesc('id')
            ->get();

        $aggregates = EggBid::query()
            ->where('tenderId', $tenderId)
            ->selectRaw('"tenderItemId", count(*) as bids_count, max("unitBidPrice") as highest_bid, sum("totalBidPrice") as bids_total_value')
            ->groupBy('tenderItemId')
            ->get()
            ->keyBy('tenderItemId');

        $items = $tender->items->map(function (EggTenderItem $item) use ($aggregates) {
            $aggregate = $aggregates->get($item->id);

            return [
                'id' => $item->id,
                'productId' => $item->productId,
                'productName' => $item->product?->productName,
                'shortName' => $item->product?->shortName,
                'unitId' => $item->unitId,
                'unitOfferPrice' => (float) $item->unitOfferPrice,
                'quantity' => (float) $item->quantity,
                'totalOfferPrice' => (float) $item->totalOfferPrice,
                'unitBidAcceptedPrice' => (float) $item->unitBidAcceptedPrice,
                'acceptedTotalPrice' => (float) $item->totalBidPrice,
                'highestBid' => (float) ($aggregate->highest_bid ?? 0),
                'bidsCount' => (int) ($aggregate->bids_count ?? 0),
                'totalBidPrice' => (float) $item->totalBidPrice,
                'bidsTotalValue' => round((float) ($aggregate->bids_total_value ?? 0), 2),
            ];
        })->values()->all();

        return [
            'tender' => $tender,
            'items' => $items,
            'bids' => $bids,
            'bidsCount' => (int) $aggregates->sum('bids_count'),
        ];
    }

    public function smsHistory(int $tenderId, array $filters): LengthAwarePaginator
    {
        $limit = min(max((int) ($filters['limit'] ?? 50), 1), 500);

        return EggTenderSmsHistory::query()
            ->with(['dealer', 'sentByUser'])
            ->where('tenderId', $tenderId)
            ->when(!empty($filters['status']), fn ($query) => $query->where('status', $filters['status']))
            ->orderByDesc('id')
            ->paginate($limit, ['*'], 'page', (int) ($filters['page'] ?? 1));
    }

    private function tenderPayload(array $data): array
    {
        $fields = [
            'tenderDate',
            'categoryId',
            'sectorId',
            'bidStartAt',
            'bidEndAt',
            'contactTimeFrom',
            'contactTimeTo',
            'replyTo',
            'status',
            'finished',
            'smsBody',
            'showUpcoming',
        ];

        $payload = [];

        foreach ($fields as $field) {
            if (array_key_exists($field, $data)) {
                $payload[$field] = $data[$field];
            }
        }

        return $payload;
    }

    private function defaultCategoryId(): ?int
    {
        return Category::query()
            ->where('name', config('egg_module.category_name'))
            ->value('id');
    }

    private function applySmsBody(EggTender $tender, array $data): void
    {
        if (!empty($data['smsBody'])) {
            return;
        }

        $tender->loadMissing(['items.product', 'sector']);

        $tender->forceFill([
            'smsBody' => $this->bodyGenerator->generate($tender, $tender->items, $tender->sector?->name),
        ])->save();
    }

    private function syncItems(EggTender $tender, array $items): void
    {
        $keepIds = [];

        foreach ($items as $item) {
            $productId = (int) ($item['productId'] ?? 0);

            if ($productId <= 0) {
                continue;
            }

            $unitPrice = (float) ($item['unitOfferPrice'] ?? 0);
            $quantity = (float) ($item['quantity'] ?? 0);

            $attributes = [
                'unitId' => $item['unitId'] ?? Product::query()->whereKey($productId)->value('unitId'),
                'unitOfferPrice' => $unitPrice,
                'quantity' => $quantity,
                'totalOfferPrice' => round($unitPrice * $quantity, 2),
            ];

            $existing = EggTenderItem::withTrashed()
                ->where('tenderId', $tender->id)
                ->where('productId', $productId)
                ->first();

            if ($existing !== null) {
                if ($existing->trashed()) {
                    $existing->restore();
                }

                $existing->update($attributes);
                $keepIds[] = $existing->id;

                continue;
            }

            $created = EggTenderItem::create($attributes + [
                'tenderId' => $tender->id,
                'productId' => $productId,
            ]);

            $keepIds[] = $created->id;
        }

        $removed = EggTenderItem::query()->where('tenderId', $tender->id);

        if ($keepIds !== []) {
            $removed->whereNotIn('id', $keepIds);
        }

        $removed->delete();
    }

    private function syncDealers(EggTender $tender, array $dealerIds): void
    {
        $ids = [];

        foreach ($dealerIds as $dealerId) {
            $dealerId = (int) $dealerId;

            if ($dealerId > 0 && !in_array($dealerId, $ids, true)) {
                $ids[] = $dealerId;
            }
        }

        if ($ids !== []) {
            $ids = Dealer::query()
                ->whereIn('id', $ids)
                ->where('status', 'active')
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();
        }

        $removed = EggTenderDealer::query()->where('tenderId', $tender->id);

        if ($ids !== []) {
            $removed->whereNotIn('dealerId', $ids);
        }

        $removed->delete();

        foreach ($ids as $dealerId) {
            EggTenderDealer::firstOrCreate([
                'tenderId' => $tender->id,
                'dealerId' => $dealerId,
            ]);
        }
    }
}
