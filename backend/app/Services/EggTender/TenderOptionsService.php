<?php

namespace App\Services\EggTender;

use App\Models\Category;
use App\Models\Dealer;
use App\Models\EggTender;
use App\Models\Product;
use App\Models\Sector;
use InvalidArgumentException;

class TenderOptionsService
{
    public function forModule(string $key): array
    {
        $moduleKey = (string) config('egg_module.key', 'egg');

        if ($key !== $moduleKey) {
            throw new InvalidArgumentException("Unknown egg module: {$key}");
        }

        $category = Category::query()
            ->where('name', config('egg_module.category_name'))
            ->firstOrFail();

        $products = Product::query()
            ->where('status', 'approved')
            ->where('categoryId', $category->id)
            ->with(['unit:id,name', 'childCategory:id,childCategoryName'])
            ->orderBy('productName')
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'productName' => $product->productName,
                'shortName' => $product->shortName,
                'batchNo' => $product->batchNo,
                'unitName' => $product->unit?->name,
                'childCategoryName' => $product->childCategory?->childCategoryName,
            ])
            ->values()
            ->all();

        // The tender pool is every active dealer (all dealer groups); the form
        // narrows it by the dealerGroup shown on each row.
        $dealers = Dealer::query()
            ->where('status', 'active')
            ->with(['zone:id,zoneName'])
            ->orderBy('tradeName')
            ->get()
            ->map(fn (Dealer $dealer) => [
                'id' => $dealer->id,
                'tradeName' => $dealer->tradeName,
                'dealerCode' => $dealer->dealerCode,
                'dealerGroup' => $dealer->dealerGroup,
                'contactPerson' => $dealer->contactPerson,
                'phone' => $dealer->phone,
                'alterPhone' => $dealer->alterPhone,
                'zoneName' => $dealer->zone?->zoneName,
            ])
            ->values()
            ->all();

        return [
            'module' => [
                'key' => $moduleKey,
                'label' => config('egg_module.label'),
            ],
            'nextTenderCode' => EggTender::generateCode(),
            'replyTo' => config('egg_module.reply_to'),
            'products' => $products,
            'dealers' => $dealers,
            'sectors' => Sector::approved()->select('id', 'name')->orderBy('name')->get()->toArray(),
        ];
    }
}
