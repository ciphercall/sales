# Egg Tenders, Bids & SMS

The egg module adds three related submodules to the accounts API:

| Submodule | Purpose |
| --- | --- |
| Egg Tenders | Create a tender, pick dealers (**any** `status='active'` dealer; the form narrows the list by `dealerGroup`), add product rows, generate the notification SMS and send it. |
| Egg Bids | Auto-create bid rows from the dealers' SMS replies, compare, correct, accept a price, close and finish. |
| Egg Messages | Inbound reply inbox, manual **Fix Bid** resolution and the outbound SMS history. |

All routes live inside the existing `v2` + `jwt.verify` group (`routes/api.php:387`, egg block at
`routes/api.php:1455-1491`). There is **no permission middleware** on these routes — the
`eggTender.*` / `eggBid.*` / `eggMessage.*` permissions are enforced by the React client only.

Audited against `main` at `a3fa123` (backend) and `e8fa9737` (client) — see
[§14 Verification evidence](#14-verification-evidence) for exactly what was checked and what was not.

---

## 1. Current stage (audited)

### 1.1 Status per submodule

| Submodule | Implemented | Verified | Known gaps |
| --- | --- | --- | --- |
| **Tenders** (`EggTenderController`, `EggTenderService`) | Full CRUD, items/dealers sync, status/close/finish, accept-price, SMS preview, bid board, per-tender SMS history. | Code audited; **manual app test by the project owner (2026-11-01)**; feature tests create tenders through `EggTenderService::create()`. No tender-controller HTTP test. | Tender code is `max(id)+1` with no lock (race on concurrent create). Delete allowed for drafts only. `bidBoard` is latest-only. |
| **Bids** (`EggBidController`) | List with filters, inline update, mark sale, delete with `isLatest` recovery. | Audited; **manual app test by the project owner (2026-11-01)**; `destroy()` is covered by a feature test (`test_deleting_the_latest_bid_restores_the_previous_one`). `index/update/sale` have no automated test. | `/sale` does not clear a previous sale bid for the same item/tender. Bid board shows only `isLatest = true`; full history lives in Egg Bids → All Bids. |
| **Messages** (`EggMessageController`) | Inbox with filters, single message + linked bid, manual resolve (`/resolve-bid`), global outbound history, `fetch-now` (runs the artisan command in-request). | **Manual app test by the project owner (2026-11-01, inbox + SMS flow)**; manual resolution covered by `test_manual_resolution_clears_the_review_flags`. Inbox/history endpoints otherwise audited. | `fetch-now` runs synchronously inside the HTTP request with no `--limit`; a large unread queue can time out. |
| **SMS gateway** (`MramSmsService`) | Outbound `GET` send + inbound `getUnreadReplies` fetch, key sanitisation, `MRAM_DRY_RUN`. | **Manual field test by the project owner (2026-11-01): SMS processed correctly.** No automated live-gateway test. | No automated live-gateway fixture; outbound has no retry. The reply payload keys were exercised by the manual test but are not pinned by a fixture (see §12.5). |
| **Parser** (`RuleBasedBidReplyParser`) | Bangla/Arabic digit folding, `x`/`×` normalisation, tender code, product keyword, ordinal, labelled/`@`/`*`/currency/unit-value extraction, confidence score, note codes. | **Manual SMS flow (2026-11-01)** + 21 unit tests (`tests/Unit/EggBidReplyParserTest.php`) + 8 feature tests (`tests/Feature/EggBidReplyProcessorTest.php`) — static count, see §14. | No AI driver (seam only). Rule coverage is sample-driven, not exhaustive over real dealer SMS. |
| **Scheduler / command** (`FetchEggSmsReplies`, `app/Console/Kernel.php:21-25`) | `egg:fetch-sms-replies [--limit=0] [--no-parse]`, scheduled `everyFiveMinutes()->withoutOverlapping()` when `EGG_SMS_FETCH_ENABLED=true`. | Audited; the fetch/processing path was **exercised manually (2026-11-01)**. **Production cron still not observed running.** | No per-run timeout/`--limit` guard in the schedule entry; overlapping HTTP `fetch-now` and cron can double-call the gateway (idempotent due to the unique index, but wasteful). |

**Manual field test (2026-11-01, project owner):** the app was exercised end-to-end and the SMS flow
processed correctly. "Manual" below means observed on a running app, not covered by an automated
live-gateway test.

### 1.2 Explicitly NOT verified (do not claim otherwise)

- Automated live-gateway tests (the manual field test is the only live evidence).
- The production cron / `schedule:work` actually firing `egg:fetch-sms-replies` (the fetch path was
  exercised manually, but the timer itself has not been observed).
- The AI parser (does not exist; only the interface seam).
- Load behaviour of `/api/v2/tender-options` (it returns **every** active dealer in one payload).
- Permission enforcement on the API (there is none — see §12.3).
- `php artisan test` / `php -l` on this machine: no PHP binary was available during the audit, so the
  test counts below are counted statically from the test files (see §14).

### 1.3 Where the recent `main` changes landed

| Change | Commit (backend) | Effect on this doc |
| --- | --- | --- |
| Module landed, docs added | `fbd94ff` + feature commits | Baseline. |
| Dealer pool widened to every active dealer | `aac70ed` | §5 rewritten. |
| Reply matching across active dealer groups | `ce97e65` | §4.1, §5.3. |
| SMS header date → slash format | `8b2745f` | §6 (date is now `d/m/Y`). |
| Frontend redesign (tender list/board/form, bid list, inbox, history) | client `2e17c015`, `4308f3d2`, `38bc21dc`, `ba08c7b2`, `a298dca4` | §4.2, §11 (paths only; no backend change). |

`git log gazi..main --oneline` shows **no** egg changes on top of `gazi` — the egg work is already in
the `gazi` line and `main` only adds unrelated ledger/controller commits plus merges.

---

## 2. Navigation → API map (backend)

`routes/api.php:1455-1491`. 26 route entries, all `jwt.verify`, all returning the module envelope
(`{success, message, data}` / `{..., meta}`), except the 401 from `JwtMiddleware`
(`{status: "Token is ..."}`, `app/Http/Middleware/JwtMiddleware.php:28-32`) and Laravel's 422 shape.

### 2.1 Tenders

| Method | Path | Controller method | Service / model | Tables |
| --- | --- | --- | --- | --- |
| GET | `/api/v2/tender-options?module=egg` | `EggTenderController@options` | `TenderOptionsService::forModule` | `categories`, `products`, `dealers`, `sectors`, `egg_tenders` (next code) |
| GET | `/api/v2/egg-tenders` | `@index` | `EggTenderService::list` | `egg_tenders`, `egg_tender_items` |
| GET | `/api/v2/egg-tenders/next-code` | `@nextCode` | `EggTender::generateCode` | `egg_tenders` |
| POST | `/api/v2/egg-tenders` | `@store` | `EggTenderService::create` → `syncItems`, `syncDealers`, `applySmsBody` | `egg_tenders`, `egg_tender_items`, `egg_tender_dealers` |
| GET | `/api/v2/egg-tenders/{id}` | `@show` | `EggTenderService::find` | + `egg_bids` |
| POST | `/api/v2/egg-tenders/{id}` | `@update` | `EggTenderService::update` | same as create |
| DELETE | `/api/v2/egg-tenders/{id}` | `@destroy` | `EggTenderService::deleteDraft` (draft only) | `egg_tenders`, `egg_tender_items`, `egg_tender_dealers`, `egg_bids` |
| POST | `/api/v2/egg-tenders/sms-preview` | `@previewSms` | `TenderSmsBodyGenerator::generateForPreview` | `products` (name lookup), `sectors` |
| GET | `/api/v2/egg-tenders/{id}/sms-preview` | `@smsPreview` | `TenderSmsBodyGenerator::generate` | `egg_tenders`, `egg_tender_items`, `products` |
| POST | `/api/v2/egg-tenders/{id}/send-sms` | `@sendSms` | `EggTenderService::sendSms` → `SendTenderSmsJob::handle()` | `egg_tender_sms_histories`, `egg_tender_dealers` |
| GET | `/api/v2/egg-tenders/{id}/bids` | `@bidBoard` | `EggTenderService::bidBoard` | `egg_bids` (`isLatest`), `egg_tender_items` |
| GET | `/api/v2/egg-tenders/{id}/sms-history` | `@smsHistory` | `EggTenderService::smsHistory` | `egg_tender_sms_histories` |
| POST | `/api/v2/egg-tenders/{id}/select-price` | `@selectPrice` | `EggTenderService::selectPrice` | `egg_tender_items` |
| POST | `/api/v2/egg-tenders/{id}/status` | `@status` | `EggTenderService::changeStatus` | `egg_tenders` |
| POST | `/api/v2/egg-tenders/{id}/close` | `@close` | `EggTenderService::close` | `egg_tenders` |
| POST | `/api/v2/egg-tenders/{id}/finish` | `@finish` | `EggTenderService::finish` | `egg_tenders` |

### 2.2 Bids, messages, history

| Method | Path | Controller method | Service | Tables |
| --- | --- | --- | --- | --- |
| GET | `/api/v2/egg-bids` | `EggBidController@index` | model query | `egg_bids`, `egg_tenders`, `egg_tender_items`, `dealers`, `egg_sms_messages` |
| POST | `/api/v2/egg-bids/{id}` | `@update` | `EggBidUpdateRequest` | `egg_bids` |
| POST | `/api/v2/egg-bids/{id}/sale` | `@sale` | sets `sale/salePrice/status=accepted` | `egg_bids` |
| DELETE | `/api/v2/egg-bids/{id}` | `@destroy` | unlinks SMS + restores previous `isLatest` | `egg_bids`, `egg_sms_messages` |
| GET | `/api/v2/egg-sms-messages` | `EggMessageController@index` | model query | `egg_sms_messages` + joins |
| GET | `/api/v2/egg-sms-messages/{id}` | `@show` | model query | `egg_sms_messages` + `egg_bids` |
| POST | `/api/v2/egg-sms-messages/fetch-now` | `@fetchNow` | `Artisan::call('egg:fetch-sms-replies')` | as the command |
| POST | `/api/v2/egg-sms-messages/{id}/resolve-bid` | `@resolveBid` | `BidReplyProcessor::resolveManually` | `egg_bids`, `egg_sms_messages` |
| GET | `/api/v2/egg-sms-messages/sms-history` | `@smsHistory` | global outbound history | `egg_tender_sms_histories` |
| GET | `/api/v2/egg-sms-histories` | `@smsHistory` (alias) | same method | same |

> `egg-sms-messages/sms-history` and `egg-sms-histories` are the same handler. The client uses
> `endpoints.history = "/api/v2/egg-sms-histories"` (`client src/constant/modules.js`).

Filter parameters (as implemented in the controllers, not in docs elsewhere):

| Endpoint | Filters |
| --- | --- |
| `egg-tenders` index | `q` (tenderCode only), `status`, `sectorId`, `dateFrom`, `dateTo`, `page`, `limit` (1..500, default 50) |
| `egg-bids` index | `q` (id / rawReply / dealer name+phone+code / tender code), `tenderId`, `dealerId`, `dateFrom`, `dateTo` (on `created_at`), `needsReview`, `sale`, `latest`, `parseSource`, `page`, `limit` |
| `egg-sms-messages` index | `q` (mobile / message / dealer name+phone), `dateFrom`, `dateTo` (on `timeMo`), `parseStatus`, `tenderId`, `dealerId`, `page`, `limit` |
| outbound history | `tenderId`, `dealerId`, `status`, `dateFrom`, `dateTo`, `page`, `limit` |

---

## 3. Database

Six tables, eight migrations (`database/migrations/2026_11_01_1000xx_*.php`). Postgres, camelCase
columns, **no FK constraints**, no `moduleKey` column.

| Migration | Table | Notes |
| --- | --- | --- |
| `..._100001_create_egg_tenders_table` | `egg_tenders` | `tenderCode` (unique, 20), `tenderDate`, `categoryId` (idx), `sectorId` (idx), `bidStartAt`/`bidEndAt` (idx), `contactTimeFrom/To` (10), `replyTo`, `status` (`draft/pending/running/closed`, default `draft`), `finished`, `closedAt/closedBy`, `smsBody`, `showUpcoming`, `addedBy/editedBy`, timestamps, soft deletes. |
| `..._100002_create_egg_tender_items_table` | `egg_tender_items` | `tenderId`/`productId` (idx), `unitId`, `unitOfferPrice`, `quantity`, `totalOfferPrice`, `unitBidAcceptedPrice`, `totalBidPrice`; unique `(tenderId, productId)`; soft deletes. |
| `..._100003_create_egg_tender_dealers_table` | `egg_tender_dealers` | `tenderId`/`dealerId` (idx), `smsStatus` (`pending/sent/failed/dry_run`), `notifiedAt`; unique `(tenderId, dealerId)`. |
| `..._100004_create_egg_bids_table` | `egg_bids` | `tenderId`/`tenderItemId`/`dealerId`/`smsMessageId` (idx), `offerQuantity`, `unitOfferPrice`, `bidQuantity`, `unitBidPrice`, `totalBidPrice`, `status`, `sale`, `salePrice`, `isLatest` (idx), `parseSource` (`rules/manual/ai`), `parseConfidence`, `parseNotes`, `needsReview` (idx), `rawReply`, `addedBy/editedBy`. |
| `..._100005_create_egg_tender_sms_histories_table` | `egg_tender_sms_histories` | `tenderId`/`dealerId` (idx), `smsToMobile`, `message`, `status`, `gatewayResponse`, `sentBy`. |
| `..._100006_create_egg_sms_messages_table` | `egg_sms_messages` | raw + `mobileNormalized` (idx), `message`, `messageHash` (md5), `replyNumber`, `timeMo` (idx), parsed `price`/`qty`, resolved `tenderId`/`tenderItemId`/`dealerId`, `parseStatus`, `parseNotes`, `parseConfidence`, `bidId`, `reviewedBy`/`reviewedAt`. Unique `(mobileNormalized, timeMo, messageHash)` + partial unique index on `(mobileNormalized, messageHash) WHERE "timeMo" IS NULL`. |
| `..._100007_seed_egg_tender_permissions` | `permissions` | Inserts 17 rows if absent (idempotent): `eggTender.{create,read,update,delete,print,sendSms,status,selectPrice}`, `eggBid.{read,update,delete,sale,print}`, `eggMessage.{read,fetch,resolve,print}`. |
| `..._100008_add_egg_sms_messages_null_time_index` | index only | Re-creates the partial unique index with `IF NOT EXISTS` (idempotent safety net for DBs that already had 100006 run). |

Why two migrations touch the same index: `100006.up()` already creates it; `100008` exists so the
guarded re-apply is a no-op on fresh installs and repairs databases where 100006 ran before the index
was added. `100008.down()` drops it.

---

## 4. Current dealer rules (widened pool)

### 4.1 Backend: every active dealer, all groups

There is **no dealer-group filter anywhere in the egg backend**. `EGG_TENDER_DEALER_GROUP` /
`config('egg_module.dealer_group')` is legacy: outside of the feature test
(`tests/Feature/EggBidReplyProcessorTest.php:202,261`) nothing reads it.

| Place | Current rule | Code |
| --- | --- | --- |
| Options endpoint (tender form picker) | `dealers.status = 'active'`, **all groups**, ordered by `tradeName`, no pagination; each row carries `dealerGroup`, `phone`, `alterPhone`, `zoneName` | `TenderOptionsService.php:45-62` |
| Store/update validation | `Rule::exists('dealers','id')->where(status = 'active')` — any group | `EggTenderStoreRequest.php:38-45`, `EggTenderUpdateRequest.php:38-45` |
| `syncDealers()` | keeps only ids whose dealer is `status = 'active'`; removes the rest | `EggTenderService.php:391-425` |
| Inbound reply → dealer | `status = 'active'` + mobile variants on `phone`/`alterPhone`; **no group filter** | `BidReplyProcessor.php:231-256` |

**Implication (accept it deliberately):** a tender can include non-egg dealers (e.g. a
`Feed And Chicks` or `Fertilizer` dealer) and their SMS replies will resolve into bids. The API will
not stop an operator from tendering the wrong group; correctness depends on the UI filter and on the
operator. If you ever need a hard rule, add it to `TenderOptionsService`, both requests and
`syncDealers` — and note it would break the "any active dealer" feature test.

**Implication (payload size):** `/api/v2/tender-options` returns the whole active-dealer list in one
response (the commit message for the widening quoted ~1,300 rows). This is intentional (client-side
search/filter needs the full list) but it is the heaviest endpoint in the module and it also triggers
`EggTender::generateCode()` (a `max(id)` query) on every call.

### 4.2 Frontend: the dealer-group filter is UI-only

| Piece | Path |
| --- | --- |
| Pure filter helpers (dedupe groups, filter dealers, prune selected ids) | `sales-frontend/src/pages/egg-tenders/dealerFilters.js` |
| Wiring: `dealerGroup` state, `effectiveGroup`, `filteredDealerOptions`, `changeDealerGroup` | `.../egg-tenders/EggTenderForm.jsx:365-415` (state at `:185`, picker at `:670`) |
| Picker component | `.../egg-tenders/components/DealerMultiSelect.jsx` |
| Helper unit tests | `.../egg-tenders/dealerFilters.test.js` |
| Module constant `dealerGroup: "Egg"` | `src/constant/modules.js` — **legacy/unused for filtering**; the form starts at `""` = "All dealers" |

Behaviour: the group dropdown is built from the dealers returned by the options endpoint
(case-insensitively deduped, alphabetically sorted). Choosing a group narrows the picker **and prunes
already-selected ids** outside the group. `dealerGroup` is never sent in the tender payload; the
server only receives `dealerIds`.

### 4.3 Products and sectors

Products: `products.status = 'approved'` and `products.categoryId` = the id resolved from
`categories.name = config('egg_module.category_name')` (`TenderOptionsService.php:26-39`). Sectors:
`Sector::approved()` (`status = 'approved'`). Never hard-code the egg category id.

---

## 5. End-to-end SMS lifecycle

### 5.1 Outbound (tender notification)

```
POST /egg-tenders/{id}/send-sms {force}
  └─ EggTenderController@sendSms
      └─ EggTenderService::sendSms()            # calls job handle() synchronously, returns summary
          └─ SendTenderSmsJob::handle()
              1. Cache::lock("egg-tender-sms-{id}", 900)   # no lock ⇒ returns all-zero summary
              2. load tender + items.product + sector + dealers.dealer
              3. message = tender.smsBody, or generated when blank
              4. foreach egg_tender_dealers:
                   skip when smsStatus='sent' && !force
                   no phone ⇒ status 'failed', gateway response {"error":"missing_mobile"}
                   else MramSmsService::send(phone, message)
              5. per dealer: insert egg_tender_sms_histories row
                             update egg_tender_dealers.smsStatus + notifiedAt
              6. release lock, return {sent, failed, skipped, dry_run}
```

Details that matter operationally:

- **Body source of truth.** `egg_tenders.smsBody` is what is sent. `EggTenderService::applySmsBody()`
  only generates it when the caller did not supply one, so an operator-edited body always wins.
- **Recipients.** Rows of `egg_tender_dealers` (i.e. the `dealerIds` saved with the tender), each
  dealer's `phone` — `alterPhone` is used for *inbound* matching only, never for sending.
- **Logging.** One `egg_tender_sms_histories` row per dealer per attempt (including failures), with
  `message` and `gatewayResponse` (JSON of the service result). Retries create additional rows; the
  history is append-only, so duplicates there are expected after `force`.
- **Lock.** 15-minute cache lock per tender. Laravel 10 locks cannot be extended; a send running
  longer than 900 s can overlap a second trigger. `array` cache store is process-local, so use
  `file`/`database`/`redis` in multi-worker deployments.
- **Force.** `{force:true}` re-sends to dealers already marked `sent`.
- **Dry run.** `MRAM_DRY_RUN=true` short-circuits `MramSmsService::send()` (logs, returns
  `body='DRY_RUN'`), the job records status `dry_run`, `smsStatus='dry_run'`, `notifiedAt=now()`.
  Dry-run rows are counted in `summary.dry_run`, not `sent`.
- **Response.** `{"sent":n,"failed":n,"skipped":n,"dry_run":n}`. All-zero means "no tender, or another
  send holds the lock" — the controller says exactly that.
- **Secrecy.** `gatewayResponse` is stored but never returned by the API. `MramSmsService` strips
  `api_key`, `msg`, `contacts`, `senderid` and the key segment of `/miscapi/…` from error messages
  before logging or persisting.

### 5.2 Inbound (dealer reply → bid)

```
cron every 5 min  ──┐
POST /egg-sms-messages/fetch-now ──┴─> php artisan egg:fetch-sms-replies
      └─ MramSmsService::fetchUnreadReplies()
           GET {MRAM_REPLY_URL}/{MRAM_API_KEY}/getUnreadReplies   (retry 2×, 500 ms, timeout MRAM_TIMEOUT)
           └─ normalize keys: mobile/mobileNormalized, message, timeMo, replyNumber
      └─ foreach reply:
           BidReplyProcessor::ingestReply()      # firstOrCreate on (mobileNormalized, timeMo, messageHash)
           skip when parseStatus ∈ {parsed, review, no_dealer}
           BidReplyProcessor::process()          # transaction
             1. resolveDealer()   → active dealer by phone/alterPhone variants  → else no_dealer
             2. candidateTenders() → bidEndAt >= now-lookback (or the message's existing tenderId)
                                     notified tenders sorted first
             3. parser->parse(message, SmsReplyContext) → ParsedBidReply
             4. no tenderId      → no_tender, stop
             5. missing item / price ≤ 0 / qty ≤ 0 → unparsed, stop
             6. old bids (tender,item,dealer, isLatest) → isLatest = false
             7. insert egg_bids row (isLatest = true, parseSource, confidence, notes)
             8. message: parseStatus = review|parsed, bidId set
      └─ log stats {fetched, created, parsed, failed} + console table
```

Statistics returned by the command: `fetched` (rows returned by the gateway), `created` (new message
rows), `parsed` (bids created), `failed` (exceptions per row). `--no-parse` persists messages only.
`--limit=N` slices the gateway response (applied to the array, not to the HTTP call).

### 5.3 Dealer matching across groups

`BidReplyProcessor::resolveDealer()` normalises the inbound number with
`MramSmsService::normalizeBdMobile()` (digits → strip `880` → strip leading `0` → must be 10 digits
starting with `1` → returns `880XXXXXXXXXX`) and then queries:

```php
Dealer::where('status','active')
  ->where(fn($q) => $q->whereIn('phone',$variants)->orWhereIn('alterPhone',$variants))
  ->first();
```

`$variants` = `8801…`, `01…`, `1…`, `+8801…`. `alterPhone` is only queried when the column exists
(`Schema::hasColumn`, cached per process). No dealer-group filter, no cache — a newly added dealer is
matched on the next fetch. `dealers.phone` is globally unique, so one number cannot resolve to two
dealers; `first()` is safe.

---

## 6. SMS body format

Generated by `App\Services\EggTender\TenderSmsBodyGenerator` (single source for preview and send;
`build()` at `TenderSmsBodyGenerator.php:68-126`).

Format strings (exact, from `build()`):

```php
// single row
'%s (%s) [%s] Price=%s qty=%s Place %s Contact Time %s Reply Example: %s %s %s %s Reply TO:%s'
// multiple rows
'%s (%s) [%s] %s Place %s Contact Time %s Reply Example: %s %s %s %s Reply TO:%s'
```

Rendered output (verified by `tests/Unit/TenderSmsBodyGeneratorTest.php`, which asserts exact
equality):

Single item:

```
04/08/2024 (Demo Egg) [T0012] Price=11.60 qty=7200 Place Dhaka Contact Time 11.30 AM-01.00 PM Reply Example: T0012 EggBig 11.60 7200 Reply TO:09601-011567
```

Multiple items — one SMS, **every** row included, rows joined with `; `:

```
04/08/2024 (Demo Egg) [T0012] EggBig Price=11.60 qty=7200; EggSmall Price=11.20 qty=3600 Place Dhaka Contact Time 11.30 AM-01.00 PM Reply Example: T0012 EggBig 11.60 7200 Reply TO:09601-011567
```

Field rules:

| Part | Rule |
| --- | --- |
| Date | **`d/m/Y`** (`04/08/2024` = 4 Aug 2024). Changed from `d-F-Y` in `8b2745f`; because the format is day-first, `d/m/Y` is visually ambiguous for US readers — keep the client copy aligned. |
| `(label)` | `config('egg_module.label')` = `Demo Egg`. |
| `[code]` | `egg_tenders.tenderCode` (`T` + 4-digit zero-padded id). |
| Row name | product `shortName`, falling back to `productName`. A preview row with neither (and an unresolvable `productId`) renders an **empty string**, not `-`; `previewSms` validates the id only as an integer. |
| Price | always 2 decimals with `.` (`number_format($v, 2, '.', '')`) — `11.60`, `9.00`. |
| Qty | integer when whole (`7200`), otherwise 2 decimals. |
| Place | sector name; `-` when blank. |
| Contact Time | `h.i A` per side, joined with `-` (`11.30 AM-01.00 PM`). `HH:MM` and `H.MM` inputs are both accepted; unparsable input is passed through; missing side renders `-`. |
| Reply Example | `{code} {firstRowName} {firstRowPrice} {firstRowQty}` — **always the first row**, even for multi-item tenders. |
| Reply TO | `egg_tenders.replyTo`, else `config('egg_module.reply_to')`, else `-`. |
| Empty item list | placeholder row `- 0.00 0`. |

- Multi-part SMS is expected: every product row is included in one body.
- The reply example teaches the expected format, but the parser still accepts free-form replies.
- The tender form shows the generated body in an editable textarea; the saved text is what is sent.

---

## 7. Reply parsing (rules driver)

### 7.1 Pipeline

`gateway fetch → BidReplyProcessor::ingestReply() → RuleBasedBidReplyParser::parse() →
BidReplyProcessor::process()` (dealer/tender/item resolution, validation, bid insert, message flags).

### 7.2 Normalisation

Bangla (`০-৯`) and Arabic-Indic (`٠-٩`) digits → ASCII; `٫` → `.`; `×`/`✕`/`✖`/`⨯` → `*`; `x`/`X`
between digits → `*`; whitespace collapsed. A space/hyphen-insensitive copy is used for product
matching. A malformed reply never throws: the parse is wrapped in `try/catch` and adds
`parser_exception`.

### 7.3 Extraction

| Field | Rules |
| --- | --- |
| Tender code | `T` + optional `-#:` + digits (`T0012`, `T-12`, `[T0012]`, `T3`), matched against `tenderCode` digits **or** tender `id`; or `tender/tndr/tnr` + optional `id/no/#/:` + digits. |
| Product | Case-insensitive match on `products.productName`, `shortName`, `batchNo` (longest match wins; 2-letter keywords only match as whole words). Two items tie on the longest keyword ⇒ `item_ambiguous` and fallback to the first item. Explicit ordinal (`item 2`, `2)`, `2.`) also works. |
| Price | Labelled `price/rate/দাম/রেট/মূল্য`; number + `tk/taka/bdt/৳/টাকা`; `@`/`*` pairs (smaller number = price); bare decimal (< 1000, ≤ 2 dp); bare integer < 100. |
| Quantity | Labelled `qty/quantity/qnt/qt/পরিমাণ/সংখ্যা`; number + `pcs/pc/pieces/পিস/বস্তা/box/carton/ডিম`; `@`/`*` pairs (larger number = qty); bare integer ≥ 100. |

### 7.4 Resolution order

1. **Tender**: explicit code → the dealer's single open notified tender → the single open tender.
   `draft` and `finished` tenders are ignored (and score `-20`); a `closed` tender still accepts a
   late reply but the bid is flagged `tender_closed` (and the message goes to `review`).
2. **Item**: product keyword → explicit ordinal → single-item tender → first item (flagged
   `item_default_first`, `-20`).
3. **Dealer**: active dealer by normalised mobile on `phone`/`alterPhone`, any group (§5.3).
4. Missing dealer → `no_dealer`; missing tender → `no_tender`; missing item/price/qty → `unparsed`.
5. Price `> 0` **and** qty `> 0` are required. Price below the item offer price or qty above the
   tender quantity still creates the bid but sets `needsReview = true` with a note code.
6. Every reply inserts a **new** bid; previous bids for the same dealer/item are marked
   `isLatest = false`.

Candidate tenders are limited to `bidEndAt >= now() - lookback_days` (plus the tender already linked
to the message). **Tenders with a null `bidEndAt` are never candidates** unless the reply's message is
already linked to them — set `bidEndAt` when creating tenders.

### 7.5 Confidence (0–100)

`+35` explicit code, `+20` single notified tender, `+10` single running tender, `+25` labelled price,
`+15` inferred price, `+25` labelled qty, `+15` inferred qty, `+15` product keyword, `+10` single-item
fallback, `+30` combined `@`/`*` pair, `-20` ambiguity, `-20` unknown code / no tender, `-10` closed
tender. Below `min_confidence` the bid is saved with `needsReview = true` and the note `low_confidence`.

### 7.6 Statuses and note codes

`parseStatus`: `parsed | review | unparsed | no_tender | no_dealer`.

`parseNotes` (JSON array on the bid; on the message the column stores
`{"notes":[…],"normalized":"…"}`): `tender_by_code`, `tender_single_notified`,
`tender_single_running`, `tender_closed`, `item_by_product`, `item_single`, `item_default_first`,
`item_ambiguous`, `price_label`, `price_inferred`, `qty_label`, `qty_inferred`, `no_price`, `no_qty`,
`low_confidence`, `below_offer_price`, `above_tender_quantity`, `parser_exception`.

### 7.7 Manual resolution (Fix Bid)

The inbox shows **Fix Bid** for every non-`parsed` row
(`client src/pages/egg-messages/EggMessageIndex.jsx:235`, modal
`components/FixBidModal.jsx`). The modal posts
`{tenderId, tenderItemId, dealerId, unitBidPrice, bidQuantity}` to `/egg-sms-messages/{id}/resolve-bid`
(validated by `EggMessageResolveBidRequest`). `BidReplyProcessor::resolveManually()`:

- clears `isLatest` on the dealer's current bid for that item,
- **updates** the message's linked bid when `bidId` exists, otherwise creates one,
- writes `parseSource = manual`, `needsReview = false`, `parseNotes = null`, `isLatest = true`,
  `editedBy = user`,
- flips the message to `parsed` with `reviewedBy`/`reviewedAt`,
- keeps `rawReply` and the message link, so history is not lost.

---

## 8. Configuration & env

### 8.1 `config/egg_module.php`

| Key | Default (env) | Meaning |
| --- | --- | --- |
| `key` | `egg` | Module key; `TenderOptionsService::forModule()` rejects anything else (`400`). |
| `label` | `Demo Egg` | Label inside the SMS body. |
| `category_name` | `EGG_TENDER_CATEGORY_NAME` (`Egg`) | `categories.name` used to resolve egg products. |
| `dealer_group` | `EGG_TENDER_DEALER_GROUP` (`Egg`) | **Legacy** — read only by the feature test; does not restrict the tender pool (§4.1). |
| `tender_prefix` | `EGG_TENDER_PREFIX` (`T`) | Tender code prefix. |
| `reply_to` | `EGG_TENDER_REPLY_TO` (`09601-011567`) | Default "Reply TO" number. |
| `parser.driver` | `EGG_BID_PARSER_DRIVER` (`rules`) | Parser binding in `AppServiceProvider.php:38-44`. Only the `default` arm exists today, so `ai` also falls back to rules until the AI class is registered (§13). |
| `parser.min_confidence` | `EGG_BID_PARSER_MIN_CONFIDENCE` (`60`) | Below this ⇒ `needsReview = true`. |
| `parser.lookback_days` | `EGG_BID_PARSER_LOOKBACK_DAYS` (`7`) | Candidate tender window. |
| `scheduler.fetch_enabled` | `EGG_SMS_FETCH_ENABLED` (`true`) | Registers the 5-minute reply fetch in `app/Console/Kernel.php:21-25`. |

### 8.2 `config/services.php` → `services.mram`

| Key | Env | Default |
| --- | --- | --- |
| `api_key` | `MRAM_API_KEY` | *(empty — must be set per environment)* |
| `sender_id` | `MRAM_SENDER_ID` | *(empty — approved mask required for live sends)* |
| `send_url` | `MRAM_SEND_URL` | `https://msg.mram.com.bd/smsapi` |
| `reply_url` | `MRAM_REPLY_URL` | `https://msg.mram.com.bd/miscapi` |
| `timeout` | `MRAM_TIMEOUT` | `15` (seconds, min 1) |
| `dry_run` | `MRAM_DRY_RUN` | `false` |

`MRAM_API_KEY` / `MRAM_SENDER_ID` are **not committed**: `.env` is gitignored (`.gitignore:8-10`) and
`.env.example` ships both empty. Values are read through `config()` only — never `env()` at runtime —
so `php artisan config:cache` is safe (and required after changing them).

Gateway credential reference: `docs/sms_doc.pdf` (MRAM API doc, outside this repo).

### 8.3 Production values

```dotenv
APP_ENV=production
APP_DEBUG=false                # 500 responses then expose no error detail
DB_CONNECTION=pgsql

# MRAM gateway — real values are NOT in git
MRAM_API_KEY=«from MRAM»
MRAM_SENDER_ID=«approved mask»
MRAM_SEND_URL=https://msg.mram.com.bd/smsapi
MRAM_REPLY_URL=https://msg.mram.com.bd/miscapi
MRAM_TIMEOUT=15
MRAM_DRY_RUN=false             # keep true until the first supervised live send

EGG_TENDER_CATEGORY_NAME=Egg
EGG_TENDER_DEALER_GROUP=Egg    # legacy, harmless
EGG_TENDER_PREFIX=T
EGG_TENDER_REPLY_TO=09601-011567
EGG_BID_PARSER_DRIVER=rules
EGG_BID_PARSER_MIN_CONFIDENCE=60
EGG_BID_PARSER_LOOKBACK_DAYS=7
EGG_SMS_FETCH_ENABLED=true

QUEUE_CONNECTION=database      # or redis — the send job runs inline today, queues only matter later
CACHE_DRIVER=redis             # or database — needed for the per-tender send lock
```

---

## 9. Operational runbook

### 9.1 First deploy

```bash
git pull                         # branch main
composer install --no-dev -o

# 1. schema (8 migrations: 6 tables, permission seed, partial index)
php artisan migrate --path=database/migrations/2026_11_01_100001_create_egg_tenders_table.php
php artisan migrate --path=database/migrations/2026_11_01_100002_create_egg_tender_items_table.php
php artisan migrate --path=database/migrations/2026_11_01_100003_create_egg_tender_dealers_table.php
php artisan migrate --path=database/migrations/2026_11_01_100004_create_egg_bids_table.php
php artisan migrate --path=database/migrations/2026_11_01_100005_create_egg_tender_sms_histories_table.php
php artisan migrate --path=database/migrations/2026_11_01_100006_create_egg_sms_messages_table.php
php artisan migrate --path=database/migrations/2026_11_01_100007_seed_egg_tender_permissions.php
php artisan migrate --path=database/migrations/2026_11_01_100008_add_egg_sms_messages_null_time_index.php
# plain `php artisan migrate` also works. 100007 (permission seed) and 100008 (index) are
# idempotent; the six create migrations are not — they fail if the tables already exist.

# 2. verify the partial index exists (Postgres)
psql -c "SELECT indexname FROM pg_indexes WHERE tablename='egg_sms_messages';"

# 3. env (§8.3), then rebuild caches
php artisan config:cache && php artisan route:cache
```

### 9.2 Assign permissions to roles

The seed only inserts `permissions` rows. Map them to roles in `role_has_permissions`
(`roleId` → `permissionId`, camelCase columns):

```sql
INSERT INTO role_has_permissions ("roleId", "permissionId", created_at, updated_at)
SELECT :roleId, p.id, now(), now()
FROM permissions p
WHERE (p.name LIKE 'eggTender.%' OR p.name LIKE 'eggBid.%' OR p.name LIKE 'eggMessage.%')
  AND NOT EXISTS (
    SELECT 1 FROM role_has_permissions r
    WHERE r."roleId" = :roleId AND r."permissionId" = p.id
  );
```

Remember: these permissions gate the **client UI only** — the API accepts the request without them
(§12.3). Granting them to the wrong role is a UX mistake, not a security hole, and *not* granting them
hides the whole module after login.

### 9.3 Scheduler & queue

```bash
# cron (Docker/host), one entry is enough for the whole app
* * * * * cd /var/www/accounts && php artisan schedule:run >> /dev/null 2>&1

# local/staging alternative
php artisan schedule:work

# what it registers when EGG_SMS_FETCH_ENABLED=true
#   egg:fetch-sms-replies  everyFiveMinutes()->withoutOverlapping()
```

The send job is invoked **synchronously** from the controller (`EggTenderService::sendSms()`), so no
queue worker is needed today. `SendTenderSmsJob implements ShouldQueue`, but nothing dispatches it — see
§12.1.

### 9.4 Dry-run a send (safe first test)

```bash
# 1. dry run on, caches rebuilt (edit the existing line; do not append a duplicate key)
sed -i 's/^MRAM_DRY_RUN=.*/MRAM_DRY_RUN=true/' .env && php artisan config:cache

# 2. create a tender with a single product row and one test dealer, then:
curl -s -X POST "$API/api/v2/egg-tenders/12/send-sms" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"force":false}'
# → {"sent":0,"failed":0,"skipped":0,"dry_run":1}

# 3. confirm the rows
psql -c 'SELECT "dealerId","smsStatus","notifiedAt" FROM egg_tender_dealers WHERE "tenderId"=12;'
psql -c 'SELECT "dealerId",status,left(message,60) FROM egg_tender_sms_histories WHERE "tenderId"=12;'
#    smsStatus='dry_run', history status='dry_run', gatewayResponse={"ok":true,…,"body":"DRY_RUN"}

# 4. go live (one supervised send), then turn dry run off (edit the same line)
sed -i 's/^MRAM_DRY_RUN=.*/MRAM_DRY_RUN=false/' .env && php artisan config:cache
```

`MRAM_DRY_RUN` affects **outbound only** — inbound fetching still calls the gateway.

### 9.5 Fetch replies manually

```bash
php artisan egg:fetch-sms-replies                 # fetch + parse everything unread
php artisan egg:fetch-sms-replies --limit=50      # only the first 50 gateway rows
php artisan egg:fetch-sms-replies --no-parse       # inbox only, no bids
```

The UI **Fetch Messages** button runs the same command via `Artisan::call` and returns its console
output (`EggMessageController@fetchNow`).

Inspect what landed:

```sql
SELECT id, "mobileNormalized", "timeMo", "parseStatus", "tenderId", "dealerId", "bidId", left(message,40)
FROM egg_sms_messages ORDER BY id DESC LIMIT 20;
```

### 9.6 Rollback

```bash
php artisan migrate:rollback --path=database/migrations/2026_11_01_100008_add_egg_sms_messages_null_time_index.php
# ... repeat backwards to 100001

# or by step (8 egg migrations are the newest batch only if nothing else ran after them)
php artisan migrate:rollback --step=8
```

Notes:

- `100007.down()` **deletes** its 17 permission rows (and the rows cascading into
  `role_has_permissions` are **not** removed by it — clean them manually if you re-run).
- Dropping `egg_tenders` etc. destroys tender/bid/message history. Export first:
  `pg_dump -t 'egg_*'` (or `COPY (SELECT …) TO …` for the four business tables).
- Before removing the module, disable the scheduler (`EGG_SMS_FETCH_ENABLED=false` +
  `php artisan config:cache`), otherwise the cron keeps hitting the gateway after the tables are gone
  (it logs failures, it does not crash the app).
- Inbound rows are re-creatable from the gateway only while MRAM still holds the unread queue; the
  unique index means re-fetching after a restore is idempotent.

---

## 10. Troubleshooting

| Symptom | Likely cause | Check / fix |
| --- | --- | --- |
| No messages fetched (`fetched: 0`) | `MRAM_API_KEY`/`MRAM_REPLY_URL` empty, gateway returned non-2xx, or nothing is actually unread at MRAM | `storage/logs/laravel.log` for `MRAM reply endpoint is not configured` / `MRAM reply fetch failed`; `php artisan tinker` → `app(\App\Services\Sms\MramSmsService::class)->fetchUnreadReplies()`. Gateway rows stay unread until polled. |
| Nothing fetched but the scheduler "should" be running | `schedule:run` cron absent, `EGG_SMS_FETCH_ENABLED=false`, config cached before the env change, or `withoutOverlapping()` still held by a hung run | `php artisan schedule:list`, `php artisan schedule:test`, `php artisan config:clear`; the overlapping lock is a cache entry (`framework/schedule-*`) — flush `cache` if a run was killed. |
| Message arrives but `parseStatus = no_dealer` | Sender number is not an `active` dealer's `phone`/`alterPhone`, or it normalises to `null` (not a BD mobile) | `SELECT * FROM egg_sms_messages ORDER BY id DESC LIMIT 1;` compare `mobileNormalized` with `dealers.phone`. Fix the dealer phone; `no_dealer` rows are **not** retried automatically. |
| `parseStatus = no_tender` | No `T…` code in the text and not exactly one open notified/running tender in the lookback window; or the tender has a null `bidEndAt` | Set `bidEndAt` on the tender, send a coded reply, or resolve manually. `no_tender` **is** retried on the next poll. |
| `parseStatus = unparsed` | Tender resolved but item/price/qty missing or ≤ 0 (`no_price`/`no_qty`) | Look at `parseNotes.normalized`; use **Fix Bid**. Retried on next poll (only until it becomes `review`/`parsed`). |
| `parseStatus = review`, `needsReview = 1` | Confidence below `min_confidence`, `below_offer_price`, `above_tender_quantity`, or `tender_closed` | The bid **exists** — verify and either keep it or correct via Fix Bid / `POST /egg-bids/{id}`. A `review` message is never re-parsed automatically. |
| Duplicate SMS to a dealer | `{force:true}` re-send, or the send overlapped another process before the lock was taken, or the dealer appears twice in `dealerIds` (impossible: unique `(tenderId, dealerId)`) | Compare `egg_tender_sms_histories` timestamps; stop using `force`; ensure a shared cache store so the lock actually serialises senders. |
| `401` | JWT missing/expired/invalid | Body is `{status: "Token is Invalid…"}` / `{status:"Token is Expired"}` / `{status:"Authorization Token not found"}` — **not** the module envelope. Refresh the token. |
| `422` | Validation rejected the payload | `EggTender*Request` / inline `$request->validate()` rules (e.g. `dealerIds.*` must exist as `status='active'`; `bidEndAt` must be after `bidStartAt`; price/qty `gt:0`). Response is Laravel's `{message, errors}` shape. |
| `500` | Unhandled service/DB error | Response `{success:false,message:"Failed to …"}`; `error` detail only when `APP_DEBUG=true`. `report($e)` wrote it to the log — start there. |
| Gateway timeout / `cURL error 28` | MRAM slow or unreachable; `MRAM_TIMEOUT` too low for a multi-part body | Raise `MRAM_TIMEOUT`; the inbound call already retries `2 × 500 ms`; the outbound call has no retry (failure is logged per dealer and the dealer stays `failed`, so re-send with `{force:true}` after fixing). |
| A bid is missing from the board / "why is my bid not latest?" | The board returns only `isLatest = true`, ordered by `unitBidPrice` desc. A newer reply for the same `(tender, item, dealer)` set `isLatest = false` | Full reply history: **Egg Bids → All Bids** — omit the `latest` filter (`latest=false` shows only the superseded ones). Also `DELETE /egg-bids/{id}` re-promotes the previous bid to `isLatest`. |
| Console `Parse error` / blank page after deploy | stale opcache/config cache | `php artisan optimize:clear` |

---

## 11. Frontend surface (for orientation)

Read-only notes; the client is a separate repo (`sales-frontend`).

| Screen | File |
| --- | --- |
| Tender list | `src/pages/egg-tenders/EggTenderIndex.jsx` |
| Tender create/edit (dealer-group cascade, SMS preview textarea) | `.../EggTenderForm.jsx` + `dealerFilters.js` + `components/DealerMultiSelect.jsx`, `TenderItemsGrid.jsx` |
| Bid board (per tender) | `.../EggTenderBids.jsx` (+ `PrintEggTenderBids.jsx`) |
| Bid list (All / Sale) | `src/pages/egg-bids/EggBidIndex.jsx` (`App.jsx:1901-1902` → `egg-bids`, `egg-sale-bids`) |
| Message inbox + Fix Bid | `src/pages/egg-messages/EggMessageIndex.jsx`, `components/FixBidModal.jsx` |
| Outbound SMS history | `src/pages/egg-messages/EggSmsHistoryIndex.jsx` |
| Routes/endpoints/permissions single source | `src/constant/modules.js` (`activeModule`), `src/constant/permissions.js:157-179`, `src/App.jsx:1897-1904` |
| API wrapper | `src/services/EggTenderService.js` |

The UI reads labels, routes, endpoints and permission strings from `activeModule`, so a second product
line is mostly a constant change (see §15).

---

## 12. Known limitations & next steps

### 12.1 Synchronous send job

`EggTenderService::sendSms()` calls `(new SendTenderSmsJob($tenderId, $force))->handle()` directly so
the controller can return the summary. Consequences: one HTTP request holds the connection for
`n_dealers × gateway_latency` (a 50-dealer tender on a 15 s timeout can exceed PHP/nginx limits), and
`ShouldQueue`/`Queueable` are unused. **Next step:** dispatch the job for lists above a threshold and
expose a status endpoint (or keep sync but batch + `set_time_limit`).

### 12.2 Lock window

`Cache::lock('egg-tender-sms-'.$tenderId, 900)` cannot be extended in Laravel 10, the lock is only
effective with a shared cache store, and when it is *not* acquired the job silently returns an
all-zero summary (the controller turns that into "no SMS was processed"). **Next step:** return an
explicit `locked` flag, or move to a queued `ShouldBeUnique` job.

### 12.3 Client-side permissions on a permission-less API

17 `eggTender.*`/`eggBid.*`/`eggMessage.*` permissions are seeded and used by the UI, but **no egg route
is wrapped in permission middleware** (`routes/api.php:1455-1491`; only `jwt.verify` at `:387`). Any
authenticated user can call every egg endpoint directly. **Next step:** add the project's permission
middleware per route (verify the middleware name in `app/Http/Kernel.php` before wiring — the
kernel registers other aliases such as `can`, but no egg route uses a permission middleware today).

### 12.4 Bid board is latest-only

`EggTenderService::bidBoard()` filters `isLatest = true`; the aggregate counts (`bidsCount`,
`highestBid`, `bidsTotalValue`) cover **all** bids per item, so counts and rows intentionally disagree.
Deleting the latest bid re-promotes the previous one (`EggBidController@destroy`), and a manual resolve
updates the linked bid in place rather than appending. Full history is in the bid list only.

### 12.5 No live-verified gateway

Neither the outbound `GET {send_url}?...` nor the inbound `GET {reply_url}/{api_key}/getUnreadReplies`
has been exercised against the real MRAM service in this repo's history. The inbound normaliser guesses
the field names (`mobile|sender|from`, `message|msg|text`, `time_MO|time|date`,
`reply_number|replyNumber|to`) and unwraps `data|replies|result`. **Next step:** capture one real
gateway response (redact the key) and pin it as a fixture test — that is the highest-value missing test.

### 12.6 Parser edge cases

Known weak spots of the rule driver: bare-number inference (`price < 100`, `qty ≥ 100`) can swap price
and quantity on unusual replies; a 2-letter `shortName` only matches as a whole word; ambiguity between
two products sharing a keyword falls back to the first item with `item_ambiguous` + review; Bangla
words other than the hard-coded lists are ignored; a reply containing two products produces one bid for
one item (the rest must be sent as separate SMS).

### 12.7 Tender code race

`EggTender::generateCode()` = `withTrashed()->max('id') + 1`, zero-padded to 4 digits, no sequence and
no transaction-level lock. Two concurrent creates can produce the same code; the `unique` index then
throws a DB error (500) rather than silently duplicating, but `next-code` can also show a code that is
already taken. Beyond 9999 the padding grows (`T10000`) — still unique, just wider than the column's
`tenderCode`-in-SMS assumption. **Next step:** Postgres sequence or `advisory lock` around create.

### 12.8 Dealer pool widening (accepted trade-off)

Every `status='active'` dealer is offerable and every reply from any active dealer matches (§4). A
tender can therefore include non-egg dealers, the options payload is large, and reply matching is
group-blind. This is intentional; document it in the UI copy if operators keep getting it wrong. If a
group guard is ever required, implement it in the four places listed in §4.1 **and** change the
widening feature test, which asserts the opposite behaviour.

### 12.9 Smaller items

- `POST /egg-bids/{id}/sale` does not clear a previously-marked sale bid, so several bids can carry
  `sale = true`.
- `egg_tenders.status` is `draft|pending|running|closed` with a separate `finished` flag; nothing
  prevents `finished` + `running`, and `selectPrice` blocks on `closed || finished` only.
- `previewSms` validates `items.*` but never persists; a whitespace-only `smsBody` on *update* wins
  over generation (`!empty($data['smsBody'])`).
- Inbound `no_dealer` messages are permanent — there is no "re-parse this message" endpoint (Fix Bid is
  the only rescue path).
- No `moduleKey` column: one deployment = one module (§15).

---

## 13. Replacing the rule parser with AI

The seam is `App\Services\Sms\Contracts\BidReplyParser`:

```php
interface BidReplyParser
{
    public function parse(string $rawMessage, SmsReplyContext $context): ParsedBidReply;
}
```

- `SmsReplyContext` carries `dealerId`, `minConfidence` and the candidate tenders with their items
  (`id, code, status, finished, notified, items[]`).
- `ParsedBidReply` carries `tenderId`, `tenderItemId`, `unitBidPrice`, `bidQuantity`, `confidence`,
  `notes[]`, `normalizedMessage`, `source` (`rules|manual|ai`).
- Binding: `AppServiceProvider.php:38-44` (`match (config('egg_module.parser.driver'))`, `default` ⇒
  `RuleBasedBidReplyParser`).

To add an AI driver:

1. Implement the interface (e.g. `app/Services/Sms/AiBidReplyParser.php`), return
   `ParsedBidReply` with `source = 'ai'` and a confidence your model produces.
2. Add a `'ai' => new \App\Services\Sms\AiBidReplyParser(...)` arm to the `match`.
3. Set `EGG_BID_PARSER_DRIVER=ai` and `php artisan config:cache`.

Nothing else changes: the processor, controllers, flags and the UI all consume the DTO. Keep the rule
parser as the fallback for messages the AI cannot resolve, and note that `parseSource` is already
`manual`-aware in `EggBidResource`/`EggBidIndex`.

---

## 14. Verification evidence

### 14.1 What this documentation update actually checked (static audit)

| Command / action | Result |
| --- | --- |
| `git log --oneline -15` (backend, `main`) | HEAD `a3fa123` "Merge branch 'gazi'"; egg commits `8b2745f`, `ce97e65`, `aac70ed`, `fbd94ff`, `7e935cf`, `2f3655e`, `f554478`. |
| `git log gazi..main --oneline` | 7 commits, **none** touch egg code (ledger report, LiveBird order, sales-employee ledger, merges) — the egg work is fully inside the `gazi` line. |
| `git diff gazi..main --stat` | 5 files changed — `LedgerReportController`, `LbFarmProductionController`, `LbOrderController`, `SalesEmployeeFlatController`, `routes/api.php` (+10). None egg-related. |
| `findstr /n /i egg routes/api.php` | 15 tender routes, 4 bid routes, 5 message routes, 1 history alias, 1 options route; block at `:1455-1491` inside the `v2`+`jwt.verify` group (`:387`). |
| Read all 8 egg migrations | 6 tables, 17 permissions, and the partial unique index (declared in 100006, re-applied with `IF NOT EXISTS` in 100008). |
| Read all services/DTO/contract/job/command/kernel/controllers/requests/resources | Described in §1-§9; no code changes made. |
| `grep '$this->assert'` over the test files | 107 in `EggBidReplyParserTest.php`, 66 in `EggBidReplyProcessorTest.php`, 11 in `TenderSmsBodyGeneratorTest.php` = **184 static assert calls**. |
| Count of `test_*` methods in the files | 21 (`EggBidReplyParserTest`) + 8 (`EggBidReplyProcessorTest`) + 2 (`TenderSmsBodyGeneratorTest`) = **31 test methods**. `--filter=EggBid` selects **29**; `--filter=Egg` also selects **29** (the generator class contains no "Egg"); `--filter=EggTender` selects **0**. Run the generator explicitly with `--filter=TenderSmsBodyGenerator` to reach 31. |
| `php -v` on the audit machine | **not available** — no PHP binary, so no test run, no `php -l`, no `route:list`. Treat the counts above as static, not as a green run. |

### 14.2 Commands to reproduce the verification (please run and update this doc)

```bash
php artisan test --filter=EggBid       # parser unit + processor feature (29 methods)
php artisan test --filter=TenderSmsBodyGenerator   # SMS body generator (2 methods)
php -l app/Services/EggTender/TenderSmsBodyGenerator.php   # etc.
php artisan route:list --path=api/v2/egg
php artisan route:list --path=api/v2/tender-options
```

Route caveat: the egg block sits at the **end** of a very large `routes/api.php`; if `route:list` shows
the egg routes missing, the file did not load (syntax error / cached routes) — run
`php artisan route:clear` after redeploying. `Route::get('/egg-tenders/{id}')` is constrained with
`->whereNumber('id')`, so `/egg-tenders/next-code` is safe, but any new literal segment must be declared
**before** the `{id}` routes in `routes/api.php`.

### 14.3 Evidence recorded by earlier commits (not re-run during this audit)

- `php -l` on every new/changed PHP file at module landing time (`fbd94ff` … `8b2745f`).
- Subset migrations executed on a disposable Postgres database (new tables + permission seed) — the
  partial unique index is Postgres-specific SQL, so a MySQL run is **not** equivalent.
- Earlier docs claimed "27 tests / 161 assertions" for `--filter=EggBid`; the current files contain 29
  test methods / 173 static assert calls for the same filter (the difference: the dealer-pool widening
  test plus later additions). The old figure is stale — use §14.1.
- End-to-end script at landing time: create tender → generated body → dry-run send → history rows →
  inbound parse → review flag → manual resolve → accept price → board → close/finish. Use
  `MRAM_DRY_RUN=true` for the safe repeatable path.
- **Manual field test (2026-11-01, project owner):** the app was run against the live stack and the
  SMS flow processed correctly. This is the live evidence; no automated live-gateway test exists.
- Controller/resource smoke script: options, next code, store, index, show, preview, send, board, bid
  index/update/sale, message index/resolve, per-tender + global history, status, finish.

---

## 15. Cloning the module for another product line (checklist)

1. **Config** — copy `config/egg_module.php` to e.g. `config/feed_module.php` (or turn it into a map
   keyed by module) with its own `key`, `label`, `category_name`, `tender_prefix`, `reply_to`,
   parser and scheduler blocks. Keep `dealer_group` as documentation-only metadata.
2. **Options service** — generalise `TenderOptionsService::forModule()` to read that config map. Keep
   the "every `status='active'` dealer, all groups, unpaginated, `dealerGroup` on each row" rule — a
   second product line gets the same widened pool plus a **default** dealer-group filter value in its
   UI; do **not** filter server-side unless you also change the store/update rules, `syncDealers()` and
   `resolveDealer()` (they must stay consistent, §4.1).
3. **Services/controllers** — copy the three controllers + three services + `MramSmsService`
   (reuse it: the gateway is product-agnostic) + `BidReplyProcessor` + parser (reuse if the reply
   grammar matches) into the new namespace, or parameterise the existing classes by module key.
4. **Routes** — new `{module}-tenders`, `{module}-bids`, `{module}-sms-messages`, `{module}-sms-histories`
   prefixes inside the same `v2` + `jwt.verify` group, literal segments before `{id}`.
5. **Migrations** — either copy with new table names (`feed_tenders`, …) or add a `moduleKey` column to
   one shared set of tables. Copy the partial unique index for the new message table (Postgres NULL
   semantics) and seed a new permission group (`feedTender.*`, …).
6. **Env** — a second `services.<gateway>` block only if the product uses a different Sender ID / API
   key; otherwise reuse `services.mram` and note which module sent what in the history `message`/`sender`.
7. **Scheduler** — either one fetch command per module (separate `fetch_enabled` flag) or one command
   that parses into both; if two modules share MRAM unread replies, **each fetch consumes the queue** —
   pick a single consumer or match by reply number, otherwise the second module never sees a message.
8. **Frontend** — add a second module object in `src/constant/modules.js` (key, label, endpoints,
   routes, permission groups) and a `dealerGroup` default; the pages read everything from
   `activeModule`. Reuse `pages/egg-tenders/dealerFilters.js` as-is — it is module-agnostic.
9. **Sidebar/permissions** — add the new sidebar group (colour, position) in `src/constant/data.js` and
   the permission strings in `src/constant/permissions.js`; seed the matching DB rows.
10. **Docs** — copy this file, replace the module-specific paths, tables and permission names, and keep
    §14 (verification evidence) honest: state what has actually been run, not what is expected to pass.

Do not hard-code the category id — it is resolved from `categories.name` at runtime.
