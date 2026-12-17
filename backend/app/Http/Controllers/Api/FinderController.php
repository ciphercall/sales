<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;

class FinderController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $user = auth()->user();
            if (! $user) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
            if (! (int) $user->isAdmin && ! (int) $user->isSuperAdmin) {
                $user->loadMissing('roles2.permissions');
                $allowed = $user->roles2->flatMap(fn ($role) => $role->permissions)
                    ->contains(fn ($permission) => strtolower($permission->name) === 'gpsdashboard.read');
                if (! $allowed) {
                    return response()->json(['message' => 'GPS dashboard access denied.', 'code' => 'gps_forbidden'], 403);
                }
            }

            return $next($request);
        });
    }

    public function vehicles(): JsonResponse
    {
        return $this->forward('GET', '/vehicles');
    }

    public function locations(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'asset_ids' => ['required', 'array', 'min:1', 'max:1000'],
            'asset_ids.*' => ['required', $this->assetIdRule()],
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Invalid Finder request.', 'errors' => $validator->errors()], 422);
        }
        $payload = $validator->validated();

        return $this->forward('POST', '/vehicles/location', $payload);
    }

    public function history(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'asset_id' => ['required', $this->assetIdRule()],
            'start_time' => ['required', 'date_format:Y-m-d H:i:s'],
            'end_time' => ['required', 'date_format:Y-m-d H:i:s', 'after_or_equal:start_time'],
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Invalid Finder request.', 'errors' => $validator->errors()], 422);
        }
        $payload = $validator->validated();

        return $this->forward('POST', '/vehicles/data', $payload);
    }

    private function assetIdRule(): \Closure
    {
        return function ($attribute, $value, $fail) {
            if ((! is_string($value) && ! is_int($value)) || strlen((string) $value) > 256) {
                $fail('The '.$attribute.' must be a valid asset ID.');
            }
        };
    }

    private function forward(string $method, string $path, array $payload = []): JsonResponse
    {
        $token = trim((string) config('services.finder.token'));
        $base = rtrim((string) config('services.finder.base_url'), '/');
        if ($token === '' || ! filter_var($base, FILTER_VALIDATE_URL) || parse_url($base, PHP_URL_SCHEME) !== 'https') {
            return $this->failure('Finder is not configured on the server.', 'finder_not_configured', 503);
        }

        try {
            // Only the server's Finder credential leaves this application. Never forward ERP headers/cookies.
            $client = Http::acceptJson()->asJson()->withToken($token)
                ->connectTimeout(5)->timeout(25)->withoutRedirecting();
            $response = $method === 'GET'
                ? $client->get($base.$path)
                : $client->post($base.$path, $payload);
        } catch (ConnectionException $exception) {
            return $this->failure('Unable to connect to Finder. Please retry.', 'finder_connection_failed', 504);
        }

        if (in_array($response->status(), [401, 403], true)) {
            // Upstream authentication is not an expired ERP session; do not return an ERP 401.
            return $this->failure('Finder authorization failed. Check the server API token.', 'finder_auth_failed', 502);
        }
        if ($response->status() === 429) {
            return $this->failure('Finder request limit reached. Please retry later.', 'finder_rate_limited', 429);
        }
        if (! $response->successful()) {
            return $this->failure('Finder could not complete the request. Please retry.', 'finder_upstream_error', 502);
        }
        $data = $response->json();
        if (! is_array($data) || ! isset($data['data']) || ! is_array($data['data']) || ! array_is_list($data['data'])) {
            return $this->failure('Finder returned an unexpected response.', 'finder_invalid_response', 502);
        }

        return response()->json($data)->header('Cache-Control', 'no-store');
    }

    private function failure(string $message, string $code, int $status): JsonResponse
    {
        return response()->json(compact('message', 'code'), $status)->header('Cache-Control', 'no-store');
    }
}
