> **Superseded for new builds (2026-12-03).** The attendance app now reads POS
> Invoice / POS Challan data through HRM, which enforces roles and permissions
> and restricts the result to the caller's sales scope. These public endpoints
> remain live without changes because prod-channel phones cannot be forced to
> update, and they are still the reference for the payload shape. New work
> belongs in `docs/INTEGRATION_POS_API.md`. Note that the four `/api/public/...`
> routes have no auth and no scope: anyone can read any depot's orders from
> them, which is why the app no longer uses them.
# Public feed-order POS API (mobile)

Guard-free read endpoints that feed the attendance app's POS Invoice / POS Challan
screens. They exist because the mobile app has no sales login: it only needs the
approved feed orders and the data the sales webapp's POS receipt is built from.

Base: `/api/public`. No `Authorization` header, no JWT, no session. CORS is
already `allowed_origins: ['*']` (`config/cors.php`) and the routes inherit the
`api` rate limit (200/min per IP).

## Routes

| Method | Path | Controller |
| --- | --- | --- |
| GET | `/api/public/feed-order-sectors` | `Api\Public\PublicFeedPosController@sectors` |
| GET | `/api/public/feed-order-categories` | `Api\Public\PublicFeedPosController@categories` |
| GET | `/api/public/feed-orders/pos` | `Api\Public\PublicFeedPosController@orders` |
| GET | `/api/public/feed-orders/pos/{id}` | `Api\Public\PublicFeedPosController@show` |

Registered in `routes/api.php` next to the other public routes
(`/public/sectors`, `/public/dealers`), outside the `v2` + `jwt.verify` group.
Nothing in the authenticated `/api/v2/feed-orders` surface was modified.

## `GET /api/public/feed-orders/pos`

Approved feed orders (`feed_orders.saleCategoryId = 5`, `status = 'approved'`).

| Param | Type | Notes |
| --- | --- | --- |
| `sector` | string | Sector `name` (case-insensitive) or `salesPointName`, or a numeric `id` / `sectorCode`. This is why the API takes a name: the HRM project's sector ids are not the sales ids. |
| `category` | string | Category, sub-category or child-category name; the level is detected (child → sub → category). Numeric ids are also accepted. |
| `categoryId` / `subCategoryId` / `childCategoryId` | int | Direct id filter at a known level. |
| `startDate` / `endDate` | date | `Y-m-d`, applied to `invoiceDate` inclusive. **Defaults to the last 30 days** (`today-29 .. today`) when omitted. An inverted range is rejected with 422. |
| `page` / `limit` | int | `limit` 1..100, default 20. |

Response:

```json
{
  "message": "Approved feed orders retrieved successfully.",
  "data": [
    {
      "id": 6227,
      "feedId": "CFO26106227",
      "status": "approved",
      "invoiceDate": "2026-10-23",
      "dueDate": "2026-10-23",
      "salesPersonName": "Md Jahangir Alom Rasel (emp-126)",
      "sector": { "id": 9, "name": "Feed Mill-2 Depot (Mono)", "description": "…", "salesPointName": "…", "sectorCode": null },
      "dealer": { "id": 41, "tradeName": "Ma Baba Poultry & Medicine", "dealerCode": "DLR250180", "zoneName": "Zone A", "phone": "…" },
      "items": [ { "sn": 1, "productName": "…", "shortName": "101 Broiler Starter", "unit": "Bag", "bagQty": 36, "qty": 1800 } ],
      "totalQuantity": 3250,
      "totalBagQuantity": 65
    }
  ],
  "meta": {
    "current_page": 1, "last_page": 13, "per_page": 20, "total": 38,
    "approved_orders_count": 38, "unique_selling_dealers": 24,
    "start_date": "2026-10-25", "end_date": "2026-11-23"
  }
}
```

`approved_orders_count` and `unique_selling_dealers` mirror the webapp toolbar
counters.

## `GET /api/public/feed-orders/pos/{id}`

The full POS print payload for one approved order. `404` when the order is not
approved or is not a feed order.

