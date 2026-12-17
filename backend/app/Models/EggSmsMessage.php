<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EggSmsMessage extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'timeMo' => 'datetime',
        'reviewedAt' => 'datetime',
    ];

    public function dealer()
    {
        return $this->belongsTo(Dealer::class, 'dealerId');
    }

    public function tender()
    {
        return $this->belongsTo(EggTender::class, 'tenderId');
    }

    public function tenderItem()
    {
        return $this->belongsTo(EggTenderItem::class, 'tenderItemId');
    }

    public function bid()
    {
        return $this->belongsTo(EggBid::class, 'bidId');
    }
}
