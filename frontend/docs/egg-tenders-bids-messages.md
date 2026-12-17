# Egg Tenders, Bids & Messages (frontend)

Owner-facing documentation for the **Demo Egg** tender / bid / SMS module: the tender form
(dealer-group filtering, contact window derived from the bid schedule), the tender list, the bid
board, both bid lists, the SMS inbox, the outbound SMS history and the print layout.

Audited against `main` @ `e8fa9737` (egg commits `2adb610b` … `ba08c7b2`). Backend repo read-only at
`sales-backend`.

> This document describes the **current** implementation, not the intended one. Every statement was
> read out of the checked-out code; the "Known gaps" and "Not verified" lists say where the code and
> real behaviour may still diverge.

---

## 1. Sidebar navigation

Three groups sit directly **under `Egg Inventory`** (`src/constant/data.js:462-503`) and **above
`Feed Sales`** (`src/constant/data.js:572`), using the same orange egg theme
(`bgColor: rgba(239,68,68,0.1)`, `fontColor: rgb(239,68,68)`, `selectionColor: rgba(239,68,68,0.2)`)
— `src/constant/data.js:504-570`.

| Group (icon) | Children | Route | Menu permission |
| --- | --- | --- | --- |
| Egg Tenders (`heroicons-outline:document-text`) | Tenders | `egg-tenders` | `eggTender.read` |
| | Add Tender | `egg-tender-create` | `eggTender.create` |
| Egg Bids (`heroicons-outline:currency-dollar`) | All Bids | `egg-bids` | `eggBid.read` |
| | Sale Bids | `egg-sale-bids` | `eggBid.read` |
| Egg Messages (`heroicons-outline:chat-alt-2`) | Message List | `egg-messages` | `eggMessage.read` |
| | SMS History | `egg-sms-history` | `eggMessage.read` |

Non-menu routes (reachable only from in-page links):

| Route | Page | Reached from |
| --- | --- | --- |
| `update-egg-tender/:id` | Tender edit form | Tender list → row action **Edit** |
| `egg-tenders/:id/bids` | Bid board | Tender list → **Bid Board** |
| `/_print/egg-tender-bids-print/:id` | Printable bid board | Bid board → **Print** |

Menu visibility is decided per child by `AuthorizationService.canShow(permission)`
(`src/components/partials/sidebar/Submenu.jsx:23`, `src/components/partials/sidebar/Navmenu.jsx:48-95`).
A group whose children are **all** filtered out disappears entirely (`Navmenu.jsx:86-89`).
`canShow` short-circuits to `true` for `isSuperAdmin` / `isAdmin` (`src/services/AuthorizationService.js`).

---

## 2. Router

`src/App.jsx`:

```jsx
// inside <Route path="/*" element={<Layout />}>   (App.jsx:1201)
<Route path="egg-tenders"          element={<EggTenderIndex />} />          // 1897
<Route path="egg-tender-create"    element={<EggTenderForm />} />           // 1898
<Route path="update-egg-tender/:id" element={<EggTenderForm />} />          // 1899
<Route path="egg-tenders/:id/bids" element={<EggTenderBids />} />           // 1900
<Route path="egg-bids"             element={<EggBidIndex mode="all" />} />  // 1901
<Route path="egg-sale-bids"        element={<EggBidIndex mode="sale" />} /> // 1902
<Route path="egg-messages"         element={<EggMessageIndex />} />         // 1903
<Route path="egg-sms-history"      element={<EggSmsHistoryIndex />} />      // 1904

// inside <Route path="/_print/*" element={<PrintLayout />}>  (App.jsx:720)
<Route path="egg-tender-bids-print/:id" element={<PrintEggTenderBids />} /> // 775-778
```

Notes:

- No route-level permission guard exists for these pages; access control is menu hiding plus in-page
  `<Renderer>` / `EggRowActions` gating. Typing a URL as a user without the permission renders the
  page and fires the API calls.
- `EggTenderForm` is one component for create and edit (`editing = Boolean(useParams().id)`).
- The print route lives under `/_print/*` so `PrintLayout` removes the app chrome; it has **no**
  `<Renderer>` wrapper — only the *link* on the bid board is gated by `eggTender.print`.

---

## 3. Module configuration

`src/constant/modules.js` is the single source of truth (`eggModule` / `activeModule`):

| Key | Value |
| --- | --- |
| `key` / `label` | `egg` / `Demo Egg` |
| `tenderLabel` / `bidLabel` / `messageLabel` / `historyLabel` | `Egg Tender` / `Egg Bid` / `Egg Message` / `Egg SMS History` |
| `dealerGroup` | `Egg` (declared, **not read** by any page — the form derives groups from the options payload) |
| `endpoints.options` | `/api/v2/tender-options?module=egg` |
| `endpoints.tenders` | `/api/v2/egg-tenders` |
| `endpoints.bids` | `/api/v2/egg-bids` |
| `endpoints.messages` | `/api/v2/egg-sms-messages` |
| `endpoints.history` | `/api/v2/egg-sms-histories` |
| `routes.*` | `tenders`, `tenderCreate`, `tenderEdit`, `tenderBids`, `bids`, `saleBids`, `messages`, `smsHistory` |
| `permissions.tender / bid / message` | `permissions.eggTender` / `eggBid` / `eggMessage` |

`permissionFor(key, action, source)` resolves e.g. `"tender"` + `"create"` → `"eggTender.create"`
and returns `""` when the group is missing, so guards can test truthiness.

Verified: every page and service reads labels, routes and endpoint base paths from this object; no API
path or page title is hard-coded in `src/pages/egg-*` or `src/services/Egg*Service.js`. Permission
groups are the exception: pages import the concrete `permissions.eggTender|eggBid|eggMessage` objects
directly, and `activeModule.permissions` / `permissionFor` are unused by the pages today.

---

## 4. Permissions

`src/constant/permissions.js`:

- `eggTender.{create,read,update,delete,print,sendSms,status,selectPrice}`
- `eggBid.{read,update,delete,sale,print}`
- `eggMessage.{read,fetch,resolve,print}`

Seeded in the backend by `database/migrations/2026_11_01_100007_seed_egg_tender_permissions.php`.
Assign them from the existing role-permission screen.

Where each key is actually enforced:

| Key | Enforced in |
| --- | --- |
| `eggTender.read` | nav child; `Tenders` row action **Bid Board**, **SMS History** |
| `eggTender.create` | nav child **Add Tender**; list header **Add Tender**; form **Save/Create & Send SMS** (create mode) |
| `eggTender.update` | row action **Edit** + form save button (edit mode) |
| `eggTender.delete` | row action **Delete** (draft only) |
| `eggTender.print` | bid board **Print** link |
| `eggTender.sendSms` | row action **Send SMS**; form **Create & Send SMS** (needs `update|create` **and** `sendSms`) |
| `eggTender.status` | row action **Close Bid**; bid board **Close Bid** / **Finish** |
| `eggTender.selectPrice` | bid board selected-price input (`AuthorizationService.canShow`) |
| `eggBid.read` | nav children **All Bids** / **Sale Bids** |
| `eggBid.update` | **Edit Bid** (board) and **Edit** (bid lists) |
| `eggBid.sale` | **Mark Sale** (bid lists) |
| `eggBid.delete` | **Delete** (bid lists) |
| `eggMessage.read` | nav children; bid-board **View Message** |
| `eggMessage.fetch` | inbox **Fetch Messages** |
| `eggMessage.resolve` | inbox **Fix Bid** |
| `eggBid.print`, `eggMessage.print` | **unused** — declared and seeded but no control references them |

