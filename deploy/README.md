# Sales & Accounts — fleet deployment package

Production-style container build for the Sales & Accounts monorepo (Laravel 10
API + React/Vite SPA), wired for the on-demand fleet (`on-demand-gatekeeper`) as
the project `sales` (public host `https://sales.ciphercall.dev`, internal port
`8104`).

```
Cloudflare tunnel → fleet gatekeeper :8010 → 127.0.0.1:8104 (web, nginx, :80)
                                                        │  /            → SPA bundle
                                                        │  /api/...     → fastcgi
                                                        ▼
                                                 api (php-fpm :9000)
                                                        │
                          ┌─────────────────────────────┴────────────────┐
                          ▼                                              ▼
                    queue (queue:work, idles on sync)          scheduler (schedule:work)

  api / queue / scheduler → fleet-postgres:5432 on the external network `fleet-net`
```

Everything in this directory is additive: the application source in `backend/`
and `frontend/` is untouched by the deployment layer.

| File | Purpose |
|---|---|
| `Dockerfile` | multi-stage build: `assets` (npm ci + vite build → `frontend/dist`), `vendor` (composer, no dev), `app` (php-fpm 8.3), `web` (nginx) |
| `nginx.conf` | nginx edge: serves the SPA with history fallback, forwards `/api` to `api:9000`, serves `/images/` from the shared volume, rebuilds Host/scheme for Laravel behind the fleet proxy |
| `php.ini` | production PHP settings (opcache, uploads, memory) |
| `php-fpm.conf` | FPM pool sized for the 1024 MB / 1 CPU `api` cap |
| `docker-entrypoint.sh` | normalises `APP_KEY`, waits for PostgreSQL, keeps a `sync` queue worker idle, prepares storage; shared by api/queue/scheduler |
| `docker-compose.yml` | base stack: `api`, `queue`, `scheduler`, `web`. **No database container** |
| `docker-compose.fleet.yml` | fleet override: pinned image tags, `fleet.managed`/`fleet.slug` labels, mem/cpu/pid/log caps, shared uploads volume |
| `.env.example` | template the provisioner renders into `deploy/.env` |
| `../.dockerignore` | build-context excludes (repo root) |

---

## 1. What the fleet needs from this package

| Registry field | Value |
|---|---|
| `compose.cwd` | `deploy` |
| `compose.file` | `deploy/docker-compose.yml` |
| `compose.envFile` | `deploy/.env` (rendered from `.env.example`) |
| `compose.fleetOverride` | `deploy/docker-compose.fleet.yml` |
| `compose.service` | `api` (php-fpm — this is what `exec -T api` hits) |
| `routes[0].upstreamPort` | `8104` (published by `web` on `127.0.0.1`) |
| health | **`http://127.0.0.1:8104/api/health` → 200 `{"ok":true}`** |
| `database.mode` / `engine` | `shared` / `postgres` (fleet-postgres), database `sales`, user `sales` |
| `build.images` | `sales/app` **and** `sales/web` (needs both in the janitor's GC set) |
| `env.template` | `deploy/.env.example` |

`/api/health` is the deliberate fleet probe: unauthenticated, no database
access, answered by Laravel through nginx → php-fpm. It proves the web edge and
the PHP runtime are up; database readiness is the fleet's own concern (the
schema is restored separately, see §4).

**Commit before enabling.** The provisioner runs `git reset --hard origin/main`
and `git clean -fd`, which deletes untracked files — an uncommitted `deploy/`
would disappear from the VPS checkout.

---

## 2. Build

The build context is the **repository root**, so both compose files live in
`deploy/` and use `context: ../..`.

```bash
# from the repository root (sales/)
export FLEET_IMAGE_TAG="$(git rev-parse --short HEAD)"

docker compose \
  -f deploy/docker-compose.yml \
  -f deploy/docker-compose.fleet.yml \
  --env-file deploy/.env \
  -p sales \
  build
```

* `app`, `queue` and `scheduler` all use `sales/app:<tag>`; `web` is the second
  target of the same Dockerfile and is tagged `sales/web:<tag>`.
* Build arguments: `GIT_SHA` (baked into `.sales-image-sha` + OCI label) and
  `FE_API_BASE_URL` (empty = same-origin `/api`).
