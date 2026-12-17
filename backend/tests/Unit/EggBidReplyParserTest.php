<?php

namespace Tests\Unit;

use App\Services\Sms\Dto\ParsedBidReply;
use App\Services\Sms\Dto\SmsReplyContext;
use App\Services\Sms\RuleBasedBidReplyParser;
use PHPUnit\Framework\TestCase;

class EggBidReplyParserTest extends TestCase
{
    private function tenders(): array
    {
        return [
            [
                'id' => 3,
                'code' => 'T0003',
                'status' => 'running',
                'items' => [
                    [
                        'id' => 31,
                        'productId' => 1,
                        'productName' => 'Table Egg',
                        'shortName' => 'TE',
                        'batchNo' => 'B12',
                        'childCategoryName' => 'Egg',
                        'unitOfferPrice' => 9.00,
                        'quantity' => 1000,
                    ],
                    [
                        'id' => 32,
                        'productId' => 2,
                        'productName' => 'Deshi Egg',
                        'shortName' => 'DE',
                        'batchNo' => 'B13',
                        'childCategoryName' => 'Egg',
                        'unitOfferPrice' => 11.00,
                        'quantity' => 500,
                    ],
                ],
            ],
            [
                'id' => 4,
                'code' => 'T0004',
                'status' => 'pending',
                'items' => [
                    [
                        'id' => 41,
                        'productId' => 3,
                        'productName' => 'Layer Egg',
                        'shortName' => 'LE',
                        'batchNo' => 'B20',
                        'childCategoryName' => 'Egg',
                        'unitOfferPrice' => 8.50,
                        'quantity' => 2000,
                    ],
                ],
            ],
        ];
    }

    private function context(?array $tenders = null): SmsReplyContext
    {
        return new SmsReplyContext(7, $tenders ?? $this->tenders(), 60);
    }

    private function parse(string $message, ?SmsReplyContext $context = null): ParsedBidReply
    {
        return (new RuleBasedBidReplyParser(60))->parse($message, $context ?? $this->context());
    }

    public function test_sample_01_resolves_tender_and_item_by_short_name(): void
    {
        $reply = $this->parse('T3 TE 8.50 500');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(31, $reply->tenderItemId);
        $this->assertSame(8.5, $reply->unitBidPrice);
        $this->assertSame(500.0, $reply->bidQuantity);
        $this->assertSame(80, $reply->confidence);
        $this->assertContains('tender_by_code', $reply->notes);
        $this->assertContains('item_by_product', $reply->notes);
        $this->assertContains('price_inferred', $reply->notes);
        $this->assertContains('qty_inferred', $reply->notes);
        $this->assertTrue($reply->hasValues());
    }

    public function test_sample_02_matches_padded_code_and_full_product_name(): void
    {
        $reply = $this->parse('T0003 table egg 9.25 1200');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(31, $reply->tenderItemId);
        $this->assertSame(9.25, $reply->unitBidPrice);
        $this->assertSame(1200.0, $reply->bidQuantity);
        $this->assertContains('item_by_product', $reply->notes);
    }

    public function test_sample_03_reads_quantity_at_price_pairs(): void
    {
        $reply = $this->parse('T-3 DE 300@12.50');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(32, $reply->tenderItemId);
        $this->assertSame(12.5, $reply->unitBidPrice);
        $this->assertSame(300.0, $reply->bidQuantity);
        $this->assertContains('qty_inferred', $reply->notes);
    }

    public function test_sample_04_reads_quantity_times_price_pairs(): void
    {
        $reply = $this->parse('tender 3 te 500x8.00');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(31, $reply->tenderItemId);
        $this->assertSame(8.0, $reply->unitBidPrice);
        $this->assertSame(500.0, $reply->bidQuantity);
        $this->assertContains('tender_by_code', $reply->notes);
    }

    public function test_sample_05_reads_labelled_values_on_single_item_tender(): void
    {
        $reply = $this->parse('T4 price 9.75 qty 800');

        $this->assertSame(4, $reply->tenderId);
        $this->assertSame(41, $reply->tenderItemId);
        $this->assertSame(9.75, $reply->unitBidPrice);
        $this->assertSame(800.0, $reply->bidQuantity);
        $this->assertSame(95, $reply->confidence);
        $this->assertContains('item_single', $reply->notes);
        $this->assertContains('price_label', $reply->notes);
        $this->assertContains('qty_label', $reply->notes);
    }

    public function test_sample_06_reads_rate_and_quantity_labels(): void
    {
        $reply = $this->parse('T4 rate: 10.50 qty 450');

        $this->assertSame(4, $reply->tenderId);
        $this->assertSame(10.5, $reply->unitBidPrice);
        $this->assertSame(450.0, $reply->bidQuantity);
        $this->assertContains('price_label', $reply->notes);
        $this->assertContains('qty_label', $reply->notes);
    }

    public function test_sample_07_reads_bangla_labels_and_bangla_digits(): void
    {
        $reply = $this->parse('T3 ডিম দাম ৯.৫০ পরিমাণ ৬০০');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(9.5, $reply->unitBidPrice);
        $this->assertSame(600.0, $reply->bidQuantity);
        $this->assertContains('price_label', $reply->notes);
        $this->assertContains('qty_label', $reply->notes);
        $this->assertStringContainsString('9.50', (string) $reply->normalizedMessage);
    }