Two gating helpers with different semantics:

- `<Renderer permissions={[...]}>` (`src/components/ui/authorization/Renderer.jsx`) requires **all**
  listed permissions (`canRender`), read from redux `state.auth.user.permissions`.
- `EggRowActions` filters each action with `authorization.canShow(action.permission)` **and**
  `action.isVisible(row)` (`src/components/egg/EggRowActions.jsx:17-22`), read from
  `localStorage.user.permissions`.

---

## 5. Screen → route → permission → endpoint → component

| Screen | Route | Menu / entry permission | Backend endpoints used | Component |
| --- | --- | --- | --- | --- |
| Tender list | `egg-tenders` | `eggTender.read` | `GET /egg-tenders`, `GET /tender-options?module=egg` | `src/pages/egg-tenders/EggTenderIndex.jsx` + `components/TenderFilters.jsx` |
| Tender form (create) | `egg-tender-create` | `eggTender.create` | `GET /tender-options?module=egg`, `POST /egg-tenders/sms-preview`, `POST /egg-tenders` | `src/pages/egg-tenders/EggTenderForm.jsx` + `DealerMultiSelect`, `TenderItemsGrid`, `SmsPreviewCard` |
| Tender form (edit) | `update-egg-tender/:id` | `eggTender.update` | `+ GET /egg-tenders/{id}`, `POST /egg-tenders/{id}`, `POST /egg-tenders/{id}/send-sms` | same file |
| Bid board | `egg-tenders/:id/bids` | `eggTender.read` | `GET /egg-tenders/{id}/bids`, `POST /{id}/select-price`, `POST /{id}/close`, `POST /{id}/finish`, `POST /egg-bids/{id}` | `src/pages/egg-tenders/EggTenderBids.jsx` + `components/EggBidEditModal.jsx` |
| All Bids | `egg-bids` | `eggBid.read` | `GET /egg-bids`, `GET /egg-tenders?limit=200`, `GET /tender-options`, `POST /egg-bids/{id}`, `POST /egg-bids/{id}/sale`, `DELETE /egg-bids/{id}` | `src/pages/egg-bids/EggBidIndex.jsx` (`mode="all"`) + `components/BidFilters.jsx` |
| Sale Bids | `egg-sale-bids` | `eggBid.read` | same as All Bids with `sale=true` | same component (`mode="sale"`) |
| Message inbox | `egg-messages` | `eggMessage.read` | `GET /egg-sms-messages`, `POST /egg-sms-messages/fetch-now`, `POST /egg-sms-messages/{id}/resolve-bid`, `GET /egg-tenders?limit=200`, `GET /tender-options` | `src/pages/egg-messages/EggMessageIndex.jsx` + `components/MessageFilters.jsx`, `components/FixBidModal.jsx` |
| SMS history | `egg-sms-history` | `eggMessage.read` | `GET /egg-sms-histories` (**via `ServiceBase` directly**, not `EggMessageService`), `GET /egg-tenders?limit=200`, `GET /tender-options` | `src/pages/egg-messages/EggSmsHistoryIndex.jsx` |
| Print | `/_print/egg-tender-bids-print/:id` | `eggTender.print` (link only) | `GET /egg-tenders/{id}/bids` | `src/pages/egg-tenders/PrintEggTenderBids.jsx` |

### File map

```
src/pages/egg-tenders/
  EggTenderIndex.jsx          tender list: stat tiles, filter panel, table, row actions
  EggTenderForm.jsx           create/edit: details, items grid, dealer group + picker, SMS preview
  EggTenderBids.jsx           bid board: items table w/ selected price, latest bids table
  PrintEggTenderBids.jsx      print layout (plain tables + window.print())
  dealerFilters.js            pure helpers: normalizeDealerGroups / filterDealersByGroup / pruneDealerIdsByGroup
  dealerFilters.test.js       vitest unit tests for the above
  tenderPayload.js            pure helpers: joinDateTime / contactWindowFromSchedule / buildTenderPayload
  tenderPayload.test.js       vitest unit tests for the above
  components/
    TenderFilters.jsx         presentational filter bar (native inputs/selects)
    DealerMultiSelect.jsx     searchable checkbox dropdown, count-only collapsed field
    TenderItemsGrid.jsx       dynamic product/price/qty rows + grand total
    SmsPreviewCard.jsx        editable body, Regenerate, Copy, char/part counter
    EggBidEditModal.jsx       qty + price only
    eggTenderSelect.css       scoped react-select option surfaces (page CSS module)
src/pages/egg-bids/
  EggBidIndex.jsx             shared list for All Bids / Sale Bids
  components/BidFilters.jsx   tender/dealer react-selects, review, source, dates
src/pages/egg-messages/
  EggMessageIndex.jsx         inbox + Fetch Messages + View modal + Fix Bid
  EggSmsHistoryIndex.jsx      global outbound history
  components/MessageFilters.jsx
  components/FixBidModal.jsx
```

Services: `src/services/EggTenderService.js`, `EggBidService.js`, `EggMessageService.js` — all extend
`ServiceBase` (`this.baseURL` + `activeModule.endpoints.*`) and return `{ data, meta }` for lists.

---

## 6. Current stage (audited)

Legend: **Implemented** = code present and wired · **Verified** = how it was checked ·
**Known gaps** = code-level issues found during the audit.

**Manual field test (2026-11-01, project owner):** the app was exercised end-to-end and the SMS flow
processed correctly. The **Verified** column marks that manual pass where it applies.

| Screen | Implemented | Verified | Known gaps |
| --- | --- | --- | --- |
| **Tender list** | stat tiles (4), 5 filters (code/status/place/dates), 12-column table with responsive hiding, 6 row actions + `Swal` confirmations, pagination + reload, error alert, empty state | Manual app test (2026-11-01) + static review of `EggTenderIndex.jsx`; response fields matched against `EggTenderResource` / `EggTenderService::list` | `q` searches **tenderCode only**; stat tiles other than "Total tenders" are page-scoped; **Send SMS** is offered for every status |
| **Tender form** | details panel (module/code readonly, date, place, bid start/end, reply-to, status, show-in-upcoming), items grid, dealer-group filter, dealer multi-select, debounced SMS preview + regenerate/copy, save + create-and-send, sticky action bar, validation | Manual app test (2026-11-01) + static review; `tenderPayload.test.js` + `dealerFilters.test.js` cover the pure helpers | Client-side only validation (server `FormRequest`s may reject more); the stored `smsBody` is whatever the last preview produced |
| **Bid board** | stat tiles, items table (offer/highest/count/selected price/total), latest-bids table (source, confidence, review), edit-bid modal, close/finish, print, back, reload | Manual app test (2026-11-01) + static review; shapes matched against `EggTenderService::bidBoard` + resources | No pagination (all latest bids); no per-bid “view message” id (navigates by dealer phone); accepted price editable only while `running` |
| **All Bids** | stat tiles, 7 filters, 13-column table (source chip, confidence bar, review pill, sale pill), edit/mark-sale/delete, pagination, reload | Manual app test (2026-11-01) + static review; filters matched against `EggBidController::index` | Shows **every** bid row (superseded included) — no `latest` toggle in the UI; page-level actions act per row only |
| **Sale Bids** | same component with `sale=true` | Manual app test (2026-11-01) + static review | No “unmark sale”; a sale bid can still be edited/deleted (backend allows) |
| **Message inbox** | stat tiles, 6 filters, query-string seeding, Fetch Messages + collapsible command output, View modal, Fix Bid modal, pagination | Manual app test (2026-11-01) + static review; filters/fields matched against `EggMessageController::index` + `EggSmsMessageResource` | Only `q`, `parseStatus`, `tenderId` seed from the URL (not `dealerId`/dates); `EggMessageService.getOne` unused (View uses the list row) |
| **SMS history** | stat tiles (sent/failed/dry_run per page), 5 filters, tender filter seeded from `?tenderId=`, pagination | Manual app test (2026-11-01) + static review; fields matched against `EggTenderSmsHistoryResource` | Uses `ServiceBase.axios` directly and tolerates three response envelopes — no typed service method |
| **Print** | tender header block (code/date/place/status/contact window/bid start/end), items table, dealer-bids table, browser Print button | Static review only | Shows raw `bidStartAt`/`bidEndAt` strings (unformatted); route itself unguarded |

