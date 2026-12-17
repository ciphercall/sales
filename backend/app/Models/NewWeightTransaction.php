<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NewWeightTransaction extends Model
{
    use HasFactory;

    protected $table = 'new_weight_transactions';

    protected $fillable = [
        'transaction_id',
        'weight_type',
        'transfer_type',
        'select_mode',

        'vehicle_type',
        'vehicle_no',

        'material',
        'productType',

        'gross_weight',
        'gross_time',
        'gross_operator',

        'tare_weight',
        'tare_time',
        'tare_operator',

        'volume',
        'price',
        'amount',
        'discount',
        'real_net',

        'customer_id',
        'vendor_id',
        'customer_name',

        'sale_id',
        'purchase_id',

        'sector_id',
        'sector_name',

        'note',
        'others',

        'username',
        'status',

        'detractionQty',
        'vendor_name',
        'deduction',
        'detection',
        'isOutSidePosting',
    ];

    protected $casts = [
        'gross_weight'  => 'decimal:2',
        'tare_weight'   => 'decimal:2',
        'volume'        => 'decimal:2',
        'price'         => 'decimal:2',
        'amount'        => 'decimal:2',
        'discount'      => 'decimal:2',
        'real_net'      => 'decimal:2',
        'detractionQty' => 'decimal:2',
        'deduction'     => 'decimal:2',

        'gross_time' => 'datetime',
        'tare_time'  => 'datetime',

        'customer_id' => 'integer',
        'vendor_id'   => 'integer',
        'sector_id'   => 'integer',
        'isOutSidePosting' => 'boolean',
    ];
}
