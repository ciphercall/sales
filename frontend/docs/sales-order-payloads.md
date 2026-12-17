# Sales order payload normalization

Reference for the sale-creation screens. Companion to the backend note
`sales-backend/docs/SALES_ORDER_PAYLOAD_CONTRACTS.md`.

## Why this exists

The API validates `salesPerson` as a **string** (`nullable|string|max:255`) because every sales
table stores it in a `string` column. The employee selects in the SPA are fed from
`sales-employees-flat`, and their `value` is a **number**. Posting that number unchanged made
Laravel reject the whole order with:

```json
{ "success": false, "code": "VALIDATION_FAILED",
  "message": "The sales person field must be a string.",
  "errors": { "salesPerson": ["The sales person field must be a string."] } }
```

## Where it is normalized

`src/services/ServiceBase.js` exposes one helper:

```js
normalizeSalesPerson(payload); // "" | null | undefined -> null, otherwise String(value)
```

It skips `FormData` payloads (those are already string-only) and payloads without the key.

Each sale service calls it before the axios request, so no component has to remember:

| Service | Methods covered | Endpoint |
|---|---|---|
| `FeedOrderService` | `create`, `update`, `saveAsFeedDraft` | `/api/v2/feed-orders`, `/api/v2/feed-drafts` |
| `LbOrderService` | `create`, `update`, `saveAsFeedDraft` | `/api/v2/live-birds`, `/api/v2/feed-drafts` |
| `SalesOrderService` | `create`, `update`, `saveAsFeedDraft` | `/api/v2/sales-orders` |
| `SalesDraftService` | `create`, `update` | `/api/v2/sales-drafts` |

Fertilizer and wastage screens post through `FeedOrderService` / `LbOrderService`, and the POS
screens post through `SalesOrderService`, so they are covered without their own change.

**When adding a new sale service**, extend `ServiceBase` and call `normalizeSalesPerson(payload)`
in `create`/`update`. Do not re-implement the cast per component.

## Chicks sale page

`src/pages/chicks-sales/Chicks-Sales.jsx` also casts `salesPerson` in its checkout payload. That
page is the one place that does not go through the services above for this field, so keep its
cast if you touch the payload builder.

Its checkout branches on `allEdit?.chicksId`, not on `allEdit` alone: `allEdit` holds either a
real sale (sales-info panel) or the selected booking (prefill only), and only a real sale
carries `chicksId`. Without that check, creating an order from a booking was sent to
`POST /chicks-orders/{bookingId}` and rejected as an update.