### Not verified (explicitly)

1. **No automated browser/E2E suite** — the app was manually tested by the project owner (2026-11-01),
   including the SMS flow, but there is no repeatable browser test in the repo; the two pure-helper
   suites and static cross-checks remain the automated coverage.
2. **Real JWT / role permissions** were not exercised. `AuthorizationService.canShow` /
   `canRender` short-circuit for `isAdmin` / `isSuperAdmin`, so gating bugs are invisible for admins.
3. **Real SMS replies** were processed during the manual field test (2026-11-01), but there is no
   fixture replaying the gateway payload. Parse statuses (`parsed` / `review` / `unparsed` /
   `no_tender` / `no_dealer`), confidence and review flags remain sample-driven.
4. **Production data volume** (hundreds of dealers, thousands of tenders/messages) was not measured.
5. **Multi-part SMS behaviour** and gateway dry-run are only reflected in the copy of
   `SmsPreviewCard`; no wire-level check.

---

## 7. Tender list (`egg-tenders`)

`EggTenderIndex.jsx`

- Loads `service.getAll({q, status, sectorId, dateFrom, dateTo, page, limit})` with `limit = 50`
  default; `requestRef` guards out-of-order responses.
- Sector dropdown options come from `getOptions()` → `sectors` (`[{value: id, label: name}]`).
- Stat tiles (`EggStatTiles`): **Total tenders** = `pagination.totalRecords` (hint “matching filters”);
  **Running now**, **Total qty**, **Offer value** are computed from the loaded page only (hint “on this
  page”). Do not present them as global totals.
- Table columns: tender code, date, place (`sector.name`), bid start, bid end (localised date+time with
  a `title` fallback), status pill, items count, dealers count, total qty (≥ `xl`), offer value,
  created by (`addedByUser.name` → `addedBy` → `createdByName`), actions.
- Row actions (`rowActions`, `EggTenderIndex.jsx:67-114`) — each has `permission` + optional
  `isVisible(row)`:

  | Action | Permission | Visible when |
  | --- | --- | --- |
  | Edit | `eggTender.update` | status `draft` or `pending` |
  | Bid Board | `eggTender.read` | always |
  | Send SMS | `eggTender.sendSms` | always (any status) |
  | SMS History | `eggTender.read` | always → `/egg-sms-history?tenderId=` |
  | Close Bid | `eggTender.status` | status `running` |
  | Delete | `eggTender.delete` | status `draft` (backend `deleteDraft` also rejects non-draft) |

- **Send SMS** asks `Swal` (“sent to `dealers_count` dealer(s)”), then `POST /{id}/send-sms` with
  `force = false` and toasts the `sent / failed / skipped / dry_run` summary; the backend skips dealers
  already in `smsStatus = sent`, so a re-send reports them under `skipped`.
- `EggTableShell` header shows `<n> tenders` plus one chip per applied filter (code/status/place/dates)
  or “No filters applied”; the reload button re-queries the current page with the **applied** filters.
- Filter semantics are submit-based: `filters` (draft) vs `appliedFilters` (what was queried) are
  separate states; Search always resets to page 1, Reset clears and re-queries.
- On mount the page collapses the app sidebar (`dispatch(handleSidebarCollapsed(true))`) and restores
  it on unmount — same behaviour on all four list pages.

---

## 8. Tender form deep-dive (`egg-tender-create` / `update-egg-tender/:id`)

### 8.1 Load

`Promise.all([service.getOptions(), id ? service.getOne(id) : null])`:

- `GET /tender-options?module=egg` → `{ module{key,label}, nextTenderCode, replyTo, products[],
  dealers[], sectors[] }` (`TenderOptionsService::forModule`).
- Edit mode maps the tender back into form state (`formFromTender`, `EggTenderForm.jsx:97-129`):
  `bidStartAt`/`bidEndAt` are split into date + time (`splitDateTime`), `dealers[].dealerId` becomes
  `dealerIds`, items are read from `payload.items[].productId|unitOfferPrice|quantity`.
- A failed load sets the page-level `error` banner; a spinner replaces the form while `loading`.

### 8.2 Fields

| Field | Control | Notes |
| --- | --- | --- |
| Module | readonly/disabled input | `options.module.label` ?? `activeModule.label` — always **Demo Egg** |
| Tender Code | readonly/disabled input | edit: `tender.tenderCode`; create: `options.nextTenderCode` |
| Tender Date | native `date` | defaults to local “today” (`today()`, not UTC) |
| Place | themed `react-select` | `sectors` from options; clearable + searchable |
| Bid Start / Bid End | two native inputs each (`date` + `time`) | grouped side by side inside one `EggField` |
| Reply To | text | prefilled from `options.replyTo` on create |
| Status | **native `<select>`** | `draft / pending / running / closed`; default `running` |
| Show in upcoming | `Checkbox` | default `true` |
| Items | `TenderItemsGrid` | see 8.5 |
| Dealer Group | themed `react-select` | see 8.3 |
| Dealers | `DealerMultiSelect` | see §9 |

Styling: local `FIELD_INPUT_CLASS` / `FIELD_READONLY_CLASS` constants (not global `form-control`) so the
rounded surface survives both themes; `EGG_SELECT_CLASS_NAMES` adds an `egg-tender-select` menu class
that `components/eggTenderSelect.css` uses to beat the global
`.dashcode-app .select__option--is-selected` rule in light mode. Both selects portal into
`document.body` with `menuPortal: zIndex 9999`.

### 8.3 Dealer-group filter (current behaviour)

Grouping is a **UI-only cascade**; the group never reaches the payload
(`tenderPayload.buildTenderPayload` has no group key, and the backend `tenderPayload()` whitelist does
not accept one).

- Option source: every dealer returned by `/tender-options` (backend pool = **all active dealers, all
  dealer groups** — `TenderOptionsService.php:43-61`), each carrying the raw `dealerGroup` string.
- `normalizeDealerGroups(dealers)` (`dealerFilters.js`): trims, drops blanks/nulls, dedupes
  case-insensitively (first display casing wins), sorts with a locale-independent comparator.