    public function test_sample_08_reads_unit_words_for_quantity(): void
    {
        $reply = $this->parse('T4 LE 10.00 1200 pcs');

        $this->assertSame(4, $reply->tenderId);
        $this->assertSame(41, $reply->tenderItemId);
        $this->assertSame(10.0, $reply->unitBidPrice);
        $this->assertSame(1200.0, $reply->bidQuantity);
        $this->assertContains('qty_inferred', $reply->notes);
    }

    public function test_sample_09_reads_currency_marked_price(): void
    {
        $reply = $this->parse('T3 12 tk 700');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(12.0, $reply->unitBidPrice);
        $this->assertSame(700.0, $reply->bidQuantity);
        $this->assertContains('price_inferred', $reply->notes);
        $this->assertContains('low_confidence', $reply->notes);
    }

    public function test_sample_10_leaves_unknown_tender_unresolved(): void
    {
        $reply = $this->parse('T5 9.00 500');

        $this->assertNull($reply->tenderId);
        $this->assertNull($reply->tenderItemId);
        $this->assertSame(9.0, $reply->unitBidPrice);
        $this->assertSame(500.0, $reply->bidQuantity);
        $this->assertContains('low_confidence', $reply->notes);
    }

    public function test_sample_11_defaults_to_the_only_item_of_the_tender(): void
    {
        $reply = $this->parse('T4 9.00 100');

        $this->assertSame(4, $reply->tenderId);
        $this->assertSame(41, $reply->tenderItemId);
        $this->assertSame(9.0, $reply->unitBidPrice);
        $this->assertSame(100.0, $reply->bidQuantity);
        $this->assertContains('item_single', $reply->notes);
    }

    public function test_sample_12_reports_missing_values(): void
    {
        $reply = $this->parse('T3 te');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(31, $reply->tenderItemId);
        $this->assertNull($reply->unitBidPrice);
        $this->assertNull($reply->bidQuantity);
        $this->assertFalse($reply->hasValues());
        $this->assertContains('no_price', $reply->notes);
        $this->assertContains('no_qty', $reply->notes);
        $this->assertContains('low_confidence', $reply->notes);
    }

    public function test_sample_13_respects_explicit_item_ordinal(): void
    {
        $reply = $this->parse('T3 item 2 12.75 450');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(32, $reply->tenderItemId);
        $this->assertSame(12.75, $reply->unitBidPrice);
        $this->assertSame(450.0, $reply->bidQuantity);
    }

    public function test_sample_14_reads_arabic_indic_digits(): void
    {
        $reply = $this->parse('T3 TE ٩.٥٠ ٤٠٠');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(31, $reply->tenderItemId);
        $this->assertSame(9.5, $reply->unitBidPrice);
        $this->assertSame(400.0, $reply->bidQuantity);
        $this->assertContains('tender_by_code', $reply->notes);
    }

    public function test_single_running_tender_is_used_without_a_code(): void
    {
        $tenders = $this->tenders();
        $reply = $this->parse('8.75 500', $this->context([$tenders[0]]));

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(8.75, $reply->unitBidPrice);
        $this->assertSame(500.0, $reply->bidQuantity);
        $this->assertContains('tender_single_running', $reply->notes);
    }

    public function test_multi_item_tender_without_a_product_falls_back_to_first_item(): void
    {
        $reply = $this->parse('T3 9.10 800');

        $this->assertSame(3, $reply->tenderId);
        $this->assertSame(31, $reply->tenderItemId);
        $this->assertContains('item_default_first', $reply->notes);
        $this->assertContains('low_confidence', $reply->notes);
    }

    public function test_price_first_at_reply_is_normalized(): void
    {
        $reply = $this->parse('T3 TE 11.60@7200');

        $this->assertSame(11.6, $reply->unitBidPrice);
        $this->assertSame(7200.0, $reply->bidQuantity);
        $this->assertTrue($reply->hasValues());
    }

    public function test_ambiguous_product_match_is_flagged_and_falls_back(): void
    {
        $tenders = $this->tenders();
        $tenders[0]['items'][] = [
            'id' => 33,
            'productId' => 9,
            'productName' => 'Table Egg',
            'shortName' => 'TE',
            'batchNo' => 'B14',
            'unitOfferPrice' => 10.00,
            'quantity' => 500,
        ];

        $reply = $this->parse('T3 TE 9.10 800', $this->context($tenders));

        $this->assertSame(31, $reply->tenderItemId);
        $this->assertContains('item_ambiguous', $reply->notes);
        $this->assertContains('item_default_first', $reply->notes);
        $this->assertContains('low_confidence', $reply->notes);
    }

    public function test_finished_tender_is_ignored_without_a_code(): void
    {
        $tenders = $this->tenders();
        $tenders[0]['finished'] = true;

        $reply = $this->parse('8.75 500', $this->context([$tenders[0]]));

        $this->assertNull($reply->tenderId);
        $this->assertNull($reply->tenderItemId);
        $this->assertContains('low_confidence', $reply->notes);
    }

    public function test_ordinal_with_dot_is_stripped_before_numbers(): void
    {
        $reply = $this->parse('T3 2. 12.75 450');

        $this->assertSame(32, $reply->tenderItemId);
        $this->assertSame(12.75, $reply->unitBidPrice);
        $this->assertSame(450.0, $reply->bidQuantity);
    }

    public function test_malformed_messages_never_throw(): void
    {
        $reply = $this->parse('');

        $this->assertNull($reply->tenderId);
        $this->assertNull($reply->unitBidPrice);
        $this->assertSame('rules', $reply->source);
        $this->assertContains('no_price', $reply->notes);
        $this->assertContains('no_qty', $reply->notes);
    }
}
