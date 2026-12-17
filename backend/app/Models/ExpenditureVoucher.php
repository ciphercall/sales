<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpenditureVoucher extends Model
{
     protected $table = 'expenditure_vouchers';

    protected $fillable = [
        'companyId',
        'sectorId',
        'voucherNo',
        'voucherDate',
        'partyType',
        'partyId',
        'invoiceNo',
        'invoiceDate',
        'paymentType',
        'grossAmount',
        'discountAmount',
        'vatAmount',
        'taxAmount',
        'netAmount',
        'purpose',
        'remarks',
        'status',
        'createdBy',
        'approvedBy',
        'approvedAt',
        'transactionId',
        'paymentHeadId',
        'settlement_id',
    ];

    protected $casts = [
        'voucherDate' => 'date:Y-m-d',
        'invoiceDate' => 'date:Y-m-d',
        'approvedAt' => 'datetime',
        'grossAmount' => 'decimal:2',
        'discountAmount' => 'decimal:2',
        'vatAmount' => 'decimal:2',
        'taxAmount' => 'decimal:2',
        'netAmount' => 'decimal:2',
        'paymentHeadId' => 'integer',
        'settlement_id' => 'integer',
    ];



 public function payableAccountLedgerName(): BelongsTo
    {
        return $this->belongsTo(AccountLedgerName::class, 'paymentHeadId', 'id');
    }

    
public function company()
{
    return $this->belongsTo(
        \App\Models\Company::class,
        'companyId',
        'id'
    );
}

public function sector()
{
    return $this->belongsTo(
        \App\Models\Sector::class,
        'sectorId',
        'id'
    );
}

public function dealer()
{
    return $this->belongsTo(
        \App\Models\Dealer::class,
        'partyId',
        'id'
    );
}


public function createdByUser()
{
    return $this->belongsTo(
        \App\Models\User::class,
        'createdBy',
        'id'
    );
}

public function approvedByUser()
{
    return $this->belongsTo(
        \App\Models\User::class,
        'approvedBy',
        'id'
    );
}

   public function items(): HasMany
{
    return $this->hasMany(
        ExpenditureVoucherItem::class,
        'expenditureVoucherId',
        'id'
    );
}

public function settlement()
{
    return $this->belongsTo(
        SuspenseSettlement::class,
        'settlement_id',
        'id'
    );
}

 // voucherNo unique auto create
    public static function boot()
    {
        parent::boot();

        static::creating(function ($model) {

            $model->voucherNo = 'EXP' . date('y') . date('m') . str_pad(self::max('id') + 1, 4, '0', STR_PAD_LEFT);
        });
    }

}
