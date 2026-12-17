# Sector sync from HRM (hrm-backend)

HRM owns the sector master. This app mirrors it into the local `sectors.sectorCode` column — the portable integer identifier shared by SCM, ZKTeco automation, Sales & Accounts/Accounts, and HRM itself.

## Config

| Env | Default |
|-----|---------|
| `HRM_BASE_URL` | `https://hrm.ciphercall.dev` |
| `HRM_API_TOKEN` | empty (tokenless master-data read when HRM allows it) |
| `HRM_TIMEOUT` | `60` |
| `HRM_SECTOR_SYNC_ENABLED` | `true` |

## Command

```bash
php artisan accounts:sync-sectors-from-hrm [--dry-run] [--token=...]
```

Scheduled daily at `01:30` when `HRM_SECTOR_SYNC_ENABLED` is true.

## Upstream API

- `GET {HRM_BASE_URL}/api/v1/getsectorlisturl` — approved sectors with `id`, `sectorCode`, `name`, `isFarm`, `isMealProvider`, `isSalesPoint`.
- Falls back to `GET {HRM_BASE_URL}/api/v1/allsectors` (`id`, `sectorCode`, `name`, `isFarm`).

## Mirror semantics

1. Upsert by `sectors.sectorCode` (= HRM `sectorCode`, falling back to HRM `id` when an older HRM build omits it).
2. On the first run, a local sector with a matching name and no `sectorCode` is adopted (its code is filled in) instead of creating a duplicate row.
3. Only HRM-owned fields are written: `name`, `isFarm`, `isSalesPoint`, `status=approved`, `source=hrm`, `synced_at`. Sales-only columns (`companyId`, `sectorType`, `storeType`, incharge fields, depot costs, description, `salesPointName`) are never touched.
4. Soft-deleted local sectors are restored when they reappear in HRM.
5. The sync is one-way: this app never writes sectors back to HRM.

## Consuming the code

- `SectorResource`, `getSectorList`, `publicIndex`, and the integration booking-form lists (`getFeedSalesPointList`, `getChicksSectorList`) expose `sectorCode`.
- ZKTeco automation's marketing module reads `sectorCode` from the booking-form payload and stores it alongside the Sales sector id, so marketing records can be matched to HRM sectors.
