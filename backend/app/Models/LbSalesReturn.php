<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LbSalesReturn extends Model
{
    use HasFactory, SoftDeletes;
    protected $guarded = ['id'];

    protected $casts = [
        'isKgSalable' => 'boolean',
    ];



    public function feed()
    {
        return $this->hasOne(LbOrder::class, 'id', 'saleId');
    }

    public function createdBy()
    {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy()
    {
        return $this->hasOne(User::class, 'id', 'appBy');
    }

    public function dealer()
    {
        return $this->hasOne(Dealer::class, 'id', 'dealerId');
    }

    public function category()
    {
        return $this->hasOne(Category::class, 'id', 'categoryId');
    }



    //
    public function saleReturnDetails()
    {
        return $this->hasMany(LbSalesReturnDetails::class, 'saleReturnId');
    }

    // Other model methods and properties

    public function details()
    {
        return $this->hasMany(LbSalesReturnDetails::class, 'saleReturnId');
    }

    // saleReturnId unique auto create
    //  public static function boot()
    //       {
    //           parent::boot();

    //           static::creating(function ($model) {

    //               $model->saleReturnId = 'FSR' . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
    //           });
    //       }

    // saleReturnId unique auto create
    public static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            $category = optional($model->category)->name;

            $prefix = '';
            if ($category === 'Live Bird') {
                $prefix = 'LSR';
            } elseif ($category === 'Cull Bird') {
                $prefix = 'CSR';
            }

            $model->saleReturnId = $prefix . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
        });
    }
}
