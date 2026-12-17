# Sales order payload contracts

Reference for the sale-creation endpoints shared by the SPA. Read this before adding a new
order type or touching a `*Request` class.

## `salesPerson`

`salesPerson` is an **employee id**, not a name. It is stored in a `string` column on every
sales table (`chicks_sales`, `feed_orders`, `sales_orders`, `feed_drafts`, `sales_drafts`,
`lb_orders`).

The employee selects in the SPA hand back a **numeric** id, so a payload can arrive as either:

| Client sends | Controller/DB sees |
|---|---|
| `123` (integer) | `"123"` |
| `" 123 "` | `"123"` |
| `""` or `"   "` | `null` |
| `null` / key absent | unchanged |

Normalization happens once, server-side, in
`app/Http/Requests/Concerns/NormalizesSalesPerson.php` (a `prepareForValidation()` trait).
It is applied by:

- `Requests/Chicks/ChicksSaleRequest.php`
- `Requests/Feed/FeedOrderRequest.php`
- `Requests/Feed/FeedDraftRequest.php`
- `Requests/SalesOrderRequest.php`
- `Requests/SalesDraftRequest.php`
- `Requests/LiveBird/LbOrderRequest.php`

The rule stays `'salesPerson' => 'nullable|string|max:255'`. **Do not** tighten it to `integer`:
several clients already send strings, and the column is a string.

**When adding a new sale type**, `use NormalizesSalesPerson;` in its FormRequest rather than
copying the method. Without the trait an integer id fails validation with
`The sales person field must be a string.`

## Two different employee keys

`sales_employees_flat` has both an auto-increment `id` and the HR `employeeId`. The sales
modules do **not** agree on which one is stored:

| Module | Select value | Resolved via |
|---|---|---|
| Chicks sales | flat `id` | `ChicksSales::employee()` → `hasOne(SalesEmployeeFlat::class,'id','salesPerson')`; `view_chicks_sales_summary` joins `e.id` |
| Feed / sales order / live bird / draft | HR `employeeId` | client `employeeMap[employeeId]`; resources expose raw `salesPerson` |

This inconsistency is intentional-by-history and self-consistent per module. **Do not
"unify" it** — changing the chicks key breaks its Eloquent relation and the summary view.
If you touch name resolution, change only the module you are working on.

Known open item: a chicks sale prefilled from a **booking** falls back to
`employee.employeeId` (`components/chicksSalesComponents/SalesBooking.jsx`), which is the HR id,
while the rest of the chicks flow uses the flat id. Verify against data before changing.

## `allEdit` on the chicks sale page

`Chicks-Sales.jsx` uses one `allEdit` state for two different things:

- `SidePanelSalesInfo.handleSelect` sets it to a **real sale** (from the sales-info panel) — edit mode.
- `SalesBooking` sets it to the **selected booking** (prefill only) — not edit mode.

Because both share the flag, checkout discriminates on `allEdit?.chicksId`, which only
`ChicksSaleResource` provides. If you add another source that writes `allEdit`, keep that
distinction or a "create from booking" will POST to `/chicks-orders/{id}` and be treated as an
update.

## Client-side normalization

`src/services/ServiceBase.js` exposes `normalizeSalesPerson(payload)`. The feed, live-bird,
sales-order and sales-draft services call it before posting, so the API never receives a
numeric id from the SPA. Keep new order services on that helper instead of normalizing in
components.
