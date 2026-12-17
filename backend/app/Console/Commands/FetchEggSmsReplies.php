<?php

namespace App\Console\Commands;

use App\Services\Sms\BidReplyProcessor;
use App\Services\Sms\MramSmsService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class FetchEggSmsReplies extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'egg:fetch-sms-replies {--limit=0} {--no-parse}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fetch unread SMS replies from the gateway and parse them into egg bids';

    /**
     * Execute the console command.
     */
    public function handle(MramSmsService $sms, BidReplyProcessor $processor): int
    {
        $limit = (int) $this->option('limit');
        $parse = !$this->option('no-parse');

        $stats = ['fetched' => 0, 'created' => 0, 'parsed' => 0, 'failed' => 0];

        $replies = $sms->fetchUnreadReplies();

        if ($limit > 0) {
            $replies = array_slice($replies, 0, $limit);
        }

        foreach ($replies as $reply) {
            $stats['fetched']++;

            try {
                $message = $processor->ingestReply($reply);

                if ($message->wasRecentlyCreated) {
                    $stats['created']++;
                }

                $alreadyParsed = in_array($message->parseStatus, ['parsed', 'review', 'no_dealer'], true);

                if ($parse && !$alreadyParsed) {
                    $bid = $processor->process($message);

                    if ($bid !== null) {
                        $stats['parsed']++;
                    }
                }
            } catch (Throwable $e) {
                $stats['failed']++;

                Log::error('egg:fetch-sms-replies failed to process reply', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        Log::info('egg:fetch-sms-replies finished', $stats);

        $this->table(
            ['Fetched', 'Created', 'Parsed', 'Failed'],
            [[$stats['fetched'], $stats['created'], $stats['parsed'], $stats['failed']]]
        );

        return self::SUCCESS;
    }
}
