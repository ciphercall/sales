<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ChicksSaleReturn extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];


    public function chicks(){
        return $this->hasOne(ChicksSales::class,'id','saleId');
    }

    public function dealer(){
        return $this->hasOne(Dealer::class,'id','dealerId');
    }

    public function booking(){
        return $this->hasOne(ChicksBooking::class,'id','bookingId');
    }
    public function sector(){
        return $this->hasOne(Sector::class,'id','salesPointId');
    }

    public function cZone(){
        return $this->hasOne(ChicksZone::class,'id','cZoneId');
    }


    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
      }

      public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
      }

      public function employee(){
        return $this->hasOne(SalesEmployeeFlat::class,'id','returnBy');
    }
//
public function saleReturnDetails()
{
    return $this->hasMany(ChicksSaleReturnDetails::class, 'saleReturnId');
}

 // Other model methods and properties

 public function details()
 {
     return $this->hasMany(ChicksSaleReturnDetails::class, 'saleReturnId');
 }

 // ChicksSaleReturnId unique auto create
 public static function boot()
      {
          parent::boot();

          static::creating(function ($model) {

              $model->saleReturnId = 'CSR' . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
          });
      }
}
