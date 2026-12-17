<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpenditureVoucherItem extends Model
{
     protected $table = 'expenditure_voucher_items';

    protected $fillable = [
        'expenditureVoucherId',
        'ledgerId',
        'description',
        'qty',
        'rate',
        'amount',
        'vatAmount',
        'taxAmount',
        'netAmount',
        'departmentId',
        'costCenterId',
        'vehicleId',
        'farmId',
        'flockId',
        'employeeId',
        'projectId',
        'paymentHeadId',
        'paymentMethod',

    ];

    protected $casts = [
        'qty' => 'decimal:3',
        'rate' => 'decimal:4',
        'amount' => 'decimal:2',
        'vatAmount' => 'decimal:2',
        'taxAmount' => 'decimal:2',
        'netAmount' => 'decimal:2',
        'paymentHeadId' => 'integer',
    ];


    
public function ledger()
{
    return $this->belongsTo(
        \App\Models\AccountLedgerName::class,
        'ledgerId',
        'id'
    );
}

public function payableAccountLedgerName(): BelongsTo
{
    return $this->belongsTo(AccountLedgerName::class, 'paymentHeadId', 'id');
}

public function department()
{
    return $this->belongsTo(
        \App\Models\Department::class,
        'departmentId',
        'id'
    );
}

public function vehicle()
{
    return $this->belongsTo(
        \App\Models\Vehicle::class,
        'vehicleId',
        'id'
    );
}

public function flock()
{
    return $this->belongsTo(
        \App\Models\Flock::class,
        'flockId',
        'id'
    );
}

public function employee()
{
    return $this->belongsTo(
        \App\Models\SalesEmployeeFlat::class,
        'employeeId',
        'employeeId'
    );
}

    public function voucher(): BelongsTo
{
    return $this->belongsTo(
        ExpenditureVoucher::class,
        'expenditureVoucherId',
        'id'
    );
}
}
