# Dealer sync to HRM (hrm-backend)

Sales & Accounts/Accounts owns the dealer master. HRM keeps a read-only mirror of it, keyed by the Sales
`dealers.id`, so HRM can attach HR records (employees, tours, targets) to the same dealer the sales
team invoices.

Direction is one-way: **sales → HRM**. HRM pulls from the public endpoint documented here by running
`php artisan hrm:sync-dealers`; this app never calls HRM for dealers and never reads anything back.

- Endpoint: `GET {SALES_BASE_URL}/api/public/dealers`
- Controller: `App\Http\Controllers\Api\DealerController::publicIndex`
- Route: `routes/api.php` — `Route::get('/public/dealers', [DealerController::class, 'publicIndex']);`
  (in the unauthenticated integration block, next to `/api/public/sectors`)

---

## 1. Request contract

### 1.1 Query parameters

| Param | Type | Default | Notes |
| --- | --- | --- | --- |
| `limit` | integer | `500` | Records per page. Clamped to `1..500`; a value `<= 0` falls back to `500`. |
| `page` | integer | `1` | Standard Laravel paginator page. Ordering is `id` ascending, so paging is stable. |
| `status` | string | `active` | Exact match on `dealers.status` (`active`, `inactive`, `pending`, …). When the param is absent or empty the endpoint returns **`active` dealers only** — that is the default this endpoint exists for. |
| `updated_since` | string | — | `where('updated_at', '>=', value)`. Accepts `Y-m-d H:i:s` or an ISO-8601 timestamp (`2026-01-15T10:30:00+06:00`). Use the previous run's `max(updated_at)` minus a small overlap to do incremental pulls. |
| `dealerGroup` | string | — | Exact match on `dealers.dealerGroup` (e.g. `Live Bird`, `Cull Bird`, `Wastage`). Omitted or empty = all groups. |

Soft-deleted dealers never appear: `Dealer` uses `SoftDeletes`, so the global scope excludes them
regardless of `status`.

### 1.2 Response envelope (HTTP 200)

