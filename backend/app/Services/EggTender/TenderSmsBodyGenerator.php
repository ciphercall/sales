<?php

namespace App\Services\EggTender;

use App\Models\EggTender;
use App\Models\EggTenderItem;
use App\Models\Product;
use App\Models\Sector;
use Carbon\Carbon;
use Throwable;

class TenderSmsBodyGenerator
{
    public function generate(EggTender $tender, $items, ?string $sectorName): string
    {
        $rows = [];

        foreach ($items as $item) {
            $rows[] = [
                'name' => $this->productName($item),
                'price' => $this->priceLabel($this->attribute($item, 'unitOfferPrice')),
                'qty' => $this->qtyLabel($this->attribute($item, 'quantity')),
            ];
        }

        return $this->build(
            $tender->tenderDate ? Carbon::parse($tender->tenderDate) : Carbon::now(),
            (string) config('egg_module.label', 'Demo Egg'),
            (string) $tender->tenderCode,
            $rows,
            $sectorName ?? $tender->sector?->name,
            $tender->contactTimeFrom,
            $tender->contactTimeTo,
            $tender->replyTo ?: (string) config('egg_module.reply_to')
        );
    }

    public function generateForPreview(array $data): string
    {
        $items = array_values($data['items'] ?? []);
        $names = $this->previewNames($items);
        $rows = [];

        foreach ($items as $index => $item) {
            $rows[] = [
                'name' => $names[$index] ?? '',
                'price' => $this->priceLabel($item['unitOfferPrice'] ?? 0),
                'qty' => $this->qtyLabel($item['quantity'] ?? 0),
            ];
        }

        $tenderDate = !empty($data['tenderDate']) ? Carbon::parse($data['tenderDate']) : Carbon::now();
        $sectorName = $data['sectorName'] ?? $this->sectorName($data['sectorId'] ?? null);
        $code = $data['tenderCode'] ?? EggTender::generateCode();

        return $this->build(
            $tenderDate,
            (string) config('egg_module.label', 'Demo Egg'),
            (string) $code,
            $rows,
            $sectorName,
            $data['contactTimeFrom'] ?? null,
            $data['contactTimeTo'] ?? null,
            $data['replyTo'] ?? (string) config('egg_module.reply_to')
        );
    }

    private function build(
        Carbon $date,
        string $label,
        string $code,
        array $rows,
        ?string $sectorName,
        ?string $contactTimeFrom,
        ?string $contactTimeTo,
        ?string $replyTo
    ): string {
        if ($rows === []) {
            $rows[] = ['name' => '-', 'price' => $this->priceLabel(0), 'qty' => $this->qtyLabel(0)];
        }

        $place = trim((string) $sectorName) === '' ? '-' : trim((string) $sectorName);
        $contact = $this->timeLabel($contactTimeFrom) . '-' . $this->timeLabel($contactTimeTo);
        $reply = trim((string) $replyTo) === '' ? '-' : trim((string) $replyTo);

        if (count($rows) === 1) {
            $row = $rows[0];

            return sprintf(
                '%s (%s) [%s] Price=%s qty=%s Place %s Contact Time %s Reply Example: %s %s %s %s Reply TO:%s',
                $date->format('d/m/Y'),
                $label,
                $code,
                $row['price'],
                $row['qty'],
                $place,
                $contact,
                $code,
                $row['name'],
                $row['price'],
                $row['qty'],
                $reply
            );
        }

        $list = [];

        foreach ($rows as $row) {
            $list[] = sprintf('%s Price=%s qty=%s', $row['name'], $row['price'], $row['qty']);
        }

        return sprintf(
            '%s (%s) [%s] %s Place %s Contact Time %s Reply Example: %s %s %s %s Reply TO:%s',
            $date->format('d/m/Y'),
            $label,
            $code,
            implode('; ', $list),
            $place,
            $contact,
            $code,
            $rows[0]['name'],
            $rows[0]['price'],
            $rows[0]['qty'],
            $reply
        );
    }

    private function previewNames(array $items): array
    {
        $missingIds = [];

        foreach ($items as $item) {
            if (trim((string) ($item['shortName'] ?? $item['productName'] ?? '')) === '' && !empty($item['productId'])) {
                $missingIds[] = (int) $item['productId'];
            }
        }

        $products = $missingIds === []
            ? collect()
            : Product::query()->whereIn('id', $missingIds)->get()->keyBy('id');

        $names = [];

        foreach ($items as $index => $item) {
            $name = trim((string) ($item['shortName'] ?? $item['productName'] ?? ''));

            if ($name === '' && !empty($item['productId'])) {
                $product = $products->get((int) $item['productId']);

                if ($product !== null) {
                    $name = trim((string) ($product->shortName ?: $product->productName));
                }
            }

            $names[$index] = $name;
        }

        return $names;
    }

    private function sectorName(mixed $sectorId): ?string
    {
        if (empty($sectorId)) {
            return null;
        }

        return Sector::query()->whereKey((int) $sectorId)->value('name');
    }

    private function productName(mixed $item): string
    {
        if ($item instanceof EggTenderItem) {
            $shortName = trim((string) ($item->product?->shortName ?? ''));

            return $shortName !== '' ? $shortName : trim((string) ($item->product?->productName ?? ''));
        }

        if (is_array($item)) {
            return trim((string) ($item['shortName'] ?? $item['productName'] ?? ''));
        }

        return '';
    }

    private function attribute(mixed $item, string $key): float
    {
        if (is_array($item)) {
            return (float) ($item[$key] ?? 0);
        }

        if (is_object($item)) {
            return (float) ($item->{$key} ?? 0);
        }

        return 0.0;
    }

    private function priceLabel(mixed $value): string
    {
        return number_format((float) $value, 2, '.', '');
    }

    private function qtyLabel(mixed $value): string
    {
        $qty = (float) $value;

        if (floor($qty) == $qty) {
            return (string) (int) $qty;
        }

        return number_format($qty, 2, '.', '');
    }

    private function timeLabel(?string $time): string
    {
        $value = trim((string) $time);

        if ($value === '') {
            return '-';
        }

        $normalized = preg_replace('/^(\d{1,2})[.](\d{2})$/', '$1:$2', $value) ?? $value;

        try {
            return Carbon::parse($normalized)->format('h.i A');
        } catch (Throwable $e) {
            return $value;
        }
    }
}
