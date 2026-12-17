# Authentication: sales (`sales-backend`) vs HRM (`hrm-backend`)

Both projects use `tymon/jwt-auth`, but on different major versions with
different wiring. This note records how each one authenticates, where they differ,
and what that means for the mobile app and the public feed-POS endpoints.

## Sales backend (`sales-backend`, JWT 2.x)

| Piece | Detail |
| --- | --- |
| Package | `tymon/jwt-auth ^2.1` (`composer.json`) |
| Token | HS256, secret `JWT_SECRET`, `ttl` 1440 min (24 h), `refresh_ttl` 20160 (`config/jwt.php`) |
| Guards | Only `web` (session) is registered; there is **no `api` guard** (`config/auth.php`) |
| Issue | `POST /api/v2/a/login` → `RegisterController@login`; accepts email **or** username, rejects `status != active`, `isBanned`, returns `{success, token, token_type: "bearer"}` |
| Verify | Custom middleware `jwt.verify` → `App\Http\Middleware\JwtMiddleware` (`JWTAuth::parseToken()->authenticate()`, 401 JSON) |
| Protected surface | Everything inside `Route::group(['prefix' => 'v2', 'middleware' => 'jwt.verify'])` in `routes/api.php` |
| Public surface | Routes outside that group: the flat block at the top of `routes/api.php` (integration, weight-scale, tally, SCM, `/public/sectors`, `/public/dealers`) and the `v2` group without middleware (register, login, sms) |
| Authorization | Permission checks inside controllers/services (`AuthorizationService`, roles/permissions tables); no route-level `can:` middleware |
| CORS | `allowed_origins: ['*']` (`config/cors.php`) |
| Session/logout | `POST /api/v2/a/logout` invalidates the token |

Implication: "public" in this project means "declared outside the `jwt.verify`
group". Controllers there must not call `auth()->id()` / `auth()->user()`, which
is why the feed-POS controller has its own query instead of reusing
`FeedOrderController@index` (that one applies `SectorFilter`/`adminFilter`).

## HRM backend (`hrm-backend`, JWT 1.x)

| Piece | Detail |
| --- | --- |
| Package | `tymon/jwt-auth ^1.0@dev` |
| Token | HS256, `ttl` 1440 min, `refresh_ttl` 20160; `blacklist_enabled: true`, so a refreshed token cannot be reused |
| Guards | Only `web`; JWT is applied with the custom `jwt.verify` middleware, not guards |
| Issue | `POST /api/v1/a/login` (`throttle:login`); gates on `status`, `isBanned` and **`mobileAppAccess`** |
| Refresh | `POST /api/v1/refresh` sits *outside* `jwt.verify` so an expired token can refresh |
| Protected surface | `v1` + `jwt.verify` — the whole SPA/app API |
| Integration surface | `v1` + `integration.auth` (`IntegrationAuth` middleware) for sector/employee master data |
| Public mobile auth | `POST /api/v1/mobile/biometric-challenge`, `/mobile/biometric-login`, `/mobile/face-login` (nonce + device signature → JWT), `GET /api/v1/time` |
| Authorization | Custom RBAC tables `roles`, `user_has_roles`, `role_has_permissions`, `permissions`; **no route-level enforcement** — controllers check permissions themselves |
| Sector scope | `user_manages_sectors` (`userId`, `sectorId`) via `App\Traits\SectorFilter`; `isAdmin`/`isSuperAdmin` bypass |

## Sector identity — the important difference

- HRM `sectors` carry a unique `sectorCode` (`2026_10_26_000001_add_sector_code_to_sectors_table.php`);
  HRM is the source of truth and backfills `sectorCode = id`.
- Sales `sectors` have their own PK and, in the staging data, often
  `sectorCode = null`.
- Therefore the two id spaces cannot be assumed equal. The public feed-POS
  endpoint takes the **sector name** (optionally `salesPointName`, or an explicit
  id / sectorCode) instead of an HRM sector id, and the mobile dropdown is
  populated from the sales API rather than from the user's HRM sectors.

## Practical consequences for the mobile app

- The attendance app keeps its HRM login (`/api/v1/a/login`, refresh, biometric,
  face) and its `auth_token` in SharedPreferences; `HrmApiClient` attaches that
  bearer token and refreshes once on 401.
- POS endpoints live on the **sales** host (`AppConfig.salesApiBaseUrl`,
  `https://sales.ciphercall.dev`) and are called **without** the HRM
  token, because that token is meaningless there and the endpoints are public.
- The app already talks to the sales API for other features (`sales_service.dart`,
  `payment_service.dart`), so the POS service follows the same pattern.
