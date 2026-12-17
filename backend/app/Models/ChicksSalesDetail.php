<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ChicksSalesDetail extends Model
{
    use HasFactory;
    protected $table = 'chicks_sale_details';
    protected $guarded = ['id'];

    public function category(){
        return $this->hasOne(Category::class,'id','categoryId');
    }

    public function subCategory(){
        return $this->hasOne(SubCategory::class,'id','subCategoryId');
    }
    public function childCate(){
        return $this->hasOne(ChildCategory::class,'id','childCategoryId');
    }


    public function chicks(){
        return $this->hasOne(ChicksSales::class,'id','chicksId');
    }

    public function product(){
        return $this->hasOne(Product::class,'id','pId');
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
    }
//update joining
    public function feedOrder()
    {
        return $this->belongsTo(FeedOrder::class, 'feedId');
    }
}
