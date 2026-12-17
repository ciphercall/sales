<?php

namespace Tests\Feature;

use App\Models\FeedOrder;
use Tests\TestCase;

class PublicFeedPosTest extends TestCase
{
    public function test_sectors_endpoint_is_public(): void
    {
        $this->getJson('/api/public/feed-order-sectors')
            ->assertOk()
            ->assertJsonStructure(['message', 'data']);
    }

    public function test_categories_endpoint_is_public_and_returns_tree(): void
    {
        $response = $this->getJson('/api/public/feed-order-categories')
            ->assertOk()
            ->assertJsonStructure(['message', 'data']);

        foreach ($response->json('data') as $category) {
            $this->assertArrayHasKey('id', $category);
            $this->assertArrayHasKey('name', $category);
            $this->assertArrayHasKey('subCategories', $category);

            foreach ($category['subCategories'] as $subCategory) {
                $this->assertArrayHasKey('childCategories', $subCategory);
            }
        }
    }

    public function test_orders_endpoint_is_public_and_defaults_to_last_30_days(): void
    {
        $response = $this->getJson('/api/public/feed-orders/pos?limit=2')
            ->assertOk()
            ->assertJsonStructure([
                'message',
                'data',
                'meta' => [
                    'current_page',
                    'last_page',
                    'per_page',
                    'total',
                    'approved_orders_count',
                    'unique_selling_dealers',
                    'start_date',
                    'end_date',
                ],
            ]);

        $meta = $response->json('meta');

        $this->assertSame(now()->subDays(29)->toDateString(), $meta['start_date']);
        $this->assertSame(now()->toDateString(), $meta['end_date']);
    }

    public function test_orders_endpoint_only_returns_approved_feed_orders(): void
    {
        $response = $this->getJson('/api/public/feed-orders/pos?limit=25')->assertOk();

        $rows = $response->json('data');
        $this->assertIsArray($rows);

        foreach ($rows as $row) {
            $this->assertSame('approved', $row['status']);
            $this->assertArrayHasKey('feedId', $row);
            $this->assertArrayHasKey('items', $row);
            $this->assertArrayHasKey('totalQuantity', $row);
            $this->assertArrayNotHasKey('totalAmount', $row);
            $this->assertArrayNotHasKey('dueAmount', $row);
        }
    }

    public function test_orders_can_be_filtered_by_sector_name(): void
    {
        $sector = collect($this->getJson('/api/public/feed-order-sectors')->json('data'))->first();

        if (! $sector) {
            $this->markTestSkipped('No feed sales points available.');
        }

        $rows = $this->getJson('/api/public/feed-orders/pos?limit=10&sector=' . urlencode($sector['name']))
            ->assertOk()
            ->json('data');

        foreach ($rows as $row) {
            $this->assertSame($sector['id'], $row['sector']['id']);
        }
    }

    public function test_detail_matches_web_pos_calculations(): void
    {
        $order = FeedOrder::query()
            ->where('saleCategoryId', 5)
            ->where('status', 'approved')
            ->whereHas('feedDetails')
            ->orderByDesc('id')
            ->first();

        if (! $order) {
            $this->markTestSkipped('No approved feed order with line items available.');
        }

        $response = $this->getJson('/api/public/feed-orders/pos/' . $order->id)
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'company',
                    'order',
                    'sector',
                    'dealer',
                    'driver',
                    'items',
                    'totals',
                ],
            ]);

        $data = $response->json('data');
        $totals = $data['totals'];

        $this->assertSame($order->feedId, $data['order']['feedId']);
        $this->assertSame('approved', $data['order']['status']);
        $this->assertCount($order->feedDetails->count(), $data['items']);

        $itemBagTotal = collect($data['items'])->sum('bagQty');
        $itemQtyTotal = collect($data['items'])->sum('qty');
        $this->assertEqualsWithDelta(round($itemBagTotal, 2), $totals['totalBagQuantity'], 0.01);
        $this->assertEqualsWithDelta($itemQtyTotal, $totals['totalQuantity'], 0.01);
    }

    public function test_detail_carries_no_money_at_all(): void
    {
        $order = FeedOrder::query()
            ->where('saleCategoryId', 5)
            ->where('status', 'approved')
            ->whereHas('feedDetails')
            ->orderByDesc('id')
            ->first();

        if (! $order) {
            $this->markTestSkipped('No approved feed order with line items available.');
        }

        $data = $this->getJson('/api/public/feed-orders/pos/' . $order->id)
            ->assertOk()
            ->json('data');

        $moneyTotals = [
            'subTotal', 'discount', 'fDiscount', 'discountTotal', 'vatPercent', 'totalTax',
            'othersCost', 'transportCost', 'depotCost', 'advanceAmount', 'totalAmount',
            'dueAmount', 'returnAmount', 'netAmount', 'amountInWords',
        ];

        foreach ($moneyTotals as $key) {
            $this->assertArrayNotHasKey($key, $data['totals'], "totals.$key must not be exposed.");
        }

        foreach ($data['items'] as $item) {
            $this->assertArrayNotHasKey('salePrice', $item);
            $this->assertArrayNotHasKey('tradePrice', $item);
            $this->assertArrayNotHasKey('amount', $item);
            $this->assertArrayHasKey('qty', $item);
            $this->assertArrayHasKey('bagQty', $item);
        }
    }

    public function test_detail_returns_404_for_non_approved_order(): void
    {
        $order = FeedOrder::query()
            ->where('saleCategoryId', 5)
            ->where('status', '!=', 'approved')
            ->first();

        if (! $order) {
            $this->markTestSkipped('No non-approved feed order available.');
        }

        $this->getJson('/api/public/feed-orders/pos/' . $order->id)->assertNotFound();
    }

    public function test_existing_feed_orders_route_still_requires_a_token(): void
    {
        $this->getJson('/api/v2/feed-orders')->assertUnauthorized();
    }
}