- Dropdown options are `[{value: "", label: "All dealers"}, ...groups]`; the control is searchable and
  clearable, styled with the same select styles.
- `effectiveGroup` = the chosen group, or `""` when a reloaded options payload no longer contains it
  (a stale group can never filter everything away).
- `filterDealersByGroup(dealers, group)` — `""` returns the full list; otherwise case-insensitive
  trimmed equality on `dealerGroup`. Result feeds `DealerMultiSelect.options`, so the picker and the
  “Select all (filtered)” action always agree.
- **Pruning:** `changeDealerGroup` → `pruneDealerIdsByGroup(ids, dealers, next)` keeps only ids whose
  dealer is still visible. It returns the **same array reference** when nothing was dropped, so the
  form state object is reused and no extra render / SMS-preview request fires
  (`EggTenderForm.jsx:394-415`). Choosing “All dealers” (or clearing) never prunes.
- Consequence to remember: **dealers with an empty `dealerGroup` are only reachable under
  “All dealers”** — pick any concrete group and they are pruned from the selection and hidden from the
  picker.
- **No auto-selection** of dealers happens anywhere (no “select all on group change”). The only bulk
  helper is the menu-header button inside `DealerMultiSelect` (§9).

### 8.4 Contact window derived from the bid schedule

Client decision (2026-11-02), implemented in `tenderPayload.js`:

```js
contactWindowFromSchedule({ bidStartTime, bidEndTime })
  → { contactTimeFrom: bidStartTime || "", contactTimeTo: bidEndTime || "" }
```

- The API contract is unchanged: the form still posts `contactTimeFrom` / `contactTimeTo`, but they are
  **always** copied from the bid start/end **times** (the times only, not the full datetime).
- There is no contact-window input on the form; the panel subtitle states “The bid window is also the
  contact window printed in the SMS.”
- The backend renders the window into the SMS body as `Contact Time hh.mm A-hh.mm A`
  (`TenderSmsBodyGenerator::timeLabel`), and the print layout prints `tender.contactTimeFrom` /
  `contactTimeTo` (`PrintEggTenderBids.jsx`).
- `joinDateTime(date, time)` builds `bidStartAt` / `bidEndAt` as `"YYYY-MM-DD HH:mm"` with a `00:00`
  fallback.
- `tenderPayload.test.js` locks down the derivation, the key set, number coercion, dealer-array
  copying and the empty-form case.

### 8.5 Items grid

`TenderItemsGrid` (props `items`, `productOptions`, `onChange`, `errors`, `disabled`):

- Row shape `{ productId, unitOfferPrice, quantity }`; `emptyItem()` is `{ "","","" }`.
- Product is a themed `react-select` (searchable, clearable, `formatOptionLabel` renders
  `label` + `shortName · unitName`), portaled to `body`, `maxMenuHeight 220`.
- Price (`step 0.01`) and quantity (`step 1`) are numeric right-aligned inputs with
  `aria-label="… of row N"`; Row Total = price × qty; footer shows `N items`, **Add Item** and a
  **Grand Total**.
- Delete removes the row, except the last one, which is reset to an empty row — the grid is never empty.
- Per-row validation messages arrive as `errors[rowIndex] = {product, price, quantity}` and are rendered
  inside each `EggField`. `itemErrors` is cleared on any grid change.

### 8.6 SMS preview

- Debounced (500 ms) `POST /egg-tenders/sms-preview` with the **full tender payload**; skipped while
  `smsBodyDirty` (user edited the textarea) and skipped when no row has product + price > 0 + qty > 0.
- `previewRequestRef` sequence number discards stale responses.
- Response: `{ data: { smsBody }, smsBody }` → the service returns `data`, and the form reads
  `result.smsBody`.
- `SmsPreviewCard`: textarea (6 rows), **Regenerate** (clears the dirty flag then re-requests), **Copy**
  (clipboard with toast fallbacks), `n characters`, `n SMS parts` (160-char parts), amber warning
  when multi-part.
- Backend validation of the preview call is `items` (each with `productId`, `unitOfferPrice > 0`,
  `quantity > 0`), plus optional `tenderDate`, `sectorId`, `tenderCode`, `contactTimeFrom/To`,
  `replyTo`. `dealerIds`, `status` and `showUpcoming` are simply ignored server-side.

### 8.7 Validation (`validateForm`)

Ordered first-error messages: tender date → place → bid start date+time → bid end date+time → end must
be strictly after start → at least one dealer. Then per-row errors (product, price > 0, qty > 0), the
summary “Every tender item needs a product, an offer price and a quantity.”, and finally “Add at least
one tender item.”

Errors show both as the page banner and as a `toast.error`; `savingRef` prevents double submits.

### 8.8 Save vs create-and-send

| Button | Gate | Behaviour |
| --- | --- | --- |
| **Cancel** | — | navigate back to the list |
| **Save Tender** | `Renderer [eggTender.create]` or `[eggTender.update]` (mode dependent, `savePermission`) | `POST /egg-tenders` or `POST /egg-tenders/{id}`, toast “Tender created/updated.”, navigate to the list |
| **Create & Send SMS** | `Renderer [savePermission, eggTender.sendSms]` (**both**) | saves first, then `POST /{id}/send-sms` with `force = false`, toast with `sent/failed/skipped/dry_run`, navigate to the list |

Payload (`buildTenderPayload`): `tenderDate, sectorId, bidStartAt, bidEndAt, contactTimeFrom,
contactTimeTo, replyTo, status, smsBody, showUpcoming, dealerIds[], items[{productId, unitOfferPrice,
quantity}]`. Numbers are coerced; `dealerIds` is copied so the form state is never aliased.

Backend: `applySmsBody` **keeps a non-empty `smsBody` as-is** and only regenerates when it is empty —
so the text persisted (and later sent) is the last preview text, including any hand edits.

---

## 9. Dealer multi-select (`DealerMultiSelect`)

`src/pages/egg-tenders/components/DealerMultiSelect.jsx`

- Required API: `options: [{value, label, dealerCode, phone, alterPhone, zoneName, dealerGroup}]`,
  `value: number[]`, `onChange(ids: number[])`, `disabled`, `error`, `label`, `placeholder`.
- **Count-only collapsed field:** the custom `ValueContainer` always renders
  `N dealer(s) selected · FirstDealer +N-1` (or the placeholder) and the real react-select input stays
  mounted but visually hidden (`opacity-0`, `pointer-events-none`) — so focus/typing keep working and
  the control height never grows. `MultiValue` is a no-op component: **no chips, ever**.
- Option row: visual checkbox + trade name + secondary line
  `dealerCode · phone · zoneName`.
- `filterOption` searches name, code, phone, alternate phone, zone and the id.
- Sticky menu header: `N dealers` counter, **Select all (filtered)** (adds only currently-visible
  options to the selection) and **Clear all**; both `onMouseDown={preventDefault}` so the search input
  keeps focus.
- Menu: `isMulti`, `isSearchable`, `isClearable`, `closeMenuOnSelect={false}`,
  `hideSelectedOptions={false}`, `menuPlacement="auto"`, `maxMenuHeight={260}`,
  `menuPortalTarget={document.body}` (`menuPortal: zIndex 9999`).
- `selectedOptions` maps ids back to options and keeps unknown ids as `{value, label: "#id"}` so a
  selection survives an options reload.
