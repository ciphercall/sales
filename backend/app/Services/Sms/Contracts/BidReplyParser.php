<?php

namespace App\Services\Sms\Contracts;

use App\Services\Sms\Dto\ParsedBidReply;
use App\Services\Sms\Dto\SmsReplyContext;

interface BidReplyParser
{
    public function parse(string $rawMessage, SmsReplyContext $context): ParsedBidReply;
}