```json
{
  "success": true,
  "message": "Dealers loaded successfully.",
  "total": 1284,
  "current_page": 1,
  "last_page": 3,
  "per_page": 500,
  "data": []
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `success` | boolean | `true` on a successful read. |
| `message` | string | Human-readable status line. |
| `total` | integer | Total rows matching the filters, across all pages. |
| `current_page` | integer | Page returned (1-based). |
| `last_page` | integer | Last available page. |
| `per_page` | integer | Effective `limit` after clamping. |
| `data` | array | Dealer rows, oldest `id` first. |

### 1.3 Row fields (`data[]`)

| Field | Type | Nullable | Notes |
| --- | --- | --- | --- |
| `id` | integer | no | Sales dealer id. **The mirror key — never reused, never re-derived.** |
| `dealerCode` | string | yes | Human-readable code, e.g. `DLR260042`. |
| `tradeName` | string | no | English trade name. |
| `tradeNameBn` | string | yes | Bangla trade name. |
| `contactPerson` | string | no | Contact person name. |
| `phone` | string | no | Primary phone (unique per dealer). |
| `alterPhone` | string | yes | Alternate phone. |
| `email` | string | yes | Email address. |
| `address` | string | yes | Address (English). |
| `dealerGroup` | string | yes | `Live Bird`, `Cull Bird`, `Wastage`, `Feed`, `Chicks`, … |
| `dealerType` | string | yes | Dealer type as stored in Sales. |
| `zoneId` | integer | yes | Sales `zones.id`. |
| `zoneName` | string | yes | Joined zone name; `null` when `zoneId` is empty or dangling. |
| `districtId` | integer | yes | Sales `districts.id`. |
| `districtName` | string | yes | Joined district name; `null` when `districtId` is empty or dangling. |
| `status` | string | yes | `active`, `inactive`, `pending`, … |
| `updated_at` | string | yes | ISO-8601 timestamp (`2026-01-15T10:30:00+06:00`). Drive incremental syncs from this. |

Fields deliberately **not** exposed: opening balances, due limits, guarantor blocks, ledger ids,
`crBy`/`appBy`. HRM must not model dealer finance.

### 1.4 Sample response

```json
{
  "success": true,
  "message": "Dealers loaded successfully.",
  "total": 1284,
  "current_page": 1,
  "last_page": 3,
  "per_page": 500,
  "data": [
    {
      "id": 4211,
      "dealerCode": "DLR260042",
      "tradeName": "M/S Rahman Poultry & Feed",
      "tradeNameBn": "এম/এস রহমান পোল্ট্রি এন্ড ফিড",
      "contactPerson": "Md. Ashiqur Rahman",
      "phone": "01711223344",
      "alterPhone": "01988776655",
      "email": "ashique.rahman@example.com",
      "address": "Holding 24, Station Road, Savar, Dhaka",
      "dealerGroup": "Live Bird",
      "dealerType": "Dealer",
      "zoneId": 7,
      "zoneName": "Zone-7 (Savar)",
      "districtId": 28,
      "districtName": "Dhaka",
      "status": "active",
      "updated_at": "2026-01-15T10:30:12+06:00"
    }
  ]
}
```

### 1.5 Errors

| Case | HTTP | Body |
| --- | --- | --- |
| Unexpected failure (DB, relation load) | 500 | `{"success": false, "message": "Failed to load dealers.", "error": "<exception message>"}` |
| Unknown/extra query params | 200 | Ignored — no validation rejects them. |
| No matching dealers | 200 | `data: []`, `total: 0`. |

Both response shapes keep the `success` key, so consumers can branch on it without inspecting the
status code.

---

## 2. Ownership rules

1. **Sales owns dealer master data.** Name, phone, address, group, type, zone, district and status are
   edited only in the Sales app (or its API). HRM never posts, patches or deletes a dealer here.
2. **HRM stores a read-only mirror keyed by this `id`.** Upsert on `dealerId = dealers.id`; do not key
   on `dealerCode` or `phone` — codes are generated (`DLR` + year + zero-padded id) and a phone can be
   corrected.
3. **One-way, never written back.** There is no `POST`/`PUT`/`DELETE` dealer integration route. If HRM
   needs a correction, it is made in Sales and picked up by the next pull.
4. **Default filter is `status='active'`.** Inactive dealers (`status='inactive'`, e.g. newly created
   rows pending verification) are excluded unless HRM explicitly passes another `status`. HRM should
   treat a dealer that drops out of the active feed as inactive — do not delete the HRM row, flag it.
5. **Soft-deleted dealers never appear.** A dealer removed in Sales disappears from every filter. HRM
   should mark its mirror row deleted/inactive rather than hard-deleting history attached to it.
6. `zoneId`/`districtId` are Sales-local geography ids. They are exposed so HRM can group dealers; they
   are not HRM's own zone/district ids and must not be joined across systems.

---

## 3. Security

The endpoint is **intentionally unauthenticated**, matching the other `/api/public/*` integration
routes (`/api/public/sectors` et al.). There is no `jwt.verify` middleware and no token check, so:

- Restrict it at the network edge — allow `GET /api/public/dealers` only from the HRM host/IP at the
  reverse proxy or firewall, and keep it out of the public internet surface if possible.
- Treat the payload as internal master data (dealer names, phones, addresses).
- If a shared token is introduced later (e.g. `SALES_API_TOKEN` sent as `Authorization: Bearer …` and
  validated in `DealerController::publicIndex`), document the header, env var and rotation procedure
  in this section, and update the HRM command's HTTP client at the same time.

---

## 4. Runbook

### 4.1 Verify by hand (curl)

```bash
API=https://sales.ciphercall.dev   # staging/production base URL

# default page: 500 active dealers
curl -s "$API/api/public/dealers" | jq '{total, current_page, last_page, per_page, first: .data[0]}'

# a specific page + smaller page size
curl -s "$API/api/public/dealers?limit=100&page=2" | jq '.data | length'

# incremental pull from a known timestamp
curl -s "$API/api/public/dealers?updated_since=2026-01-14%2000:00:00&limit=500" \
  | jq '[.data[].updated_at] | min'

# one dealer group only
curl -s "$API/api/public/dealers?dealerGroup=Live%20Bird" | jq '.total'

# explicitly inactive dealers
curl -s "$API/api/public/dealers?status=inactive" | jq '.total'
```

Sanity checks:

- `data | length` is `<= per_page` and `<= 500`.
- Row `id`s are ascending within a page and never repeat across pages.
- `zoneName` / `districtName` are `null` only where `zoneId` / `districtId` is `null` (or the
  referenced row was removed).
- An inactive dealer (`status='inactive'` in Sales) does **not** appear in the default response.

### 4.2 How HRM consumes it

```bash
# in the HRM project
php artisan hrm:sync-dealers              # full pull, all pages, status=active
php artisan hrm:sync-dealers --since=2026-01-14T00:00:00+06:00
```

Loop:

1. `GET {SALES_BASE_URL}/api/public/dealers?limit=500&page=1&status=active[&updated_since=…]`.
2. Upsert every row into HRM's dealer mirror by `id` (store `dealerCode`, names, contact, phone, email,
   address, `dealerGroup`, `dealerType`, `zoneName`, `districtName`, `status`, `updated_at`).
3. While `current_page < last_page`, request `page + 1`. Pages are stable because the endpoint orders by
   `id` ascending.
4. After the last page, store the newest `updated_at` seen (minus a one-page overlap window) as the
   next `--since` cursor.

The command is idempotent: re-running it never duplicates rows and never writes back to Sales.
