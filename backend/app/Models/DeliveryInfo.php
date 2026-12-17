<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class DeliveryInfo extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];
    protected $casts = [
        'outDriverInfo' => 'array',
    ];

    public function dealer(){
        return $this->hasOne(Dealer::class,'id','dealerId');
    }
    public function sector(){
        return $this->hasOne(Sector::class,'id','sectorId');
    }
    public function chicks(){
        return $this->hasOne(ChicksSales::class,'id','saleId');
    }
    public function road(){
        return $this->hasOne(Route::class,'id','routeId');
    }

    public function driver(){
        return $this->hasOne(Driver::class,'id','driverId');
    }

    public function vehicle(){
        return $this->hasOne(Vehicle::class,'id','vehicleId');
    }
    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
      }

      public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
      }
      public function deliverBy() {
        return $this->hasOne(User::class, 'id', 'deliveryBy');
      }

      public function deliveryDetails()
      {
          return $this->hasMany(DeliveryDetail::class, 'deliveryId');
      }
      public function details()
      {
          return $this->hasMany(DeliveryDetail::class, 'deliveryId');
      }
      public function sale()
      {
          return $this->belongsTo(ChicksSales::class, 'saleId', 'id');
      }
    }
