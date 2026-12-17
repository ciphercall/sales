<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LbOrder extends Model
{
    use HasFactory, SoftDeletes;
    protected $guarded = ['id'];

    protected $casts = [
        'outTransportInfo' => 'array',
        'isKgSalable' => 'boolean',
        'isTallyPosting' => 'boolean',
        'isOutSidePosting' => 'boolean',
    ];

    public function booking()
    {
        return $this->hasOne(FeedBooking::class, 'id', 'bookingId');
    }

    public function saleCategory()
    {
        return $this->hasOne(Category::class, 'id', 'saleCategoryId');
    }
    public function dealer()
    {
        return $this->hasOne(Dealer::class, 'id', 'dealerId');
    }


    public function sector()
    {
        return $this->hasOne(Sector::class, 'id', 'salesPointId');
    }

    public function feedDraft()
    {
        return $this->hasOne(FeedDraft::class, 'id', 'feedDraftId');
    }

    public function company()
    {
        return $this->hasOne(Company::class, 'id', 'companyId');
    }

    public function accountLedgerName()
    {
        return $this->hasOne(AccountLedgerName::class, 'id', 'chartOfHeadId');
    }

    public function commission()
    {
        return $this->hasOne(Commission::class, 'id', 'commissionId');
    }


    public function createdBy()
    {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy()
    {
        return $this->hasOne(User::class, 'id', 'appBy');
    }

    public function subCategory()
    {
        return $this->hasOne(SubCategory::class, 'id', 'subCategoryId');
    }
    public function childCategory()
    {
        return $this->hasOne(ChildCategory::class, 'id', 'childCategoryId');
    }
    public function labInfo()
    {
        return $this->hasOne(LabourInfo::class, 'id', 'loadBy');
    }

    //
    public function feedDetails()
    {
        return $this->hasMany(LbOrderDetails::class, 'feedId');
    }


    //feedDraft status approve to order create join
    public function details()
    {
        return $this->hasMany(LbOrderDetails::class, 'feedId');
    }

    //getFReOrderList
    public function salesReturns()
    {
        return $this->hasMany(LbSalesReturn::class, 'saleId', 'id');
    }

    // public function returnDetails()
    // {
    //     return $this->hasManyThrough(
    //         \App\Models\LbSalesReturnDetails::class,
    //         \App\Models\LbSalesReturn::class,
    //         'saleId', // Foreign key on FeedSalesReturn
    //         'saleReturnId', // Foreign key on LbSalesReturnDetails
    //         'id', // Local key on LbOrder
    //         'id'  // Local key on LbSalesReturn
    //     )->whereHas('saleReturn', function ($q) {
    //         $q->where('status', 'approved');
    //     })->with('product'); // eager load product info
    // }

    public function returnDetails()
    {
        return $this->hasManyThrough(
            \App\Models\LbSalesReturnDetails::class,
            \App\Models\LbSalesReturn::class,
            'saleId',        // lb_sales_returns.saleId
            'saleReturnId',  // lb_sales_return_details.saleReturnId
            'id',            // lb_orders.id
            'id'             // lb_sales_returns.id
        )
            ->where('lb_sales_returns.status', 'approved')
            ->whereNull('lb_sales_returns.deleted_at')
            ->with('product');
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
            } elseif ($category === 'Live Bird') {
                $prefix = 'LFO';
            } elseif ($category === 'Cull Bird') {
                $prefix = 'CLO';
            } elseif ($category === 'Chicks') {
                $prefix = 'CSO';
            } elseif ($category === 'Feed') {
                $prefix = 'CFO';
            } elseif ($category === 'Fertilizer') {
                $prefix = 'FSO';
            } elseif ($category === 'Wastage') {
                $prefix = 'WSO';
            } elseif ($category === 'Others') {
                $prefix = 'OTH';
            }

            $model->feedId = $prefix . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
        });
    }
}
