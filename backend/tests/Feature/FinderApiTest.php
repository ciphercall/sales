<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

class FinderApiTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['services.finder.token' => 'finder-test-secret', 'services.finder.base_url' => 'https://finder.example/api/v3']);
        Http::preventStrayRequests();
    }

    private function login(bool $admin = true, bool $gps = false): void
    {
        $user = new User(['id' => 17, 'isAdmin' => $admin ? 1 : 0, 'isSuperAdmin' => 0]);
        $role = new Role;
        $role->setRelation('permissions', new Collection($gps ? [(new Permission)->forceFill(['name' => 'gpsDashboard.read'])] : []));
        $user->setRelation('roles2', new Collection([$role]));
        $this->actingAs($user);
        JWTAuth::shouldReceive('parseToken')->andReturnSelf();
        JWTAuth::shouldReceive('authenticate')->andReturn($user);
    }

    public function test_unauthenticated_requests_never_reach_finder(): void
    {
        $this->getJson('/api/v2/finder/vehicles')->assertUnauthorized();
        Http::assertNothingSent();
    }

    public function test_permission_is_required_for_non_admin_users(): void
    {
        $this->login(false);
        $this->getJson('/api/v2/finder/vehicles')->assertForbidden()->assertJsonPath('code', 'gps_forbidden');
        Http::assertNothingSent();
    }

    public function test_gps_role_can_list_vehicles_with_server_credential_only(): void
    {
        $this->login(false, true);
        Http::fake(['finder.example/*' => Http::response(['data' => [['asset_id' => 'one', 'asset_name' => 'Truck']]])]);
        $this->withHeaders(['Authorization' => 'Bearer erp-secret', 'Cookie' => 'private=session'])
            ->getJson('/api/v2/finder/vehicles')->assertOk()->assertJsonPath('data.0.asset_id', 'one');
        Http::assertSent(fn ($request) => $request->url() === 'https://finder.example/api/v3/vehicles'
            && $request->hasHeader('Authorization', 'Bearer finder-test-secret') && ! $request->hasHeader('Cookie'));
    }

    public function test_location_and_history_preserve_the_payload_and_response(): void
    {
        $this->login();
        $body = ['asset_id' => 'one', 'data' => [['timestamp' => '2026-09-30T00:00:00Z', 'location' => ['type' => 'Point', 'coordinates' => [90.4, 23.8]]]]];
        Http::fake(['finder.example/*' => Http::response($body)]);
        $this->postJson('/api/v2/finder/vehicles/location', ['asset_ids' => ['one', 123], 'token' => 'not-forwarded'])->assertOk()->assertExactJson($body);
        $payload = ['asset_id' => 'one', 'start_time' => '2026-09-30 00:00:00', 'end_time' => '2026-09-30 23:59:59'];
        $this->postJson('/api/v2/finder/vehicles/data', $payload)->assertOk()->assertExactJson($body);
        Http::assertSent(fn ($request) => $request->method() === 'POST' && $request->url() === 'https://finder.example/api/v3/vehicles/location' && $request->data() === ['asset_ids' => ['one', 123]]);
        Http::assertSent(fn ($request) => $request->url() === 'https://finder.example/api/v3/vehicles/data' && $request->data() === $payload);
    }

    public function test_invalid_requests_do_not_call_finder(): void
    {
        $this->login();
        $this->postJson('/api/v2/finder/vehicles/location', ['asset_ids' => []])->assertUnprocessable();
        $this->postJson('/api/v2/finder/vehicles/location', ['asset_ids' => [['nested']]])->assertUnprocessable();
        $this->postJson('/api/v2/finder/vehicles/data', ['asset_id' => 'one', 'start_time' => '2026-09-30 12:00:00', 'end_time' => '2026-09-30 00:00:00'])->assertUnprocessable();
        Http::assertNothingSent();
    }

    public function test_missing_token_returns_configuration_error_without_outgoing_request(): void
    {
        $this->login();
        config(['services.finder.token' => '']);
        $this->getJson('/api/v2/finder/vehicles')->assertStatus(503)->assertJsonPath('code', 'finder_not_configured');
        Http::assertNothingSent();
    }

    public function test_upstream_auth_errors_do_not_log_out_the_erp_user_or_expose_response(): void
    {
        $this->login();
        Http::fake(['finder.example/*' => Http::response(['token' => 'finder-test-secret'], 401)]);
        $response = $this->getJson('/api/v2/finder/vehicles')->assertStatus(502)->assertJsonPath('code', 'finder_auth_failed');
        $this->assertStringNotContainsString('finder-test-secret', $response->getContent());
    }

    public function test_html_fallback_is_rejected_but_empty_fleet_is_valid(): void
    {
        $this->login();
        Http::fake(['finder.example/*' => Http::sequence()->push('<html>Fallback</html>')->push(['data' => []])]);
        $this->getJson('/api/v2/finder/vehicles')->assertStatus(502)->assertJsonPath('code', 'finder_invalid_response');
        $this->getJson('/api/v2/finder/vehicles')->assertOk()->assertExactJson(['data' => []]);
    }

    public function test_connection_failures_return_a_safe_retryable_error(): void
    {
        $this->login();
        Http::fake(fn () => throw new ConnectionException('Do not expose upstream details'));
        $this->getJson('/api/v2/finder/vehicles')->assertStatus(504)->assertJsonPath('code', 'finder_connection_failed');
    }

    public function test_upstream_rate_limits_and_server_errors_have_distinct_codes(): void
    {
        $this->login();
        Http::fake(['finder.example/*' => Http::sequence()->push([], 429)->push([], 500)]);
        $this->getJson('/api/v2/finder/vehicles')->assertStatus(429)->assertJsonPath('code', 'finder_rate_limited');
        $this->getJson('/api/v2/finder/vehicles')->assertStatus(502)->assertJsonPath('code', 'finder_upstream_error');
    }
}
