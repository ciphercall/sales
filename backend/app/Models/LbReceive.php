<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LbReceive extends Model
{
    use HasFactory, SoftDeletes;
    protected $guarded = ['id'];

    public function lbTransfers()
    {
        return $this->hasOne(LbTransfer::class, 'id', 'transferId');
    }
    public function product()
    {
        return $this->hasOne(Product::class, 'id', 'productId');
    }

    public function createdBy()
    {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy()
    {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
    public function transferFromSector()
    {
        return $this->hasOne(Sector::class, 'id', 'transferFrom');
    }

    public function recStoreSector()
    {
        return $this->hasOne(Sector::class, 'id', 'recStore');
    }
    public function sector()
    {
        return $this->hasOne(Sector::class, 'id', 'transferFrom');
    }

    public function labInfo()
    {
        return $this->hasOne(LabourInfo::class, 'id', 'unLoadBy');
    }

    //main code
    // public static function boot()
    // {
    //     parent::boot();

    //     static::creating(function ($model) {

    //         $model->recId = 'FTR' . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
    //     });
    // }

    //
    public static function boot()
    {
        parent::boot();

        static::creating(function ($model) {

            // Default prefix
            $prefix = 'LTR';

            // ✅ Load transfer relation safely
            $transfer = \App\Models\LbTransfer::find($model->transferId);

            if ($transfer && str_starts_with($transfer->trId, 'CBT')) {
                $prefix = 'CTR'; // Cull Bird Receive
            }

            // ✅ Generate recId
            $model->recId = $prefix . date('y') . date('m') . str_pad(
                self::max('id') + 1,
                4,
                '0',
                STR_PAD_LEFT
            );
        });
    }



    // Define relationship to lbTransferDetail

    public function details()
    {
        return $this->hasMany(LbReceiveDetail::class, 'receiveId');
    }
}
