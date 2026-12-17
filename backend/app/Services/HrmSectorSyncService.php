<?php

namespace App\Services;

use App\Models\Sector;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class HrmSectorSyncService
{
    /**
     * Pull approved sectors from HRM and sync them into the local sectors table.
     *
     * Sales-only columns (companyId, sectorType, storeType, incharge*, depot costs,
     * description, salesPointName) are owned by this application and never touched.
     */
    public function sync(bool $dryRun = false): array
    {
        $stats = [
            'fetched' => 0,
            'created' => 0,
            'updated' => 0,
            'unchanged' => 0,
            'skipped' => 0,
            'errors' => [],
        ];

        if (!config('hrm.sync_enabled')) {
            $stats['errors'][] = 'HRM sector sync is disabled (HRM_SECTOR_SYNC_ENABLED=false).';

            return $stats;
        }

        try {
            $rows = $this->fetchSectors();
        } catch (Throwable $e) {
            Log::error('HRM sector sync: unable to fetch sector list', ['error' => $e->getMessage()]);

            $stats['errors'][] = $e->getMessage();

            return $stats;
        }

        $stats['fetched'] = count($rows);

        try {
            DB::beginTransaction();
        } catch (Throwable $e) {
            Log::error('HRM sector sync: unable to start transaction', ['error' => $e->getMessage()]);

            $stats['errors'][] = 'Unable to start database transaction: ' . $e->getMessage();

            return $stats;
        }

        try {
            foreach ($rows as $index => $row) {
                if (!is_array($row)) {
                    $stats['skipped']++;
                    $stats['errors'][] = "Row #{$index}: invalid sector payload.";

                    continue;
                }

                $sectorCode = (int) ($row['sectorCode'] ?? $row['sector_code'] ?? $row['id'] ?? 0);
                $name = trim((string) ($row['name'] ?? ''));

                if ($sectorCode <= 0 || $name === '') {
                    $stats['skipped']++;

                    continue;
                }

                try {
                    // Nested transaction == savepoint, so one bad row cannot poison the outer transaction.
                    $result = DB::transaction(fn () => $this->syncRow($sectorCode, $name, $row, $dryRun));
                    $stats[$result]++;
                } catch (Throwable $e) {
                    $stats['errors'][] = "Sector {$sectorCode}: {$e->getMessage()}";
                    Log::error('HRM sector sync: row failed', [
                        'sectorCode' => $sectorCode,
                        'error' => $e->getMessage(),
                    ]);
                }
            }

            if ($dryRun) {
                DB::rollBack();
            } else {
                DB::commit();
            }
        } catch (Throwable $e) {
            DB::rollBack();
            Log::error('HRM sector sync: transaction failed', ['error' => $e->getMessage()]);
            $stats['errors'][] = $e->getMessage();
        }

        return $stats;
    }

    /**
     * Sync a single HRM sector row. Returns created|updated|unchanged.
     */
    protected function syncRow(int $sectorCode, string $name, array $row, bool $dryRun): string
    {
        $isFarm = $this->optionalBool($row, 'isFarm', 'is_farm');
        $isSalesPoint = $this->optionalBool($row, 'isSalesPoint', 'is_sales_point');

        $sector = Sector::withTrashed()->where('sectorCode', $sectorCode)->first();

        if (!$sector) {
            // First sync: adopt a pre-existing local sector by name so local-only
            // columns survive instead of creating a duplicate row.
            $sector = Sector::withTrashed()
                ->whereNull('sectorCode')
                ->whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($name)])
                ->first();
        }

        if (!$sector) {
            if (!$dryRun) {
                Sector::create([
                    'sectorCode' => $sectorCode,
                    'name' => $name,
                    'isFarm' => $isFarm ?? false,
                    'isSalesPoint' => $isSalesPoint ?? false,
                    'status' => 'approved',
                    'source' => 'hrm',
                    'synced_at' => now(),
                ]);
            }

            return 'created';
        }

        $wasTrashed = $sector->trashed();

        $changed = $wasTrashed
            || (int) $sector->sectorCode !== $sectorCode
            || (string) $sector->name !== $name
            || ($isFarm !== null && (bool) $sector->isFarm !== $isFarm)
            || ($isSalesPoint !== null && (bool) $sector->isSalesPoint !== $isSalesPoint)
            || (string) $sector->status !== 'approved'
            || (string) $sector->source !== 'hrm';

        if (!$changed) {
            return 'unchanged';
        }

        if (!$dryRun) {
            if ($wasTrashed) {
                $sector->restore();
            }

            $shared = [
                'sectorCode' => $sectorCode,
                'name' => $name,
                'status' => 'approved',
                'source' => 'hrm',
                'synced_at' => now(),
            ];

            if ($isFarm !== null) {
                $shared['isFarm'] = $isFarm;
            }

            if ($isSalesPoint !== null) {
                $shared['isSalesPoint'] = $isSalesPoint;
            }

            $sector->fill($shared)->save();
        }

        return 'updated';
    }

    protected function optionalBool(array $row, string $camel, string $snake): ?bool
    {
        if (array_key_exists($camel, $row)) {
            return (bool) $row[$camel];
        }

        if (array_key_exists($snake, $row)) {
            return (bool) $row[$snake];
        }

        return null;
    }

    /**
     * Fetch the sector list from HRM, falling back to the plain sector endpoint.
     */
    protected function fetchSectors(): array
    {
        $baseUrl = rtrim((string) config('hrm.base_url'), '/');

        if ($baseUrl === '') {
            throw new RuntimeException('HRM base URL is not configured (HRM_BASE_URL).');
        }

        $timeout = (int) config('hrm.timeout', 60);
        $token = trim((string) config('hrm.token', ''));

        $lastError = null;

        foreach (['/api/v1/getsectorlisturl', '/api/v1/allsectors'] as $endpoint) {
            try {
                $request = Http::timeout($timeout)->acceptJson();

                if ($token !== '') {
                    $request = $request->withToken($token);
                }

                $response = $request->get($baseUrl . $endpoint);

                if (!$response->ok()) {
                    $lastError = "{$endpoint} returned HTTP {$response->status()}";
                    Log::warning('HRM sector sync: endpoint failed', ['endpoint' => $endpoint, 'status' => $response->status()]);

                    continue;
                }

                $rows = $this->extractRows($response->json());

                if ($rows === null) {
                    $lastError = "{$endpoint} returned an unexpected payload";
                    Log::warning('HRM sector sync: unexpected payload', ['endpoint' => $endpoint]);

                    continue;
                }

                return $rows;
            } catch (Throwable $e) {
                $lastError = "{$endpoint} failed: {$e->getMessage()}";
                Log::warning('HRM sector sync: endpoint request failed', [
                    'endpoint' => $endpoint,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        throw new RuntimeException('Unable to fetch sector list from HRM. ' . ($lastError ?? 'No endpoint responded.'));
    }

    /**
     * Accept both {"data": [...]} and a plain root array.
     */
    protected function extractRows($payload): ?array
    {
        if (!is_array($payload)) {
            return null;
        }

        $rows = array_key_exists('data', $payload) ? $payload['data'] : $payload;

        if (!is_array($rows)) {
            return null;
        }

        return array_values($rows);
    }
}
