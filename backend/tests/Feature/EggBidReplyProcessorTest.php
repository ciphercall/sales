<?php

namespace Tests\Feature;

use App\Http\Requests\EggTender\EggTenderStoreRequest;
use App\Models\Dealer;
use App\Models\EggBid;
use App\Models\EggSmsMessage;
use App\Models\EggTender;
use App\Models\EggTenderItem;
use App\Models\Product;
use App\Services\EggTender\EggTenderService;
use App\Services\Sms\BidReplyProcessor;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Tests\TestCase;
use Throwable;

class EggBidReplyProcessorTest extends TestCase
{
    use DatabaseTransactions;

    private static ?bool $tablesAvailable = null;

    /**
     * DatabaseTransactions starts a transaction before setUp() runs, so the
     * table guard has to happen here to keep DB-less environments green.
     */
    protected function setUpTraits()
    {
        if (!$this->eggTenderTablesAvailable()) {
            $this->markTestSkipped('Egg tender tables are not available in this database.');
        }

        return parent::setUpTraits();
    }

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();

        if (!$this->eggTenderTablesAvailable()) {
            $this->markTestSkipped('Egg tender tables are not available in this database.');
        }
    }

    public function test_a_reply_is_parsed_into_a_latest_bid(): void
    {
        [$tender, $item, $dealer] = $this->fixture();
        $processor = app(BidReplyProcessor::class);

        $message = $this->ingest($processor, $dealer, $tender->tenderCode . ' TE 9.50 500');
        $bid = $processor->process($message);

        $this->assertInstanceOf(EggBid::class, $bid);
        $this->assertSame($tender->id, (int) $bid->tenderId);
        $this->assertSame($item->id, (int) $bid->tenderItemId);
        $this->assertSame($dealer->id, (int) $bid->dealerId);
        $this->assertTrue((bool) $bid->isLatest);
        $this->assertFalse((bool) $bid->needsReview);
        $this->assertSame('rules', $bid->parseSource);
        $this->assertEqualsWithDelta(9.5, (float) $bid->unitBidPrice, 0.001);
        $this->assertEqualsWithDelta(500, (float) $bid->bidQuantity, 0.001);
        $this->assertEqualsWithDelta(4750, (float) $bid->totalBidPrice, 0.01);

        $message->refresh();
        $this->assertSame('parsed', $message->parseStatus);
        $this->assertSame($bid->id, (int) $message->bidId);
        $this->assertSame($tender->id, (int) $message->tenderId);
    }

    public function test_a_low_price_reply_is_flagged_for_review_and_a_newer_bid_supersedes_it(): void
    {
        [$tender, $item, $dealer] = $this->fixture();
        $processor = app(BidReplyProcessor::class);

        $first = $processor->process($this->ingest($processor, $dealer, $tender->tenderCode . ' TE 7.00 500'));

        $this->assertNotNull($first);
        $this->assertTrue((bool) $first->needsReview);
        $this->assertStringContainsString('below_offer_price', (string) $first->parseNotes);
        $this->assertSame('review', $first->smsMessage->parseStatus);

        $second = $processor->process($this->ingest($processor, $dealer, $tender->tenderCode . ' TE 9.60 400'));

        $this->assertNotNull($second);
        $this->assertNotSame($first->id, $second->id);
        $this->assertFalse((bool) $first->refresh()->isLatest);
        $this->assertTrue((bool) $second->isLatest);
        $this->assertSame($item->id, (int) $second->tenderItemId);
    }

    public function test_an_unknown_sender_is_reported_as_no_dealer(): void
    {
        $processor = app(BidReplyProcessor::class);

        $message = EggSmsMessage::create([
            'mobile' => '01799999999',
            'mobileNormalized' => '8801799999999',
            'message' => 'T1 TE 9.00 500',
            'messageHash' => md5('T1 TE 9.00 500'),
            'timeMo' => now(),
            'parseStatus' => 'unparsed',
        ]);

        $this->assertNull($processor->process($message));
        $this->assertSame('no_dealer', $message->refresh()->parseStatus);
    }

    public function test_manual_resolution_clears_the_review_flags(): void
    {
        [$tender, $item, $dealer] = $this->fixture();
        $processor = app(BidReplyProcessor::class);

        $bid = $processor->process($this->ingest($processor, $dealer, $tender->tenderCode . ' TE 7.00 500'));
        $this->assertNotNull($bid);
        $this->assertTrue((bool) $bid->needsReview);

        $resolved = $processor->resolveManually($bid->smsMessage, [
            'tenderId' => $tender->id,
            'tenderItemId' => $item->id,
            'dealerId' => $dealer->id,
            'unitBidPrice' => 9.75,
            'bidQuantity' => 450,
        ], 7);

        $this->assertSame($bid->id, $resolved->id);
        $this->assertFalse((bool) $resolved->needsReview);
        $this->assertTrue((bool) $resolved->isLatest);
        $this->assertSame('manual', $resolved->parseSource);
        $this->assertNull($resolved->parseNotes);
        $this->assertEqualsWithDelta(9.75, (float) $resolved->unitBidPrice, 0.001);
        $this->assertEqualsWithDelta(450, (float) $resolved->bidQuantity, 0.001);

        $message = $resolved->smsMessage()->first();
        $this->assertSame('parsed', $message->parseStatus);
        $this->assertSame($resolved->id, (int) $message->bidId);
        $this->assertSame(7, (int) $message->reviewedBy);
        $this->assertNotNull($message->reviewedAt);
    }

    public function test_deleting_the_latest_bid_restores_the_previous_one(): void
    {
        [$tender, $item, $dealer] = $this->fixture();
        $processor = app(BidReplyProcessor::class);

        $first = $processor->process($this->ingest($processor, $dealer, $tender->tenderCode . ' TE 9.50 500'));
        $second = $processor->process($this->ingest($processor, $dealer, $tender->tenderCode . ' TE 9.60 400'));

        $this->assertNotNull($first);
        $this->assertNotNull($second);
        $this->assertFalse((bool) $first->refresh()->isLatest);

        $response = app(\App\Http\Controllers\Api\EggTender\EggBidController::class)->destroy($second->id);

        $this->assertSame(200, $response->getStatusCode());
        $this->assertTrue((bool) $first->refresh()->isLatest);
        $this->assertSame('unparsed', $second->smsMessage->refresh()->parseStatus);
        $this->assertSame($item->id, (int) $first->tenderItemId);
    }

    public function test_ingest_without_a_gateway_timestamp_is_idempotent(): void
    {
        $processor = app(BidReplyProcessor::class);
        $payload = [
            'mobile' => '01777777777',
            'message' => 'T1 TE 9.00 500',
        ];

        $first = $processor->ingestReply($payload);
        $second = $processor->ingestReply($payload);

        $this->assertSame($first->id, $second->id);
        $this->assertNull($first->timeMo);
    }

    public function test_ingest_reply_is_idempotent_for_the_same_gateway_row(): void
    {
        $processor = app(BidReplyProcessor::class);
        $payload = [
            'mobile' => '01788888888',
            'message' => 'T1 TE 9.00 500',
            'timeMo' => now()->startOfMinute()->toDateTimeString(),
            'replyNumber' => '09601-011567',
        ];

        $first = $processor->ingestReply($payload);
        $second = $processor->ingestReply($payload);

        $this->assertSame($first->id, $second->id);
        $this->assertTrue($first->wasRecentlyCreated);
        $this->assertFalse($second->wasRecentlyCreated);
    }

    public function test_a_dealer_from_another_group_can_be_tendered_and_bid(): void
    {
        // Any group that is not the configured Egg group proves the pool was widened.
        $dealerGroup = config('egg_module.dealer_group') === 'Feed And Chicks' ? 'Egg' : 'Feed And Chicks';

        [$tender, $item, $dealer] = $this->fixture($dealerGroup);

        $this->assertNotSame(config('egg_module.dealer_group'), $dealer->dealerGroup);

        // Validation: a dealer outside the Egg group is accepted by the store rules.
        $rules = (new EggTenderStoreRequest())->rules();
        $dealerRules = [
            'dealerIds' => $rules['dealerIds'],
            'dealerIds.*' => $rules['dealerIds.*'],
        ];

        $accepted = Validator::make(['dealerIds' => [$dealer->id]], $dealerRules);
        $this->assertFalse(
            $accepted->fails(),
            'A dealer from another group should pass the tender validation.'
        );

        // Validation: the status = active condition is still enforced.
        $inactive = Dealer::create([
            'tradeName' => 'Inactive Test Dealer ' . uniqid(),
            'contactPerson' => 'Test Person',
            'phone' => $this->uniquePhone(),
            'dealerGroup' => $dealerGroup,
            'status' => 'inactive',
        ]);

        $rejected = Validator::make(['dealerIds' => [$inactive->id]], $dealerRules);
        $this->assertTrue($rejected->fails(), 'An inactive dealer must still be rejected.');

        // syncDealers: the tender created through the service keeps the non-Egg dealer.
        $this->assertTrue(
            $tender->dealers()->where('dealerId', $dealer->id)->exists(),
            'The non-Egg dealer should stay attached to the tender.'
        );

        // resolveDealer: the reply from that dealer's phone resolves into a parsed bid.
        $processor = app(BidReplyProcessor::class);
        $message = $this->ingest($processor, $dealer, $tender->tenderCode . ' TE 9.50 500');
        $bid = $processor->process($message);

        $this->assertInstanceOf(EggBid::class, $bid);
        $this->assertSame($tender->id, (int) $bid->tenderId);
        $this->assertSame($item->id, (int) $bid->tenderItemId);
        $this->assertSame($dealer->id, (int) $bid->dealerId);
        $this->assertTrue((bool) $bid->isLatest);
        $this->assertFalse((bool) $bid->needsReview);
        $this->assertEqualsWithDelta(9.5, (float) $bid->unitBidPrice, 0.001);
        $this->assertEqualsWithDelta(500, (float) $bid->bidQuantity, 0.001);

        $message->refresh();
        $this->assertSame('parsed', $message->parseStatus);
        $this->assertSame($dealer->id, (int) $message->dealerId);
        $this->assertSame($bid->id, (int) $message->bidId);
    }

    private function fixture(?string $dealerGroup = null): array
    {
        $dealerGroup ??= config('egg_module.dealer_group');

        $dealer = Dealer::create([
            'tradeName' => 'Egg Test Dealer ' . uniqid(),
            'contactPerson' => 'Test Person',
            'phone' => $this->uniquePhone(),
            'dealerGroup' => $dealerGroup,
            'status' => 'active',
        ]);

        $product = Product::create([
            'productName' => 'Table Egg ' . uniqid(),
            'shortName' => 'TE',
            'batchNo' => 'B12',
            'status' => 'approved',
        ]);

        $tender = app(EggTenderService::class)->create([
            'tenderDate' => now()->toDateString(),
            'categoryId' => 1,
            'status' => 'running',
            'bidStartAt' => now()->subHour(),
            'bidEndAt' => now()->addDay(),
            'contactTimeFrom' => '10:00',
            'contactTimeTo' => '17:00',
            'showUpcoming' => true,
            'items' => [[
                'productId' => $product->id,
                'unitOfferPrice' => 9.00,
                'quantity' => 1000,
            ]],
            'dealerIds' => [$dealer->id],
        ]);

        /** @var EggTenderItem $item */
        $item = $tender->items->first();

        $this->assertInstanceOf(EggTender::class, $tender);
        $this->assertInstanceOf(EggTenderItem::class, $item);

        return [$tender, $item, $dealer];
    }

    private function ingest(BidReplyProcessor $processor, Dealer $dealer, string $text): EggSmsMessage
    {
        return $processor->ingestReply([
            'mobile' => $dealer->phone,
            'message' => $text,
            'timeMo' => now()->toDateTimeString(),
            'replyNumber' => config('egg_module.reply_to'),
        ]);
    }

    private function uniquePhone(): string
    {
        do {
            $phone = '01' . random_int(3, 9) . str_pad((string) random_int(0, 99999999), 8, '0', STR_PAD_LEFT);
        } while (Dealer::withTrashed()->where('phone', $phone)->exists());

        return $phone;
    }

    private function eggTenderTablesAvailable(): bool
    {
        if (self::$tablesAvailable !== null) {
            return self::$tablesAvailable;
        }

        try {
            self::$tablesAvailable = Schema::hasTable('egg_tenders')
                && Schema::hasTable('egg_tender_items')
                && Schema::hasTable('egg_bids')
                && Schema::hasTable('egg_sms_messages');
        } catch (Throwable $e) {
            self::$tablesAvailable = false;
        }

        return self::$tablesAvailable;
    }
}
