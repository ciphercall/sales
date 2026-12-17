# Sales & Accounts

Monorepo for the **Sales & Accounts** product:

| Path | What it is |
|---|---|
| [`backend/`](backend) | Laravel 10 JSON API (PHP 8.3, **PostgreSQL**) — sales, ledger/accounts, dealers, employees, reports, egg-tender SMS module |
| [`frontend/`](frontend) | React 18 + Vite SPA (Redux Toolkit, Tailwind, PrimeReact) served by nginx, calling `/api` on its own origin |
| [`deploy/`](deploy) | Fleet deployment package: multi-stage `Dockerfile` (app + web), `docker-compose.yml`, `docker-compose.fleet.yml`, nginx, php-fpm/php.ini, entrypoint, `.env.example`, [README](deploy/README.md) |

The two applications are deployed as one stack: nginx serves the SPA bundle and
proxies `/api` to the PHP-FPM container, so the browser never talks cross-origin.

## Deploy

```bash
cd deploy
cp .env.example .env        # fleet renders this file automatically
docker compose -f docker-compose.yml -f docker-compose.fleet.yml \
  --env-file .env -p sales up -d
```

* Registry health: **`http://127.0.0.1:8104/api/health` → `200 {"ok":true}`**
* Shared PostgreSQL on the external `fleet-net` (no database container here)
* Full details, required environment and known risks: [`deploy/README.md`](deploy/README.md)

## Local development

```bash
# API
cd backend && composer install && cp .env.example .env && php artisan key:generate && php artisan jwt:secret && php artisan serve

# SPA (Vite dev server proxies /api to the API)
cd frontend && npm ci && npm run dev
```

`backend/.env.example` holds the development defaults; `deploy/.env.example` is
the production/fleet template (drivers, hosts, muted integrations). Never commit
a rendered `.env`.

## Data

The production schema arrives as a PostgreSQL dump (restore first, then
`php artisan migrate --force` for pending migrations) — `migrate` alone cannot
build it from an empty database. See [`backend/README.md`](backend/README.md).

## Conventions

* Table/column names, API routes and business logic are inherited from the
  product and must not be renamed.
* Outbound integrations (HRM sector sync, SCM vendor lookup, MRAM SMS, GPS
  finder) are configurable and **off/muted by default** in the fleet template.
* `frontend/src/services/ServiceBase.js` is the single API base class. It is
  tracked and defaults to same-origin (`/api`); set `VITE_API_BASE_URL`
  (build arg `FE_API_BASE_URL`) only for a cross-origin build.
