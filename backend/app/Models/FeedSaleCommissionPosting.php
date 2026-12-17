<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeedSaleCommissionPosting extends Model
{
    protected $table = 'feed_sale_commission_postings';
    protected $guarded = ['id'];

    protected $casts = [
        'lines' => 'array',
        'voucher_date' => 'date',
        'posted_at' => 'datetime',
    ];
}
