<?php

namespace App\Services\Sms\Dto;

class SmsReplyContext
{
    public ?int $dealerId = null;

    /**
     * Each tender: ['id','code','status','items'=>[['id','productId','productName','shortName',
     * 'batchNo','childCategoryName','unitOfferPrice','quantity']]]
     */
    public array $tenders = [];

    public int $minConfidence = 60;

    public function __construct(?int $dealerId = null, array $tenders = [], int $minConfidence = 60)
    {
        $this->dealerId = $dealerId;
        $this->tenders = $tenders;
        $this->minConfidence = $minConfidence;
    }
}
