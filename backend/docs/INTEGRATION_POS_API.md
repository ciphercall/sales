# Integration API — scoped POS & sales data for HRM

The attendance mobile app never calls this application directly. It
authenticates against HRM (`hrm-backend`), and HRM is the only client of the routes
below. This replaces the guard-free `/api/public/feed-orders/pos*` surface for
every build published after 2026-12-03.

See `docs/PUBLIC_FEED_POS_API.md` for the older public contract, which stays live
because prod-channel phones cannot be forced to update.

## Guard

```
Authorization: Bearer $SALES_INTEGRATION_TOKEN
```

`App\Http\Middleware\SalesIntegrationAuth`:

- empty `integration.service_token` ⇒ **401** for every request (a server that
  forgot to configure the token must not expose sales data);
- wrong or missing bearer ⇒ **401**;
- no user is impersonated — the scope query parameters below decide the data.

Unlike the HRM-side `integration.auth`, this middleware does not fall through to
JWT. Phones have no sales credential, and nothing else should either.

## Scoping

Every endpoint requires at least one scope parameter. A request with neither
`sectorCodes[]`/`sectorNames[]` nor `employeeId` (nor `allDepots=1`) answers
**422**. That refusal is deliberate: the public surface had no scope, and
defaulting to "everything" is exactly the bug this replaces.

| Parameter | Meaning |
| --- | --- |
| `sectorCodes[]` | HRM `sectors.sectorCode` values. Resolved against this app's `sectors.sectorCode`. |
| `sectorNames[]` | HRM sector names, matched case-insensitively against `sectors.name`. |
| `employeeId` | The order's `salesPerson`. |
| `allDepots=1` | No depot restriction (an HR admin). |

**Codes and names are both sent on purpose.** `sectors.sectorCode` is the
documented join key (`docs/SECTOR_SYNC_FROM_HRM.md`), but the column is populated
by a sync command and is `NULL` on all 58 rows of a database that has never run
it. Matching only on codes would make every depot in-charge see an empty list —
indistinguishable from "no sales". Names are mirrored from the same HRM row and
already come from this app's own sector records, so they resolve in both states.
`PublicFeedPosService::resolveSectorIds` unions the two.

The depot filter is applied to **the order's depot**, never to the sales person's
current posting. That is what lets a depot in-charge see the sales a person made
before transferring out, while excluding that person's other-depot sales.

## Endpoints

| Route | Purpose |
| --- | --- |
| `GET /api/integration/feed-orders/persons` | Sales people with approved feed orders in the scope, derived from the orders themselves |
| `GET /api/integration/feed-orders/person/{employeeId}/sales` | That person's performance report (`from_date`, `to_date` required), depot-filtered |
| `GET /api/integration/feed-order-sectors` | Sales points in the scope |
| `GET /api/integration/feed-order-categories` | Feed category tree |
| `GET /api/integration/feed-orders/pos` | Approved feed orders (`limit`, `page`, `startDate`, `endDate`, category filters) |
| `GET /api/integration/feed-orders/pos/{id}` | One approved feed order; **404** when outside the scope |

`feed-orders/persons` deliberately reads `salesPerson` off `feed_orders` rather
than `sales_employees_flat`. The flat table holds a person's *current* posting,
so a transferred sales person would disappear from a depot that still holds his
orders.

### Payloads

Identical to `docs/PUBLIC_FEED_POS_API.md`: the POS summary and detail shapes are
the same, and the detail still carries no money for the receipt document. The
report endpoint returns the existing `sales-person-sales` shape.

## Verification

```
php artisan test --filter='PublicFeedPos|IntegrationFeedPos'
```

`IntegrationFeedPosTest` asserts the guard, the 422 with no scope, an unknown
depot returning zero rows, and that the public routes still answer without a
token. Data-dependent scoping is asserted end-to-end from HRM's
`MobileSalesProxyTest`.

Local smoke test against the staging stack:

```powershell
$h = @{ Authorization = 'Bearer <token>' }
Invoke-RestMethod 'http://127.0.0.1:8026/api/integration/feed-orders/pos?sectorNames[]=Bhola%20Depot&startDate=2020-01-01&endDate=2027-12-31' -Headers $h
```
