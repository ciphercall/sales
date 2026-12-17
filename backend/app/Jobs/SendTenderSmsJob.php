<?php

namespace App\Jobs;

use App\Models\EggTender;
use App\Models\EggTenderSmsHistory;
use App\Services\EggTender\TenderSmsBodyGenerator;
use App\Services\Sms\MramSmsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Throwable;

class SendTenderSmsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public int $tenderId, public bool $force = false)
    {
    }

    public function handle(): array
    {
        $summary = ['sent' => 0, 'failed' => 0, 'skipped' => 0, 'dry_run' => 0];

        $lock = Cache::lock('egg-tender-sms-' . $this->tenderId, 900);

        if (!$lock->get()) {
            return $summary;
        }

        try {
            $tender = EggTender::query()
                ->with(['items.product', 'sector', 'dealers.dealer'])
                ->find($this->tenderId);

            if ($tender === null) {
                return $summary;
            }

            $message = trim((string) $tender->smsBody);

            if ($message === '') {
                $message = (new TenderSmsBodyGenerator())->generate(
                    $tender,
                    $tender->items,
                    $tender->sector?->name
                );
            }

            $sms = app(MramSmsService::class);

            foreach ($tender->dealers as $pivot) {
                if (!$this->force && $pivot->smsStatus === 'sent') {
                    $summary['skipped']++;
                    continue;
                }

                $phone = $pivot->dealer?->phone;

                if (empty($phone)) {
                    $summary['failed']++;
                    $this->writeHistory($tender->id, $pivot->dealerId, null, $message, 'failed', ['error' => 'missing_mobile']);
                    continue;
                }

                try {
                    $result = $sms->send($phone, $message);
                } catch (Throwable $e) {
                    $summary['failed']++;
                    $this->writeHistory($tender->id, $pivot->dealerId, $phone, $message, 'failed', ['error' => $e->getMessage()]);
                    continue;
                }

                $status = !$result['ok']
                    ? 'failed'
                    : ($result['body'] === 'DRY_RUN' ? 'dry_run' : 'sent');

                $this->writeHistory($tender->id, $pivot->dealerId, $phone, $message, $status, $result);

                $pivot->forceFill([
                    'smsStatus' => $status,
                    'notifiedAt' => $status === 'failed' ? $pivot->notifiedAt : now(),
                ])->save();

                if ($status === 'sent') {
                    $summary['sent']++;
                } elseif ($status === 'dry_run') {
                    $summary['dry_run']++;
                } else {
                    $summary['failed']++;
                }

            }
        } finally {
            $lock->release();
        }

        return $summary;
    }

    private function writeHistory(
        int $tenderId,
        ?int $dealerId,
        ?string $phone,
        string $message,
        string $status,
        array $response
    ): void {
        EggTenderSmsHistory::create([
            'tenderId' => $tenderId,
            'dealerId' => $dealerId,
            'smsToMobile' => $phone,
            'message' => $message,
            'status' => $status,
            'gatewayResponse' => json_encode($response),
            'sentBy' => auth()->id(),
        ]);
    }
}