- Dark mode is read from `state.layout.darkMode`; the whole style object is memoized per theme.
  `components` map is module-level so react-select never remounts (and never loses focus).
- Below the control: a hint line (`N dealers selected` / `No dealer selected yet`) and an optional
  error line (`role`-less span, rose text).

---

## 10. Bid board (`egg-tenders/:id/bids`)

`EggTenderBids.jsx` + `components/EggBidEditModal.jsx`

- `GET /egg-tenders/{id}/bids` → `{ tender, items[], bids[], bidsCount }`
  (`EggTenderService::bidBoard`). **Bids are only the latest per dealer/item** (`isLatest = true`,
  ordered by `unitBidPrice` desc then id desc); the full reply history lives in **All Bids**.
- Header: eyebrow = tender code; chips for tender date and place (`tender.sector.name`); actions
  **Back**, **Print** (`eggTender.print` → `/_print/egg-tender-bids-print/{id}`), and inside
  `Renderer [eggTender.status]` **Close Bid** (when `!finished && status !== "closed"`) and **Finish**
  (only when `status === "closed" && !finished`). Both confirm with `Swal`, then reload the board.
- Stat tiles: Items (`items.length`), Dealers (distinct dealer ids across the loaded bids), Total Bids
  (`bidsCount ?? bids.length`), Status (pill).
- **Items table**: product (+short name), quantity, offer price, highest bid (always numeric; `0.00`
  when none), total bid count, **Selected Price**, total bid price (`totalBidPrice ?? acceptedTotalPrice`).
  - Selected price is an input **only** when `authorization.canShow("eggTender.selectPrice")` **and**
    the tender status is `running`; otherwise it renders as text (`0.00` when none).
  - Editing is draft → commit on `blur`/Enter: `POST /{id}/select-price {tenderItemId, price}`; a blank
    input posts `0`; unchanged values short-circuit; a success toast + board reload. The backend rejects
    `closed`/`finished` tenders.
- **Latest bids table**: bid id, dealer (name + phone), product, bid qty, bid price, total, source
  (`rules/manual/ai` → Rules/Manual/AI chip), confidence (`n%`), review pill
  (`needsReview` → “Needs review” / “Reviewed”), received (localised `createdAt`), actions
  **Edit Bid** (`eggBid.update`) and **View Message** (`eggMessage.read`).
  - **View Message** navigates to `/egg-messages?q=<dealerPhone>` — it filters the inbox by the
    dealer's phone number, not by `smsMessageId`.
- `EggBidEditModal` (`open`, `setOpen`, `bid`, `onSaved`): shows dealer/tender/product/phone context,
  optional raw reply, and posts **only** `bidQuantity` + `unitBidPrice` (`POST /egg-bids/{id}`); the
  backend recomputes `totalBidPrice` and stamps `editedBy`. Validates qty > 0 and price > 0.
- Both tables have their own **Reload** action; empty states read “No items on this tender” /
  “No bids received yet”.
- No pagination: the board is one request per reload.

---

## 11. Bid lists (`egg-bids`, `egg-sale-bids`)

`EggBidIndex.jsx` — one component, `mode="all" | "sale"` (routes in `App.jsx:1901-1902`).

- `mode="sale"` only adds `sale: true` to the existing query; title/subtitle/empty text switch too.
- **All Bids is the full history**: the query never sends `latest`, so superseded replies appear as
  separate rows (the backend supports `latest=…` but the page does not use it).
- Filters (`BidFilters`): `q` (bid id, dealer name/code/phone, raw reply, tender code — backend ILIKE; **product is not searched** despite the placeholder text),
  `tenderId` and `dealerId` (themed react-selects, options: tenders `limit=200`, dealers from
  `/tender-options`), `needsReview` (`1` / `0`), `parseSource` (`rules/manual/ai`), `dateFrom`,
  `dateTo` (on `created_at`).
- Stat tiles: Total bids (`totalRecords`), Needs review / Marked sale / Bid value (page-scoped, hint
  “on this page”).
- Table: bid id (≥ `xl`), tender code, product (+ short name), dealer (+ code or phone), bid qty, bid
  price, total, source chip (colour-coded), confidence (bar + `%`, ≥ `xl`), review pill, sale pill
  (≥ `lg`, “Sold”/“Not sold”), received, actions.
- Row actions:
  - **Edit** (`eggBid.update`) → `EggBidEditModal` (same component as the board).
  - **Mark Sale** (`eggBid.sale`, hidden when `row.sale` already true) → `Swal` → `POST /egg-bids/{id}/sale`.
    Backend sets `sale = true`, `salePrice = unitBidPrice`, `status = accepted`.
  - **Delete** (`eggBid.delete`, danger) → `Swal` → `DELETE /egg-bids/{id}`. Backend unlinks the source
    `EggSmsMessage` (clears `bidId`, sets `parseStatus = unparsed`, clears `reviewedBy/At`) and, when the
    deleted bid was the latest, promotes the previous bid for the same tender item + dealer back to
    `isLatest`. That message therefore reappears as **Fix Bid**-able in the inbox.
- `EggTableShell` summary shows `<n> bids` + applied-filter chips; `TablePagination` drives pages;
  reload re-queries the current page with the applied filters.

---

## 12. Message inbox (`egg-messages`) and Fix Bid

`EggMessageIndex.jsx` + `components/MessageFilters.jsx` + `components/FixBidModal.jsx`

- `GET /egg-sms-messages` ordered `timeMo desc, id desc`; rows expose `timeMo`, `mobile`, `message`,
  `tenderCode`, `productName`, `price`, `qty`, `parseStatus`, `parseConfidence`, `parseNotes`,
  `bidId`, `dealerName`, `replyNumber`, `reviewedBy/At`, nested `dealer`/`tender`/`tenderItem`/`bid`.
- Table: received (`timeMo` ?? `createdAt`), dealer (“Unmatched” + mobile), message (truncated to
  `max-w-[320px]` with `title`), tender, product, price (`≥ lg`), qty (`≥ lg`), status pill,
  confidence (`≥ lg`), actions.
- Parse statuses rendered by `EggStatusPill`: `parsed` (emerald), `review` / `needs_review` (amber),
  `unparsed` (rose), `no_tender` (amber), `no_dealer` (rose); unknown values are humanised.
- Stat tiles: Total messages (`totalRecords`), Parsed / Needs review / Unmatched — the last three are
  counted on the current page from `parseStatus`.
- Filters: `q` (mobile or message text), `tenderId`, `dealerId`, `parseStatus`, `dateFrom`, `dateTo`
  (on `timeMo`). The panel’s helper line shows “N of 6 filters set”.
- **Query-string seeding** (initial state only): `q`, `parseStatus`, `tenderId`. `dealerId`, `dateFrom`
  and `dateTo` are ignored from the URL. Current in-app links:
  bid board → `?q=<dealerPhone>`; tender list **SMS History** → `/egg-sms-history?tenderId=`.
- **Fetch Messages** (`Renderer [eggMessage.fetch]`): `Swal` confirmation → `POST
  /egg-sms-messages/fetch-now` (runs `php artisan egg:fetch-sms-replies`) → the artisan output is
  stored and shown in a collapsible `<details>` block (“Last fetch output”) → success toast → reload
  the current page.
