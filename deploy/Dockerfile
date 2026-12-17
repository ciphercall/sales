# syntax=docker/dockerfile:1
# =============================================================================
#  Sales & Accounts — production images (Laravel 10 API + React/Vite SPA)
#
#  Build context is the REPOSITORY ROOT (sales/), not this directory:
#      docker build -f deploy/Dockerfile --target app -t sales/app:latest .
#      docker build -f deploy/Dockerfile --target web -t sales/web:latest .
#  (docker compose does this for you — see deploy/docker-compose.yml)
#
#  Stages
#    assets  node:22        -> npm ci + vite build (frontend/dist), no dev server
#    vendor  php:8.3-cli    -> composer install --no-dev --optimize-autoloader
#    app     php:8.3-fpm    -> runtime image for api + queue + scheduler
#    web     nginx:alpine   -> nginx serving the SPA and proxying /api to api:9000
#
#  The app image is reused unchanged by the `api`, `queue` and `scheduler`
#  services; only the command differs.
#
#  PHP version: 8.3 (ARG PHP_VERSION). composer.lock pins lcobucci/clock 2.3.0
#  (via lcobucci/jwt 4.0.4 -> tymon/jwt-auth 2.1.1), which declares
#  `php ~8.1.0 || ~8.2.0`; composer therefore refuses to install on 8.3 unless
#  the php platform requirement is ignored. The package itself runs on 8.3
#  (JWT sign/parse verified) and Laravel 10.48 supports 8.3, so the vendor stage
#  passes `--ignore-platform-req=php` (that flag ignores ONLY the php version,
#  every extension requirement is still enforced). Drop the flag once the lock
#  is refreshed with `composer update lcobucci/clock`; `--build-arg
#  PHP_VERSION=8.2` is the conservative fallback and needs no flag.
# =============================================================================

ARG PHP_VERSION=8.3
ARG NODE_IMAGE=node:22-alpine
ARG NGINX_IMAGE=nginx:1.27-alpine

# -----------------------------------------------------------------------------
# 1. SPA bundle (frontend/dist)
# -----------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS assets

WORKDIR /app

ENV NODE_OPTIONS=--max-old-space-size=4096 \
    npm_config_audit=false \
    npm_config_fund=false

# Dependency layer first so source edits do not re-run npm ci.
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./

# API base baked into the bundle. Empty (the default) = same-origin: every
# src/services/* call goes to /api on its own origin (nginx -> php-fpm). A
# non-empty value bakes that absolute API base instead. src/services/
# ServiceBase.js is tracked in the repository (it used to be a gitignored
# machine-local file), so nothing has to be patched at build time.
ARG FE_API_BASE_URL=
ENV VITE_API_BASE_URL=${FE_API_BASE_URL}

# scripts/bump-version.mjs runs as `prebuild` and shells out to git. git is
# absent in the build stage and the script falls back to __no_git__ - expected;
# the image tag/GIT_SHA carries the provenance instead.
RUN npm run build \
    && test -f dist/index.html

# -----------------------------------------------------------------------------
# 2. PHP dependencies (no dev packages, optimised autoloader)
# -----------------------------------------------------------------------------
FROM php:${PHP_VERSION}-cli-bookworm AS vendor

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# composer.lock needs ext-gd (intervention/image), ext-zip, ext-intl and
# bcmath; mbstring/dom/xml/fileinfo/openssl/curl/ctype are compiled into the
# base image. The CLI image ships neither unzip/git nor the zip extension, and
# composer cannot unpack dist archives without them.
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
        git unzip libzip-dev libicu-dev \
        libpng-dev libjpeg62-turbo-dev libfreetype6-dev libwebp-dev; \
    docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp; \
    docker-php-ext-install -j"$(nproc)" gd zip intl bcmath; \
    apt-get clean; \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/composer.json backend/composer.lock ./
RUN composer install \
        --no-dev \
        --no-scripts \
        --no-interaction \
        --no-progress \
        --prefer-dist \
        --optimize-autoloader \
        --ignore-platform-req=php

