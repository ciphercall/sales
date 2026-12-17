<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeedSaleCommissionAdjustment extends Model
{
    protected $table = 'feed_sale_commission_adjustments';
    protected $guarded = ['id'];

    protected $casts = [
        'voucher_date' => 'date',
        'posted_at' => 'datetime',
    ];
}