- **View** (`eggMessage.read`, always visible): `Modal` with a mobile/dealer header + status pill, a
  definition list (mobile, reply number, dealer, tender, product, price, qty, received, status,
  confidence, bid id), the raw message body in a mono block, and `parseNotes` when present.
- **Fix Bid** (`eggMessage.resolve`, visible when `parseStatus !== "parsed"`): opens `FixBidModal`
  prefilled from the row (`tenderId`, `tenderItemId`, `dealerId`, `price`, `qty`):
  - loads tenders (`limit=200`) on open; item options come from `GET /egg-tenders/{tenderId}`
    (`items[].productName`); dealers come from the page, with an internal `getOptions()` fallback so the
    modal also works standalone;
  - changing the tender resets `tenderItemId`;
  - submit is disabled until tender + item + dealer + price > 0 + qty > 0;
  - `POST /egg-sms-messages/{id}/resolve-bid {tenderId, tenderItemId, dealerId, unitBidPrice, bidQuantity}`.
- **What clears the flag** (backend `BidReplyProcessor::resolveManually`): in one transaction it
  demotes any existing `isLatest` bid for that item+dealer, then **updates the bid already linked to the
  message when `message.bidId` is set** (else creates a new bid with `parseSource = manual`,
  `needsReview = false`, `status = pending`), and finally writes on the message:
  `tenderId`, `tenderItemId`, `dealerId`, `price`, `qty`, `parseStatus = "parsed"`, `bidId`,
  `reviewedBy`, `reviewedAt`. The inbox row therefore leaves the Fix-Bid-able set after a reload.
- The Fix Bid select menus use `menuPortal: zIndex 100000` because the shared `Modal` renders at
  `z-[99999]` (`src/components/ui/Modal.jsx:51,132`) — any new select inside a modal must do the same.

### SMS history (`egg-sms-history`)

`EggSmsHistoryIndex.jsx`

- Talks to `GET /egg-sms-histories` **through `ServiceBase.axios`** (`endpoints.history`) because
  `EggMessageService` has no history method. It tolerates `{data: [...]}`, `{data: {data: [...]}}` and a
  bare array, and reads `meta` from the payload or the envelope.
- Filters: tender (themed select, seeded from `?tenderId=`), dealer (themed select), status
  (`sent` / `failed` / `dry_run`), `dateFrom`, `dateTo` (on `created_at`).
- Table: time (`createdAt` localised), tender code, dealer, mobile (`smsToMobile`), message (truncated,
  `title`), status pill (Sent/Failed/Dry run), sent by (`sentByName`).
- Stat tiles: Total messages (`totalRecords`), Sent / Failed / Dry run (page-scoped).

---

## 13. Print (`/_print/egg-tender-bids-print/:id`)

`PrintEggTenderBids.jsx`

- Loads the same bid-board payload and renders plain semantic tables (no egg kit components): header
  block with tender code, date, place, status, **Contact Time** (`contactTimeFrom - contactTimeTo`),
  Bid Start / Bid End (raw strings), then **Tender Items** (product, quantity, offer price, highest bid,
  total bids, selected price, total bid price) and **Dealer Bids** (bid id, dealer, mobile, product,
  qty, bid price, total, source, received).
- The only interactive element is a `window.print()` button, hidden by `print:hidden`.
- `PrintLayout` strips the sidebar/app chrome. Loading and error states are plain paragraphs.

---

## 14. Shared component & state conventions actually in use

The egg pages were rebuilt on the **egg kit** (`src/components/egg/*`, barrel `index.js`), not on the
generic `TableFilters` / `TableToolbar` / `TableCard` / `DataTable` stack. Verified imports across the
nine egg files:

| Component | Source | Used for |
| --- | --- | --- |
| `EggPage` | `@/components/egg` | page header (amber eyebrow pill, `h1`, subtitle, actions) + `space-y-4` section stack |
| `EggStatTiles` | ″ | 2/4-up KPI tiles; `loading` only blanks `null` values; `hint` distinguishes “matching filters” vs “on this page” |
| `EggFilterPanel` | ″ | `<form>` wrapper: responsive grid, Reset + submit Search (disabled/spinner while loading), helper text |
| `EggPanel` | ″ | bordered section with title/subtitle/actions and `bodyClassName` (`p-0` for tables) |
| `EggField` | ″ | label (+ `*` for `required`), children, inline `error` or `hint` |
| `EggTable` | ″ | generic table: column defs `{key, header, render(row, index), headerClassName, cellClassName}`, sticky header, `rowKey`, loading row, `EggEmptyState`, `maxHeightClass` |
| `EggTableShell` | ″ | card wrapper with `summary` slot, `actions`, reload button (`aria-label`/`title`), `footer` slot |
| `EggRowActions` | ″ | `…` menu portaled to `body` (`z-[70]`), filters by permission + `isVisible`, closes on outside click / Esc / resize / scroll |
| `EggStatusPill` | ″ | status → tone + label map (`draft/pending/running/closed/review/parsed/unparsed/no_tender/no_dealer/sent/failed/dry_run/sold/unsold`) |
| `EggButton` / `eggButtonClass` | ″ | variants `primary`, `subtle`, `outline`, `success`, `warning`, `danger`, `ghost`; sizes `sm`, `md` |
| `TablePagination` | `@/components/table` | the only generic-table import left: `pagination={{first, rows, page, totalRecords}}` + `loadDeliveries(page, limit)` (legacy prop name) |

State conventions on every list page:

1. `filters` (draft) and `appliedFilters` (last queried) are separate; `filtersRef` keeps the latest
   draft for callbacks.
2. `requestRef` sequence guards stale responses; the cleanup bumps it on unmount.
3. `pagination` uses 0-based `page` + `first` + `rows` + `totalRecords`, derived from
   `meta.current_page / per_page / total` (falling back to the requested page/limit).
4. Feedback: `toast.success` / `toast.error` from `react-toastify`. List-page row actions and Fetch
   Messages confirm with `Swal.fire({... showCancelButton: true})`; the forms (`Save Tender`,
   `Create & Send SMS`) and the edit/fix modals submit directly without a second confirmation.
   Backend `{success:false}` bodies are converted into thrown errors only where explicitly coded
   (tender/bid list actions), not globally in the services.
5. Errors render as a rose `role="alert"` banner above the table (list pages) or under the header
   (form); the table keeps its own loading/empty states.
6. Dialogs use the shared `Modal` (`activeModal`, `onClose`, `title`, `centered`, `themeClass`,
   `labelClass="hidden"`); nested react-select menus must portal above `z-[99999]`.

---

## 15. API contract (fields the pages actually read)

Base paths come from `activeModule.endpoints`; everything is under `/api/v2` and requires the app JWT.

### `GET /tender-options?module=egg`

Reads `module.label`, `nextTenderCode`, `replyTo`, `sectors[{id,name}]`, `products[{id, productName,
shortName, unitName}]`, `dealers[{id, tradeName, dealerCode, dealerGroup, phone, alterPhone,
zoneName}]`.

### Tenders

