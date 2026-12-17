<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DeliveryDetail extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function delivery(){
        return $this->hasOne(DeliveryInfo::class,'id','deliveryId');
    }

    public function product(){
        return $this->hasOne(Product::class,'id','pId');
    }

    public function deliveries()
    {
        return $this->belongsTo(DeliveryInfo::class,  'deliveryId');
    }

    public function childCategory()
    {
        return $this->hasOneThrough(
            ChildCategory::class,
            Product::class,
            'id',
            'id',
            'pId',
            'childCategoryId'
        );
    }
}