# Full application source (respects the repository .dockerignore).
COPY backend/ ./

# Re-dump the autoloader against the real sources so the optimized classmap
# covers app/ and database/ (composer's map is built from what is on disk).
RUN composer dump-autoload --no-dev --optimize --no-scripts \
    && rm -rf bootstrap/cache/*.php

# -----------------------------------------------------------------------------
# 3. Runtime: PHP-FPM application image (api / queue / scheduler)
# -----------------------------------------------------------------------------
FROM php:${PHP_VERSION}-fpm-bookworm AS app

ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="sales/app" \
      org.opencontainers.image.description="Sales & Accounts API (Laravel 10 + PHP-FPM)" \
      org.opencontainers.image.revision="${GIT_SHA}"

# Runtime PHP extensions:
#   pdo_pgsql / pgsql  shared fleet-postgres (this application is PostgreSQL-only:
#                      quoted camelCase columns, ::date casts, CREATE VIEW migrations)
#   gd                 intervention/image (company logos, vouchers, signatures)
#   zip / intl         spreadsheet exports and validation messages
#   bcmath             framework + ledger helpers
#   opcache            production opcode cache
#   pcntl / posix      queue worker signals and --timeout handling
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
        libzip-dev libicu-dev libpq-dev \
        libpng-dev libjpeg62-turbo-dev libfreetype6-dev libwebp-dev; \
    docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp; \
    docker-php-ext-install -j"$(nproc)" \
        pdo_pgsql pgsql gd zip intl bcmath opcache pcntl posix; \
    apt-get clean; \
    rm -rf /var/lib/apt/lists/*

COPY deploy/php.ini /usr/local/etc/php/conf.d/99-sales.ini
COPY deploy/php-fpm.conf /usr/local/etc/php-fpm.d/zz-sales.conf

WORKDIR /var/www/html

# --chown avoids a second ~200 MB layer that a recursive chown would create.
COPY --from=vendor --chown=www-data:www-data /app /var/www/html

# Laravel runtime dirs plus the upload folders config/imagepath.php writes to.
# public/images is also mounted as a shared volume so uploads survive container
# recreation (the fleet recreates containers on every wake).
RUN set -eux; \
    mkdir -p \
        bootstrap/cache \
        storage/app/public \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        public/images/profile \
        public/images/user \
        public/images/company \
        public/images/employee \
        public/images/product \
        public/images/signature \
        public/images/adjustment; \
    chown -R www-data:www-data bootstrap storage public/images; \
    printf '%s\n' "${GIT_SHA}" > .sales-image-sha; \
    chown www-data:www-data .sales-image-sha

COPY deploy/docker-entrypoint.sh /usr/local/bin/sales-entrypoint.sh
RUN set -eux; \
    sed -i 's/\r$//' /usr/local/bin/sales-entrypoint.sh; \
    chmod 0755 /usr/local/bin/sales-entrypoint.sh

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr

# Unprivileged runtime. php-fpm binds :9000 without root.
USER www-data

EXPOSE 9000

ENTRYPOINT ["/usr/local/bin/sales-entrypoint.sh"]
CMD ["php-fpm", "-F"]

# -----------------------------------------------------------------------------
# 4. Runtime: nginx edge (SPA bundle + /api fastcgi to api:9000 + /images)
# -----------------------------------------------------------------------------
FROM ${NGINX_IMAGE} AS web

ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="sales/web" \
      org.opencontainers.image.description="nginx edge for Sales & Accounts (SPA + /api + /images)" \
      org.opencontainers.image.revision="${GIT_SHA}"

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

# Vite output: index.html, hashed /assets/*, favicon.svg, app-version.json.
COPY --from=assets /app/dist /usr/share/nginx/html

# Mount point for the shared public/images volume (compose mounts it read-only
# here and read-write in the api/queue/scheduler containers).
RUN mkdir -p /var/www/html/public/images

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
