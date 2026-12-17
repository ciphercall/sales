<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class SuspenseSettlementDetail extends Model
{
    use HasFactory;

        // Table Name
    protected $table = 'suspense_settlement_details';

    // Fillable Columns
    protected $fillable = [
        'settlement_id',
        'source_type',
        'source_id',
        'amount',
        'note',
    ];

    // Attribute Casting
    protected $casts = [
        'settlement_id' => 'integer',
        'source_id'     => 'integer',
        'amount'        => 'decimal:2',
    ];

    // ====================================
    // Settlement Relationship
    // ====================================

    public function settlement(): BelongsTo
    {
        return $this->belongsTo(
            SuspenseSettlement::class,
            'settlement_id',
            'id'
        );
    }

    // ====================================
    // Suspense Issue Relationship
    // ====================================

  public function suspenseIssue(): BelongsTo
{
    return $this->belongsTo(
        SuspenseIssue::class,
        'source_id',
        'id'
    );
}

    // ====================================
    // Sales Expense Relationship
    // ====================================


    public function expense()
    {
        return $this->belongsTo(ExpenditureVoucher::class, 'source_id', 'id');
    }


   
}
