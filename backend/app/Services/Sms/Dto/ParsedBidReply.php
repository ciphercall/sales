<?php

namespace App\Services\Sms\Dto;

class ParsedBidReply
{
    public ?int $tenderId = null;

    public ?int $tenderItemId = null;

    public ?float $unitBidPrice = null;

    public ?float $bidQuantity = null;

    public int $confidence = 0;

    /** @var string[] */
    public array $notes = [];

    public ?string $normalizedMessage = null;

    public string $source = 'rules';

    public function hasValues(): bool
    {
        return $this->unitBidPrice !== null && $this->bidQuantity !== null;
    }
}