| Call | Request fields | Response fields read |
| --- | --- | --- |
| `GET /egg-tenders` | `q, status, sectorId, dateFrom, dateTo, page, limit` (`q` → tenderCode ILIKE; dates on `tenderDate`) | `id, tenderCode, tenderDate, sector.name, bidStartAt, bidEndAt, status, items_count, dealers_count, totalQuantity, totalOfferValue, addedByUser.name` + `meta{current_page, per_page, total}` |
| `GET /egg-tenders/{id}` | — | `tenderCode, tenderDate, sectorId, bidStartAt, bidEndAt, replyTo, status, smsBody, showUpcoming, items[{id, productId, unitOfferPrice, quantity, productName}], dealers[{dealerId, dealer{...}}]` |
| `POST /egg-tenders` · `POST /egg-tenders/{id}` | `tenderDate, sectorId, bidStartAt, bidEndAt, contactTimeFrom, contactTimeTo, replyTo, status, smsBody, showUpcoming, dealerIds[], items[{productId, unitOfferPrice, quantity}]` | `id` (needed for create-and-send) |
| `POST /egg-tenders/sms-preview` | same payload (server validates `items`, dates, `sectorId`, `contactTimeFrom/To`, `replyTo`; ignores `dealerIds`, `status`, `showUpcoming`) | `data.smsBody` |
| `POST /egg-tenders/{id}/send-sms` | `{force: false}` | `data{sent, failed, skipped, dry_run}` |
| `POST /egg-tenders/{id}/status` | `{status}` | not called by any page (`updateStatus()` is dead code) |
| `POST /egg-tenders/{id}/close` | — | board/list reload |
| `POST /egg-tenders/{id}/finish` | — | board reload; backend sets `finished = true` |
| `GET /egg-tenders/{id}/bids` | — | `tender{tenderCode, tenderDate, sector.name, status, finished, contactTimeFrom, contactTimeTo, bidStartAt, bidEndAt}`, `items[{id, productName, shortName, quantity, unitOfferPrice, highestBid, bidsCount, unitBidAcceptedPrice, totalBidPrice, acceptedTotalPrice}]`, `bids[]` (latest only), `bidsCount` |
| `POST /egg-tenders/{id}/select-price` | `{tenderItemId, price}` | item; rejects closed/finished tenders |
| `GET /egg-tenders/{id}/sms-history` | `page, limit, status` | **not used** — the UI uses global `/egg-sms-histories?tenderId=` (`getSmsHistory()` is dead code) |
| `GET /egg-tenders/next-code` | — | **not used** — the form reads `options.nextTenderCode` (`getNextCode()` is dead code) |

### Bids

| Call | Request fields | Response fields read |
| --- | --- | --- |
| `GET /egg-bids` | `q, tenderId, dealerId, dateFrom, dateTo, needsReview, parseSource, sale, page, limit` (+ unused `latest`) | `id, tenderCode, productName, shortName, dealerName, dealerCode, dealerPhone, bidQuantity, unitBidPrice, totalBidPrice, parseSource, parseConfidence, needsReview, sale, createdAt` + `meta` |
| `POST /egg-bids/{id}` | `bidQuantity, unitBidPrice` only | success flag; list/board reload |
| `POST /egg-bids/{id}/sale` | — | sets `sale`, `salePrice`, `status = accepted` |
| `DELETE /egg-bids/{id}` | — | unlinks the SMS message, re-promotes a previous latest bid |

### Messages & history

| Call | Request fields | Response fields read |
| --- | --- | --- |
| `GET /egg-sms-messages` | `q, dateFrom, dateTo, parseStatus, tenderId, dealerId, page, limit` (`q` → mobile, message, dealer name/phone; dates on `timeMo`) | `id, mobile, replyNumber, message, timeMo, price, qty, tenderCode, productName, dealerName, parseStatus, parseConfidence, parseNotes, bidId, createdAt` + `meta` |
| `POST /egg-sms-messages/fetch-now` | — | `data.output` (artisan output) |
| `POST /egg-sms-messages/{id}/resolve-bid` | `tenderId, tenderItemId, dealerId, unitBidPrice, bidQuantity` | resolved bid (the modal only needs success) |
| `GET /egg-sms-messages/{id}` | — | **not used** (View renders the list row; `getOne()` is dead code) |
| `GET /egg-sms-histories` | `tenderId, dealerId, status, dateFrom, dateTo, page, limit` | `createdAt, tenderCode, dealerName, smsToMobile, message, status, sentByName` + `meta` |

Rows for the bid board are requested without a `limit`, so the board always shows every latest bid of
that tender. Lists default to `limit=50`; the backend clamps `limit` to 1…500.

---

## 16. Runbook / troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Page renders blank / only the shell | Exception during render, or the chunk failed to load | DevTools console; check the import barrel `@/components/egg` still exports the component; hard reload |
| Every egg API returns 401 / the app bounces to login | Expired or missing JWT (`jwt.verify` middleware wraps the whole `/api/v2` group) | Re-login; check the token in `localStorage` |
| Requests return 403 / `success:false` with “Failed to …” | Route/api mismatch, wrong id, or backend validation (`FormRequest`) | Read the toast + response body; the pages surface `error.response.data.message` |
| Sidebar groups missing | No `eggTender.* / eggBid.* / eggMessage.*` permission on the role; a group disappears when all children are filtered out | Assign the keys on the role-permission screen, or log in as admin/superadmin (`canShow` short-circuits) |
| Buttons/row actions missing but the page loads | `<Renderer>` requires **all** listed permissions and `EggRowActions` needs the exact key | Check `src/constant/permissions.js`, then re-check `canRender` vs `canShow` semantics |
| Menu entries visible but actions do nothing | Icon/permission mismatch after a rename, or `isVisible(row)` excluded the row (e.g. Edit only for `draft|pending`) | Re-read the `rowActions` table in §7 / §11 |
| Place / dealer / tender / product dropdowns empty | `GET /tender-options` failed (see the error banner), or the filters returned nothing (`sectors` must be approved rows; products must be approved + in the egg category; dealers must be `active`) | Check the banner, then the backend config `config/egg_module.php` (`category_name`, `reply_to`) |
| Dealer picker looks “half empty” after choosing a group | Correct behaviour: the picker is filtered, ungrouped dealers are hidden and pruned | Pick “All dealers” to widen; see §8.3 |
| SMS preview stays empty | No valid item row yet (product + price > 0 + qty > 0), `smsBodyDirty` is set (you edited the text), or the preview request failed (rose `previewError` line inside the SMS panel) | Fill a row, press **Regenerate**, read the preview error |
| Preview text/`[T…]` code differs from the saved tender code | The backend regenerates the code inside `generateForPreview` (prefix `T`), the client never sends `tenderCode`, and `applySmsBody` keeps the client body verbatim | Fix the payload/generator to send the real `tenderCode` (or generate the body server-side at save); **Regenerate alone does not fix it** — it always uses the next `max(id)+1` code |
| Send fails / everything reports as `skipped` | Gateway not configured, or all dealers already have `smsStatus = sent` and `force = false` (the UI never sends `force: true`) | Check the SMS gateway config and the tender SMS history; backend logs |
| Send reports `dry_run` | Gateway in dry-run mode | Expected outside production |
| Bid board empty | No parsed replies yet (`isLatest` rows only), or the tender has no items | Inbox → **Fix Bid**, or `POST /egg-sms-messages/fetch-now` |
| Selected price input not editable | Permission `eggTender.selectPrice` missing **or** tender status is not `running` (the backend also rejects `closed`/`finished`) | Status + permission check |
| No **Finish** button | It only appears when `status === "closed"` and `finished` is still false | Press **Close Bid** first |
| All Bids looks like it has duplicates | By design: every reply/version is a row (`isLatest` is not filtered) | Use the bid board for one-row-per-dealer |
| **Fix Bid** missing / disabled | Row `parseStatus === "parsed"`, or no `eggMessage.resolve` permission; inside the modal the submit needs tender + item + dealer + price + qty | Reset the status by deleting the linked bid (backend sets the message back to `unparsed`) |
| Pagination jumps back to page 1 or resets filters | Search/reset always go to page 1; reload keeps `appliedFilters` while the panels show the draft state | Press **Search** to apply edits, reload to re-query the current page |
| Counts in tiles don’t match the row count | All tiles except “Total …” are page-scoped | Read the `hint` under each tile |
| Print page is blank or unformatted | Route `/…` missing `/_print/` prefix, or the bid-board fetch failed (the page shows the error paragraph) | Open it from the bid board’s **Print** button; check the network tab |
| Odd colours in select menus | Global `.dashcode-app .select__option--is-selected` outranks react-select | Keep the `egg-tender-select` menu class + `components/eggTenderSelect.css`, and the `menuPortal` z-index |

