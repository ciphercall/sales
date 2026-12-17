<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EggTenderItem extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    public function tender()
    {
        return $this->belongsTo(EggTender::class, 'tenderId');
    }

    public function product()
    {
        return $this->belongsTo(Product::class, 'productId');
    }

    public function bids()
    {
        return $this->hasMany(EggBid::class, 'tenderItemId');
    }
}
