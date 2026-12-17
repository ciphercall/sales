<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Shared-secret guard for the HRM → sales integration surface.
 *
 * The attendance mobile app authenticates against HRM only; HRM derives the
 * caller's sales scope and forwards it here with this token. There is no user
 * to impersonate, so this middleware only proves the caller is HRM — the
 * scope arguments on each endpoint decide what data comes back.
 *
 * An unset `integration.service_token` denies everything. A server that forgot
 * to configure the token must not expose sales data to anonymous callers.
 */
class SalesIntegrationAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $configured = trim((string) config('integration.service_token'));
        $presented = (string) $request->bearerToken();

        if ($configured === '') {
            return response()->json([
                'success' => false,
                'message' => 'Sales integration is not configured.',
            ], 401);
        }

        if ($presented === '' || ! hash_equals($configured, $presented)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid integration token.',
            ], 401);
        }

        return $next($request);
    }
}
