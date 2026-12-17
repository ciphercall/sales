# Sales & Accounts — API (Laravel)

Laravel 10 JSON API for the **Sales & Accounts** product: sales orders, bookings,
invoices and returns for egg / feed / chicks / live-bird / fertilizer / wastage
lines, the ledger and accounts stack (chart of heads, journals, payment
receive/payable, suspense issues and settlements), dealer and employee masters,
reports and the egg-tender SMS module.

* PHP 8.3 (Laravel 10.48 — see the note below), PostgreSQL only.
* Authentication: `tymon/jwt-auth` (HS256, `JWT_SECRET`), Bearer token.
* The public SPA lives in [`../frontend`](../frontend); the fleet deployment
  package (Docker images, compose, nginx, env template) lives in
  [`../deploy`](../deploy).

## Local development

```bash
composer install
cp .env.example .env            # fill DB_* and JWT_SECRET
php artisan key:generate
php artisan jwt:secret
php artisan migrate --force     # empty databases only, see below
php artisan serve
```

The API is mounted under `/api` (see `app/Providers/RouteServiceProvider.php`).
`GET /api/health` returns `{"ok":true}` and does not touch the database.

### Migrations vs. the production dump

The production schema does **not** come from `migrate`: a fresh
`php artisan migrate` cannot build it (an early migration adds an FK to
`sales_endpoints`, which is created later, and a 2025 view migration selects
columns added after it). Restore the provided dump into a PostgreSQL database,
then run `php artisan migrate --force` for anything still pending. Never point
this at production data.

### PHP version note

`composer.lock` pins `lcobucci/clock 2.3.0` (via `lcobucci/jwt` →
`tymon/jwt-auth`), whose `composer.json` declares `php ~8.1.0 || ~8.2.0`.
Composer therefore refuses a plain `composer install` on PHP 8.3; the fleet
image installs with `--ignore-platform-req=php` (only the php version is
ignored, extensions are still enforced). The package itself runs on 8.3 — the
image build signs and parses a JWT on 8.3 as a smoke check. Refreshing
`lcobucci/clock` removes the flag; PHP 8.2 also works today.

## Tests

```bash
php artisan test
```

## Deployment

See [`../deploy/README.md`](../deploy/README.md) for the fleet stack (images,
compose, env template, health URL and operating notes).
