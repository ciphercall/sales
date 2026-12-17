<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * Contract tests for the HRM → sales integration surface.
 *
 * These run against the real staging database (phpunit.xml keeps the default
 * connection), so they only assert what can be proven without inventing data:
 * the guard, the scope requirement, and the response envelope. Data-dependent
 * scoping is verified end-to-end from HRM's MobileSalesProxyTest, which seeds
 * its own rows.
 */
class IntegrationFeedPosTest extends TestCase
{
    private const TOKEN = 'test-integration-token';

    protected function setUp(): void
    {
        parent::setUp();

        config(['integration.service_token' => self::TOKEN]);
    }

    public function test_unconfigured_token_denies_every_request(): void
    {
        config(['integration.service_token' => null]);

        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-orders/pos')
            ->assertStatus(401)
            ->assertJson(['success' => false]);
    }

    public function test_missing_token_is_unauthorized(): void
    {
        $this->getJson('/api/integration/feed-orders/pos')
            ->assertStatus(401)
            ->assertJson(['success' => false]);
    }

    public function test_wrong_token_is_unauthorized(): void
    {
        $this->withToken('not-the-token')
            ->getJson('/api/integration/feed-orders/pos')
            ->assertStatus(401);
    }

    public function test_orders_require_an_explicit_scope(): void
    {
        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-orders/pos')
            ->assertStatus(422)
            ->assertJson(['success' => false])
            ->assertJsonStructure(['errors' => ['scope']]);
    }

    public function test_sectors_require_an_explicit_scope(): void
    {
        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-order-sectors')
            ->assertStatus(422);
    }

    public function test_persons_require_an_explicit_scope(): void
    {
        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-orders/persons')
            ->assertStatus(422);
    }

    public function test_orders_accept_an_employee_scope(): void
    {
        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-orders/pos?employeeId=1&limit=2')
            ->assertOk()
            ->assertJsonStructure([
                'success',
                'message',
                'data',
                'meta' => [
                    'current_page',
                    'last_page',
                    'per_page',
                    'total',
                    'approved_orders_count',
                    'unique_selling_dealers',
                ],
            ]);
    }

    public function test_unknown_depot_returns_no_orders(): void
    {
        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-orders/pos?sectorCodes[]=999999&limit=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 0)
            ->assertJsonCount(0, 'data');
    }

    public function test_order_detail_is_not_visible_outside_the_scope(): void
    {
        $this->withToken(self::TOKEN)
            ->getJson('/api/integration/feed-orders/pos/1?sectorCodes[]=999999')
            ->assertStatus(404)
            ->assertJson(['success' => false]);
    }

    public function test_public_route_still_answers_without_a_token(): void
    {
        // Installed prod-channel builds still call the public surface and must
        // keep working; the integration surface is additive.
        $this->getJson('/api/public/feed-order-sectors')
            ->assertOk()
            ->assertJsonStructure(['message', 'data']);
    }
}
