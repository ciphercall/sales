<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EggBid extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'sale' => 'boolean',
        'isLatest' => 'boolean',
        'needsReview' => 'boolean',
    ];

    public function tender()
    {
        return $this->belongsTo(EggTender::class, 'tenderId');
    }

    public function tenderItem()
    {
        return $this->belongsTo(EggTenderItem::class, 'tenderItemId');
    }

    public function dealer()
    {
        return $this->belongsTo(Dealer::class, 'dealerId');
    }

    public function smsMessage()
    {
        return $this->belongsTo(EggSmsMessage::class, 'smsMessageId');
    }
}
