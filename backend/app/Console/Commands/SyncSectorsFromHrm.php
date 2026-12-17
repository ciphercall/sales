<?php

namespace App\Console\Commands;

use App\Services\HrmSectorSyncService;
use Illuminate\Console\Command;
use Throwable;

class SyncSectorsFromHrm extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'accounts:sync-sectors-from-hrm {--dry-run} {--token=}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sync approved sectors from HRM into the local sectors table';

    /**
     * Execute the console command.
     */
    public function handle(HrmSectorSyncService $service): int
    {
        $dryRun = (bool) $this->option('dry-run');

        $token = $this->option('token');
        if (is_string($token) && trim($token) !== '') {
            config(['hrm.token' => trim($token)]);
        }

        if ($dryRun) {
            $this->warn('Dry run: no changes will be written to the database.');
        }

        try {
            $stats = $service->sync($dryRun);
        } catch (Throwable $e) {
            $this->error('Sector sync failed: ' . $e->getMessage());

            return self::FAILURE;
        }

        $this->table(
            ['Fetched', 'Created', 'Updated', 'Unchanged', 'Skipped', 'Errors'],
            [[
                $stats['fetched'],
                $stats['created'],
                $stats['updated'],
                $stats['unchanged'],
                $stats['skipped'],
                count($stats['errors']),
            ]]
        );

        if (!empty($stats['errors'])) {
            $this->newLine();
            $this->error('Errors encountered during sector sync:');

            foreach ($stats['errors'] as $error) {
                $this->line(' - ' . $error);
            }

            return self::FAILURE;
        }

        return self::SUCCESS;
    }
}
