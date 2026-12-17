#!/bin/sh
# =============================================================================
#  Sales & Accounts — application image entrypoint
#
#  Shared by every service that runs this image:
#    api        php-fpm -F                   -> wait for DB, prepare, serve
#    queue      php artisan queue:work ...   -> work only when a real queue is
#                                               configured (see the sync guard)
#    scheduler  php artisan schedule:work    -> wait for DB, run the schedule
#                                               (every task is env-gated off)
#
#  It never runs migrations: the fleet owns those steps and RUN_MIGRATIONS=false.
#  The schema comes from the restored production dump, not from `migrate`.
# =============================================================================
set -eu

log() { printf 'sales-entrypoint: %s\n' "$*" >&2; }

# -----------------------------------------------------------------------------
#  APP_KEY
#
#  Laravel needs exactly 32 bytes, or "base64:" + 32 bytes. The fleet
#  provisioner generates APP_KEY as base64:<32 random bytes>, which is valid;
#  older/looser generators emit 32 random bytes hex-encoded (64 chars), which
#  Laravel rejects with "Unsupported cipher or incorrect key length". Derive a
#  stable, valid key from whatever was injected; the value is deterministic so
#  sessions/cookies stay valid across container recreations.
# -----------------------------------------------------------------------------
normalize_app_key() {
  php -r '
$key = getenv("APP_KEY");
if ($key === false || $key === "") {
    fwrite(STDERR, "APP_KEY is empty\n");
    exit(1);
}
if (strncmp($key, "base64:", 7) === 0) {
    $raw = base64_decode(substr($key, 7), true);
    if ($raw !== false && strlen($raw) === 32) {
        echo $key;
        exit(0);
    }
} elseif (strlen($key) === 32) {
    echo $key;
    exit(0);
}
echo "base64:" . base64_encode(hash("sha256", $key, true));
'
}

# -----------------------------------------------------------------------------
#  Database probes (plain PDO, no framework bootstrap needed).
#  This application is PostgreSQL-only (DB_CONNECTION=pgsql); mysql is supported
#  by the probe only so a misconfigured DB_CONNECTION fails with a clear message.
# -----------------------------------------------------------------------------
db_ready() {
  php -r '
$driver = getenv("DB_CONNECTION") ?: "pgsql";
$host   = getenv("DB_HOST") ?: "fleet-postgres";
$port   = getenv("DB_PORT") ?: ($driver === "mysql" ? "3306" : "5432");
$name   = getenv("DB_DATABASE") ?: "";
$scheme = $driver === "mysql" ? "mysql" : "pgsql";
try {
    new PDO("{$scheme}:host={$host};port={$port};dbname={$name}", (string) getenv("DB_USERNAME"), (string) getenv("DB_PASSWORD"), [PDO::ATTR_TIMEOUT => 3]);
    exit(0);
} catch (Throwable $e) {
    exit(1);
}
' 2>/dev/null
}

table_ready() {
  SALES_WAIT_TABLE="$1" php -r '
$table  = getenv("SALES_WAIT_TABLE") ?: "jobs";
$driver = getenv("DB_CONNECTION") ?: "pgsql";
$host   = getenv("DB_HOST") ?: "fleet-postgres";
$port   = getenv("DB_PORT") ?: ($driver === "mysql" ? "3306" : "5432");
$name   = getenv("DB_DATABASE") ?: "";
$scheme = $driver === "mysql" ? "mysql" : "pgsql";
try {
    $pdo = new PDO("{$scheme}:host={$host};port={$port};dbname={$name}", (string) getenv("DB_USERNAME"), (string) getenv("DB_PASSWORD"), [PDO::ATTR_TIMEOUT => 3]);
    if ($driver === "mysql") {
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ? AND table_name = ?");
        $stmt->execute([$name, $table]);
    } else {
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = ?");
        $stmt->execute([$table]);
    }
    exit(((int) $stmt->fetchColumn()) > 0 ? 0 : 1);
} catch (Throwable $e) {
    exit(1);
}
' 2>/dev/null
}

table_ready_jobs() {
  table_ready jobs
}

# wait_for <probe> <max-attempts> <label>
wait_for() {
  fn="$1"
  attempts="$2"
  label="$3"
  n=0
  while [ "$n" -lt "$attempts" ]; do
    if "$fn"; then
      if [ "$n" -gt 0 ]; then
        log "$label is ready (after $((n * 2))s)"
      fi
      return 0
    fi
    n=$((n + 1))
    if [ "$n" -eq 1 ] || [ $((n % 10)) -eq 0 ]; then
      log "waiting for $label (${n}/${attempts})"
    fi
    sleep 2
  done
  return 1
}