* PHP 8.3 — `composer.lock` pins `lcobucci/clock 2.3.0` (via `lcobucci/jwt` →
  `tymon/jwt-auth`) whose `composer.json` declares `php ~8.1.0 || ~8.2.0`, so the
  vendor stage installs with `--ignore-platform-req=php` (php version only;
  extensions are still enforced). The package runs on 8.3 — the vendor image was
  smoke-tested by signing and parsing a JWT. Drop the flag after
  `composer update lcobucci/clock`; `--build-arg PHP_VERSION=8.2` is the
  conservative fallback.
* `npm ci` builds the SPA; `ServiceBase.js` is tracked (it used to be a
  gitignored machine-local file), so there is no patching step and the bundle
  defaults to same-origin `/api`.
* Expected build time: 3–6 min on the VPS (fleet cap 15 min).

## 3. Run

```bash
docker compose \
  -f deploy/docker-compose.yml \
  -f deploy/docker-compose.fleet.yml \
  --env-file deploy/.env \
  -p sales \
  up -d --force-recreate
```

The external network and the shared PostgreSQL must already exist
(`docker network create fleet-net`, `deploy/fleet-db.compose.yml` in the
gatekeeper repo; database + role created by the provisioner).

Stop (keeps the uploads volume):

```bash
docker compose ... -p sales down
```

## 4. Database: the schema comes from the dump

`RUN_MIGRATIONS=false` is load-bearing. A fresh `php artisan migrate` cannot
build this schema (2024_08_10_114957 adds an FK to `sales_endpoints`, created
later; 2025_01_14_205544 selects columns added in 2025_09_07).

Restore the provided PostgreSQL dump into the fleet database **before**
enabling the route, then apply anything still pending:

```bash
docker compose ... -p sales exec -T api php artisan migrate --force
```

The restored schema has **no `sessions`, `cache` or `jobs` table**, which is why
the template pins `SESSION_DRIVER=file`, `CACHE_DRIVER=file` and
`QUEUE_CONNECTION=sync` (production runs the same way). Consequence for the
queue service: a `queue:work` process on the `sync` driver would crash-loop
(`SyncQueue` has no `pop()`), so the entrypoint keeps it **idle** and logs that
jobs run inline. Set `QUEUE_CONNECTION=database` (after adding the `jobs` table)
to turn the worker into a real worker — the entrypoint then waits for the table
before starting.

## 5. Health checks

```bash
# fleet health endpoint (what the provisioner polls, expects exactly 200)
curl -sS -w '\n%{http_code}\n' http://127.0.0.1:8104/api/health   # {"ok":true} 200

# nginx-only liveness (used by the compose healthcheck of `web`)
curl -sS http://127.0.0.1:8104/healthz                           # ok

# SPA shell
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8104/
```

Public URL once the fleet route is enabled: `https://sales.ciphercall.dev/`.

## 6. Required environment

Rendered into `deploy/.env` from `.env.example`. The fleet overwrites the marked
keys.

| Key | Source | Notes |
|---|---|---|
| `APP_KEY` | **fleet-generated** | `base64:<32 bytes>`; the entrypoint derives a valid key from other formats and refuses to start when empty |
| `JWT_SECRET` | **fleet-generated** | signs the API JWTs; login fails while empty |
| `APP_URL`, `FRONTEND_URL` | template | `https://sales.ciphercall.dev` |
| `DB_CONNECTION` `DB_HOST` `DB_PORT` `DB_DATABASE` `DB_USERNAME` `DB_PASSWORD` | **fleet** | `pgsql` / `fleet-postgres` / `5432` / `sales` / `sales` / secret |
| `SESSION_DRIVER`, `CACHE_DRIVER`, `QUEUE_CONNECTION` | template | `file` / `file` / `sync` — no DB tables for them in the dump |
| `LOG_CHANNEL` | template/compose | `stderr` (json-file driver is capped at 10m × 3) |
| `CORS_ALLOWED_ORIGINS` | template | `https://sales.ciphercall.dev` (same-origin SPA needs no CORS) |
| `HRM_BASE_URL` / `HRM_SECTOR_SYNC_ENABLED` | template | `https://hrm.ciphercall.dev` / `false` |
| `SCM_BASE_URL` | template | `https://scm.ciphercall.dev` |
| `MRAM_DRY_RUN`, `EGG_SMS_FETCH_ENABLED` | template/compose | `true` / `false` — no SMS leaves the host |
| `SALES_INTEGRATION_TOKEN` | template | empty = every `/api/integration/*` route answers 401 |
| `MAIL_MAILER` | template/compose | `log` — mail is written to the container log, never sent |
| `RUN_MIGRATIONS` | template/compose | `false` — the fleet/dump owns the schema |
| `WEB_PORT` | fleet (`routes[0].upstreamPort`) | `8104`, published on `127.0.0.1` only |
| `FLEET_IMAGE_TAG` | fleet | image tag = git sha |

