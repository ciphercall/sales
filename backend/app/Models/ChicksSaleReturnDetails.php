<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ChicksSaleReturnDetails extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function saleReturn(){
        return $this->hasOne(ChicksSaleReturn::class,'id','saleReturnId');
    }

    public function product(){
        return $this->hasOne(Product::class,'id','productId');
    }

    public function unit(){
        return $this->hasOne(Unit::class,'id','unitId');
    }


    //update joining
    public function salesReturn()
    {
        return $this->belongsTo(ChicksSaleReturn::class, 'saleReturnId');
    }

    public function childCategory()
    {
        return $this->hasOneThrough(
            ChildCategory::class,
            Product::class,
            'id',
            'id',
            'productId',
            'childCategoryId'
        );
    }}
