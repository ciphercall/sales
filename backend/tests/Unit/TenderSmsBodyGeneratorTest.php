<?php

namespace Tests\Unit;

use App\Services\EggTender\TenderSmsBodyGenerator;
use Tests\TestCase;

class TenderSmsBodyGeneratorTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // The expected bodies below embed the label from config/egg_module.php.
        $this->assertSame('Demo Egg', config('egg_module.label'));
    }

    /**
     * Inputs that need no database access: shortName is supplied for every row
     * (so previewNames() never queries Product) and sectorName avoids the
     * Sector lookup used when only sectorId is given.
     */
    private function payload(array $items): array
    {
        return [
            'tenderDate' => '2024-08-04',
            'tenderCode' => 'T0012',
            'sectorName' => 'Dhaka',
            'contactTimeFrom' => '11:30',
            'contactTimeTo' => '13:00',
            'replyTo' => '09601-011567',
            'items' => $items,
        ];
    }

    public function test_single_item_body_starts_with_dd_mm_yyyy_date(): void
    {
        $body = (new TenderSmsBodyGenerator())->generateForPreview($this->payload([
            ['shortName' => 'EggBig', 'unitOfferPrice' => 11.60, 'quantity' => 7200],
        ]));

        $expected = '04/08/2024 (Demo Egg) [T0012] Price=11.60 qty=7200 Place Dhaka '
            . 'Contact Time 11.30 AM-01.00 PM Reply Example: T0012 EggBig 11.60 7200 Reply TO:09601-011567';

        $this->assertStringStartsWith($expected, $body);
        $this->assertSame($expected, $body);
        $this->assertStringContainsString('04/08/2024', $body);
        $this->assertStringNotContainsString('August', $body);
        $this->assertStringNotContainsString('04-August-2024', $body);
    }

    public function test_multiple_items_body_starts_with_dd_mm_yyyy_date_and_keeps_first_row_reply_example(): void
    {
        $body = (new TenderSmsBodyGenerator())->generateForPreview($this->payload([
            ['shortName' => 'EggBig', 'unitOfferPrice' => 11.60, 'quantity' => 7200],
            ['shortName' => 'EggSmall', 'unitOfferPrice' => 11.20, 'quantity' => 3600],
        ]));

        $expected = '04/08/2024 (Demo Egg) [T0012] EggBig Price=11.60 qty=7200; '
            . 'EggSmall Price=11.20 qty=3600 Place Dhaka '
            . 'Contact Time 11.30 AM-01.00 PM Reply Example: T0012 EggBig 11.60 7200 Reply TO:09601-011567';

        $this->assertStringStartsWith($expected, $body);
        $this->assertSame($expected, $body);
        $this->assertStringContainsString('EggSmall Price=11.20 qty=3600', $body);
        $this->assertStringContainsString('Reply Example: T0012 EggBig 11.60 7200', $body);
        $this->assertStringNotContainsString('August', $body);
    }
}