Compose additionally pins `APP_ENV=production`, `APP_DEBUG=false`, the DB
connection type, `HRM_SECTOR_SYNC_ENABLED=false`, `EGG_SMS_FETCH_ENABLED=false`
and `MRAM_DRY_RUN=true`, so a stray `.env` value cannot re-enable them.

## 7. Known risks and open items

1. **PHP 8.3 vs. the lock file.** See §2. `--ignore-platform-req=php` is scoped
   to the php version only and documented in the Dockerfile; the alternative is
   `PHP_VERSION=8.2`.
2. **Schema from a dump, not migrations.** `migrate --force` only applies
   pending migrations. A database without the dump has no domain tables and the
   API will answer 500 on data routes (health still 200 by design).
3. **Queue worker idles on `sync`.** By design (see §4). It is not a failure:
   jobs dispatched by the API run inline.
4. **Scheduler runs but is inert.** `schedule:work` is started by default; both
   tasks are gated by `HRM_SECTOR_SYNC_ENABLED` and `EGG_SMS_FETCH_ENABLED`
   (both `false`), so nothing is polled or rewritten.
5. **Uploads live under `public/images`.** Served by nginx without an
   authorization check and persisted in the named volume
   `sales-public-images` (read-only in `web`, read-write in api/queue/scheduler).
   Other runtime state (`storage/`) is ephemeral per container.
6. **No config/route cache.** Configuration is container environment (re-rendered
   on every wake) and `routes/api.php` declares closure routes, so the image
   ships uncached; opcache (`validate_timestamps=0`) provides the runtime speed.
7. **Host/scheme rewriting is in nginx.** `TrustProxies` trusts nothing in this
   application; `nginx.conf` maps `X-Forwarded-Host`/`-Proto` back to
   `HTTP_HOST`/`HTTPS` for php-fpm. If Laravel starts emitting
   `http://127.0.0.1:8104/...` redirects, that mapping is the place to look.
8. **Web image is not in `build.images` by default.** The janitor GCs by image
   prefix; list both `sales/app` and `sales/web` in the registry so old `web`
   tags are collected too.
9. **Demo data only.** The product is deployed with the restored dump for a
   client demonstration; integrations are muted, mail is logged, SMS is a dry
   run and the GPS finder credentials are blank.

## 8. Troubleshooting

| Symptom | Check |
|---|---|
| `up` fails with "network fleet-net not found" | `docker network create fleet-net` / start `fleet-db.compose.yml` |
| Container exits: `APP_KEY is required` | render `deploy/.env` (provisioner) or set `APP_KEY` manually |
| 500 on every page, log says "Unsupported cipher or incorrect key length" | same as above (the entrypoint normalises it; look for the APP_KEY log line) |
| `/api/health` 502 | `docker compose logs web api`; `web` must resolve `api:9000` on `fleet-net` |
| Login 500 with JWT error | `JWT_SECRET` empty (fleet injects it) |
| Empty tables / 500 on `/api/v2/*` | the dump has not been restored into the `sales` database yet |
| Redirects to `http://127.0.0.1:8104/...` | nginx `X-Forwarded-Host`/`-Proto` rewrite (§7.7) |
| Queue container "idling" | expected with `QUEUE_CONNECTION=sync` (§4) |
| Disk usage climbing | image tags (app ≈ 700 MB, web ≈ 30 MB) and the uploads volume; `docker system df -v` |