```json
{
  "data": {
    "company": { "id": 1, "nameEn": "Demo Feed", "nameBn": null, "mobile": "+880 1700-000001", "phone": null, "addressEn": "…", "imageUrl": "https://<APP_URL>/images/company/…webp" },
    "order": { "id": 6227, "feedId": "CFO26106227", "invoiceDate": "2026-10-23", "dueDate": "2026-10-23", "status": "approved", "saleType": "…", "transportType": "…", "paymentStatus": "…", "deliveryAddress": "…", "billingAddress": "…", "note": null },
    "sector": { "id": 9, "name": "…", "description": "…", "salesPointName": "…", "sectorCode": null },
    "dealer": { "id": 41, "tradeName": "…", "dealerCode": "…", "zoneName": "…", "phone": "…" },
    "salesPersonName": "…",
    "driver": { "name": "jaker", "phone": "01714692513", "address": "110626" },
    "items": [ { "sn": 1, "productName": "…", "shortName": "…", "unit": "Bag", "bagQty": 36, "qty": 1800 } ],
    "totals": {
      "totalBagQuantity": 65, "totalQuantity": 3250
    }
  }
}
```

The derived values reproduce `FeedOrderInvoice.jsx` exactly:

- `bagQty = round(qty / products.sizeOrWeight, 2)` per line.
- `driver` is parsed from `outTransportInfo` (`driverName`/`driverPhone`/`driverPlace` or a `name, phone, place` string).
- Logo URL follows `CompanyResource`: `config('app.url') . '/' . config('imagepath.company') . image`. On the local staging stack that host is `http://127.0.0.1:8026`; on production it is the configured `APP_URL`.

## No money in the mobile POS payload

These endpoints deliberately carry **no monetary values**. Prices, rates, per-line
amounts and every invoice total are withheld on the server rather than hidden in
the app, so the figures never reach a mobile client:

- Per item: no `salePrice`, no `tradePrice`, no `amount`.
- Per order: no `subTotal`, `discount`, `fDiscount`, `discountTotal`, `vatPercent`,
  `totalTax`, `othersCost`, `transportCost`, `depotCost`, `advanceAmount`,
  `totalAmount`, `dueAmount`, `returnAmount`, `netAmount` or `amountInWords`.

What remains is the delivery data the printed document needs: item identity,
`qty`, `bagQty`, `totalQuantity` and `totalBagQuantity`, plus dealer, sector,
sales person, driver, dates and addresses. The authenticated
`/api/v2/feed-orders` surface is untouched and still returns prices to the webapp.

`tests/Feature/PublicFeedPosTest.php` pins this: `test_detail_carries_no_money_at_all`
fails if any of those keys reappear.

## `/feed-order-categories`

The feed category tree for the mobile dropdown:

```json
{ "data": [ { "id": 5, "name": "Feed", "subCategories": [ { "id": 7, "name": "Broiler", "childCategories": [ { "id": 21, "name": "Starter" } ] } ] } ] }
```

## `/feed-order-sectors`

Feed sales points for the sector dropdown:

```json
{ "data": [ { "id": 2, "name": "Ashra(Sales)", "description": "…", "salesPointName": "Ashra Sales Point", "sectorCode": null } ] }
```

Sectors are `isSalesPoint = 1` and `status = approved`; if that list is empty the
endpoint falls back to the sales points actually used by approved feed orders.

## Why a dedicated public controller

- The authenticated feed-order controller applies `auth()`-based sector scoping
  (`SectorFilter`, `adminFilter`) and would 403/500 without a user, so it cannot
  be reused directly.
- The POS receipt data is computed in the browser today; the mobile app needs the
  same numbers server-side to avoid drifting from the web receipt.
- Existing endpoints stay untouched, so the webapp cannot regress.

## Verification

Run inside the sales stack (`sales-staging-api-1`):

```
php -l app/Services/Feed/PublicFeedPosService.php
```

HTTP checks against `http://127.0.0.1:8026/api/public/...` cover: public 200s,
the 30-day default, approved-only rows, sector-name filtering, pagination meta,
quantity totals vs line items, the absence of every money key, 404 for a pending
order, 422 for an inverted range, and `GET /api/v2/feed-orders` still returning
401 without a token.

`tests/Feature/PublicFeedPosTest.php` contains the same assertions as PHPUnit
tests. The baked staging image installs production dependencies only (no PHPUnit,
no Composer), so run them from a development checkout / CI:

```
php artisan test --filter=PublicFeedPos
```
