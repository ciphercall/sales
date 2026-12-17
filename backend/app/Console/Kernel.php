<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     */
    protected function schedule(Schedule $schedule): void
    {
        if (config('hrm.sync_enabled')) {
            $schedule->command('accounts:sync-sectors-from-hrm')
                ->dailyAt('01:30')
                ->withoutOverlapping();
        }

        if (config('egg_module.scheduler.fetch_enabled')) {
            $schedule->command('egg:fetch-sms-replies')
                ->everyFiveMinutes()
                ->withoutOverlapping();
        }
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        require base_path('routes/console.php');
    }
}