# -----------------------------------------------------------------------------
#  Role dispatch
# -----------------------------------------------------------------------------
case "${1:-}" in
  php-fpm*)
    role="fpm"
    ;;
  php)
    role="cli"
    ;;
  *)
    role="exec"
    ;;
esac

if [ "$role" != "exec" ]; then
  if [ -z "${APP_KEY:-}" ]; then
    log "APP_KEY is required (deploy/.env or the fleet-injected value)"
    exit 1
  fi

  if ! normalized_key="$(normalize_app_key)"; then
    log "APP_KEY could not be normalised - refusing to start"
    exit 1
  fi
  if [ "$normalized_key" != "$APP_KEY" ]; then
    log "APP_KEY is not a valid Laravel key; derived a stable base64 key from the injected value"
  fi
  APP_KEY="$normalized_key"
  export APP_KEY

  if [ -z "${JWT_SECRET:-}" ]; then
    log "JWT_SECRET is empty - /api/v2/a/login will fail until it is set"
  fi
fi

db_ok=1
if [ "$role" != "exec" ]; then
  if ! wait_for db_ready 60 "database ${DB_HOST:-fleet-postgres}:${DB_PORT:-5432}/${DB_DATABASE:-?}"; then
    # Do not crash: keep the container up so /api/health, logs and the fleet UI
    # stay observable. Login and report queries fail until PostgreSQL is up.
    log "database is not reachable yet - starting anyway"
    db_ok=0
  fi
fi

# -----------------------------------------------------------------------------
#  Queue worker guard
#
#  The restored schema has no `jobs` table and the application runs with
#  QUEUE_CONNECTION=sync (production does too): dispatched jobs execute inline
#  in the api container. A `queue:work` process on the sync driver would
#  crash-loop because SyncQueue has no pop(). So: on sync, idle; on a real queue
#  driver (database), wait for the jobs table before starting the worker.
# -----------------------------------------------------------------------------
if [ "$role" = "cli" ] && [ "${2:-}" = "artisan" ] && [ "${3:-}" = "queue:work" ]; then
  queue_connection="${QUEUE_CONNECTION:-sync}"
  if [ "$queue_connection" = "sync" ]; then
    log "QUEUE_CONNECTION=sync - jobs run inline in api; queue worker idling"
    exec tail -f /dev/null
  fi
  if [ "$db_ok" = "1" ] && ! wait_for table_ready_jobs 150 "the queue table (jobs)"; then
    log "the jobs table is still missing - the worker will retry on restart"
  fi
fi

# -----------------------------------------------------------------------------
#  Laravel housekeeping for the serving container (never migrations)
# -----------------------------------------------------------------------------
prepare_application() {
  # public/images is a named volume: on first mount it shadows the image dir.
  # Recreate the folders config/imagepath.php writes to (intervention/image).
  mkdir -p \
    public/images/profile \
    public/images/user \
    public/images/company \
    public/images/employee \
    public/images/product \
    public/images/signature \
    public/images/adjustment

  # Only possible when the container is started as root; the image dirs are
  # already owned by www-data.
  if [ "$(id -u)" = "0" ]; then
    chown -R www-data:www-data public/images
  fi

  # bootstrap/cache/packages.php is not baked into the image (the build wipes
  # bootstrap/cache); regenerate it so the first request is not slower.
  php artisan package:discover --no-interaction >/dev/null 2>&1 \
    || log "package:discover failed - continuing"

  # public/storage -> storage/app/public (idempotent, best effort).
  php artisan storage:link --no-interaction >/dev/null 2>&1 || true

  # No config:cache / route:cache on purpose: the configuration is entirely
  # container environment (the fleet re-renders deploy/.env on every wake) and
  # routes/api.php declares closure routes, which route:cache refuses.
}

if [ "$role" = "fpm" ]; then
  prepare_application
fi

if [ "$role" = "cli" ]; then
  php artisan package:discover --no-interaction >/dev/null 2>&1 || true
fi

if [ "$role" != "exec" ] && [ -n "${SALES_PRINT_RUNTIME:-}" ]; then
  log "APP_ENV=${APP_ENV:-} APP_DEBUG=${APP_DEBUG:-} DB_HOST=${DB_HOST:-} image=$(cat .sales-image-sha 2>/dev/null || echo unknown)"
fi

exec "$@"
