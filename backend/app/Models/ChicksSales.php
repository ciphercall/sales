<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Route as CRoute; // at the top
class ChicksSales extends Model
{
    use HasFactory,SoftDeletes;

    protected $guarded = ['id'];

    // routeIds array
    protected $casts = [
        'routeIds' => 'array',
        'othersCost'      => 'array',
        'isMultiDelivery' => 'boolean',
        'isTallyPosting' => 'boolean',
    ];

     // Accessor for routes
     public function getRoutesAttribute()
     {
         return !empty($this->routeIds)
             ? CRoute::whereIn('id', $this->routeIds)->get()
             : collect();
     }

     public function employee(){
        return $this->hasOne(SalesEmployeeFlat::class,'id','salesPerson');
    }
    public function booking(){
        return $this->hasOne(ChicksBooking::class,'id','bookingId');
    }

    public function saleCategory(){
        return $this->hasOne(Category::class,'id','saleCategoryId');
    }
    public function dealer(){
        return $this->hasOne(Dealer::class,'id','dealerId');
    }

    public function sector(){
        return $this->hasOne(Sector::class,'id','salesPointId');
    }

    public function company(){
        return $this->hasOne(Company::class,'id','companyId');
    }

    public function commission(){
        return $this->hasOne(Commission::class,'id','commissionId');
    }

    public function cZone(){
        return $this->hasOne(ChicksZone::class,'id','cZoneId');
    }
    public function authBy() {
        return $this->hasOne(User::class, 'id', 'authBy');
      }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
      }

      public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
      }
//
      public function chicksDetails()
    {
        return $this->hasMany(ChicksSalesDetail::class, 'chicksId');
    }
    public function deliveries()
    {
        return $this->hasOne(DeliveryInfo::class, 'saleId');

    }
   //getCReOrderList
    public function salesReturns()
    {
        return $this->hasMany(ChicksSaleReturn::class, 'saleId', 'id');
    }
    public function returnDetails()
    {
        return $this->hasManyThrough(
            \App\Models\ChicksSaleReturnDetails::class,
            \App\Models\ChicksSaleReturn::class,
            'saleId', // Foreign key on ChicksSaleReturn
            'saleReturnId', // Foreign key on ChicksSaleReturnDetails
            'id', // Local key on ChicksSale
            'id'  // Local key on ChicksSaleReturn
        )->whereHas('saleReturn', function ($q) {
            $q->where('status', 'approved');
        })->with('product'); // eager load product info
    }

// saleId unique auto create
    public static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            $category = optional($model->saleCategory)->name;

            $prefix = '';
            if ($category === 'Egg') {
                $prefix = 'ESO';
            }elseif ($category === 'Life Bird') {
                $prefix = 'LFO';
            }elseif ($category === 'Curl Bird') {
                $prefix = 'CLO';
            }elseif ($category === 'Chicks') {
                $prefix = 'CSO';
            }elseif ($category === 'Feed') {
                $prefix = 'CFO';
            } elseif ($category === 'Fertilizer') {
                $prefix = 'FSO';
            }

            $model->chicksId = $prefix . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
        });
    }
}