---

## 17. Known limitations & next steps

1. **Permission gating is client-side only.** `routes/api.php:1456-1491` puts the egg endpoints in the
   `jwt.verify` group; no controller calls `authorize()` and no permission middleware guards them. Any
   authenticated user with the URL can call the API.
2. **No route guard.** The eight egg routes have no `<Renderer>` / wrapper, unlike some other modules
   (e.g. `ExpenedDesertAccess`); deep links render for users without the permission.
3. **Page-scoped numbers.** Only “Total …” tiles use `meta.total`; review/sale/sent/parsed counters are
   computed from the loaded page. Users may read them as globals.
4. **Dealer pool widening.** The backend dealer pool is *all active dealers of every dealer group*
   (`TenderOptionsService.php:43-61`); the frontend narrows it by the free-text `dealerGroup` column.
   Consequences: large payloads, no server-side search, groups are strings (no master table, typos ⇒
   phantom groups), ungrouped dealers are only reachable under “All dealers”, and choosing a group can
   silently drop a valid selection.
5. **Sell/bid history visibility.** The board shows only `isLatest`; All Bids shows everything but
   offers no `latest` toggle even though the backend supports it. Bid versions are only distinguishable
   by id/created time.
6. **`smsBody` is client-owned on save.** Because the form always posts a (preview-generated) body, the
   backend never regenerates it; a stale preview (e.g. after changing an item right before saving
   without waiting for the debounce) is persisted. Also the preview's tender code is generated
   server-side and may differ from the code assigned at save.
7. **No automated live E2E verification** — the app and SMS flow were manually tested by the project
   owner (2026-11-01); the real JWT/role matrix, an automated browser pass and production data volume
   are still unmeasured.
8. **Performance on large dealer lists / long pickers** is unmeasured; `DealerMultiSelect` renders the
   whole filtered list (virtualisation not implemented), and each keystroke re-filters synchronously.
9. **Dead code to clean up:** `EggTenderService.getNextCode()`, `getSmsHistory()`, `updateStatus()`,
   `EggMessageService.getOne()`; unused permissions `eggBid.print`, `eggMessage.print`; unused backend
   routes `GET /egg-tenders/{id}/sms-preview` and `GET /egg-sms-messages/sms-history`.
10. **Send SMS has no force path.** The UI always posts `force = false`, so re-sending to already
    notified dealers silently reports `skipped`; there is no “resend” affordance.
11. **All Bids / Sale Bids share one component**; any divergence (columns, actions) must be
    conditionals on `saleMode`, not a fork.
12. **SMS history has no service method** and tolerates three response envelopes — worth normalising
    into `EggMessageService.getHistory()` with a single contract.
13. **Print page** prints `bidStartAt`/`bidEndAt` as raw strings (no localised formatting) and has no
    signature/footer block.

Suggested next steps, in order: backend permission middleware + route guards → automated browser/E2E
pass (manual smoke already done) → `smsBody`/`tenderCode` consistency fix → dealer-group master data
(or server-side dealer search) → `latest` toggle on All Bids → virtualised dealer picker if the pool
keeps growing.

### Tests

- `src/pages/egg-tenders/dealerFilters.test.js` and `tenderPayload.test.js` (vitest, jsdom, included by
  `vitest.config.js` → `src/pages/egg-tenders/**/*.test.{js,jsx}`).
- Run just these: `npx vitest run --config vitest.config.js src/pages/egg-tenders`.
- **No component/page tests exist** for the four list pages, the form, either modal, or the print page.

---

## 18. Cloning for another module

The egg module is parameterised, but not extracted: pages import `activeModule` and the concrete
`permissions.eggTender` / `eggBid` / `eggMessage` objects directly.

1. **`src/constant/modules.js`** — add a second module object (`key`, `label`, `tenderLabel`,
   `bidLabel`, `messageLabel`, `historyLabel`, `dealerGroup`, `endpoints`, `routes`, `permissions`) and
   stop exporting a single `activeModule` (e.g. export a map + `moduleFor(key)`), or duplicate the file.
2. **`src/constant/permissions.js`** — add the equivalent `xxxTender` / `xxxBid` / `xxxMessage` groups
   with the same action keys (`create, read, update, delete, print, sendSms, status, selectPrice` /
   `read, update, delete, sale, print` / `read, fetch, resolve, print`), and seed them with a backend
   migration like `2026_11_01_100007_seed_egg_tender_permissions.php`.
3. **`src/constant/data.js`** — add the three nav groups with the target module's colours/icons and the
   `permission` of each child.
4. **Router** — add the eight routes (+ the `_print` route) in `src/App.jsx`, passing `mode` where the
   list is shared.
5. **Services** — clone `EggTenderService` / `EggBidService` / `EggMessageService` (or make the URL base
   a constructor argument) and point `endpoints` at the new API prefix; keep the `{data, meta}` shape.
6. **Pages** — copy `src/pages/egg-tenders|egg-bids|egg-messages` (including `dealerFilters.js`,
   `tenderPayload.js`, their tests and `eggTenderSelect.css`). Replace the concrete
   `permissions.eggTender|eggBid|eggMessage` imports with the module's permission group
   (`permissionFor(...)` already exists for this). Endpoint paths are already read from
   `activeModule.endpoints` (including `EggSmsHistoryIndex`), so only the module object needs cloning.
7. **Dealer-group behaviour is data-driven, not config-driven** — it groups by whatever `dealerGroup`
   string `/tender-options` returns. If the new product line uses a different column, change the field
   name in `dealerFilters.js` (and its tests) plus `TenderOptionsService`.
8. **Backend** — duplicate `EggTenderController` / `EggBidController` / `EggMessageController`,
   `EggTenderService`, `TenderOptionsService`, `TenderSmsBodyGenerator`, `BidReplyProcessor`, the
   resources, the `egg:fetch-sms-replies` command and the `egg_module` config (`category_name`,
   `dealer_group`, `tender_prefix`, `reply_to`, `label` — note the snake_case keys). Keep the response field names identical or
   the pages need edits.
9. **Do not hard-code** labels, routes, endpoints or permission strings in the copied pages — that is
   exactly what `modules.js` exists for.
