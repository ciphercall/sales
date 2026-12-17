<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SuspenseIssue extends Model
{
    use HasFactory;

    protected $table = 'suspense_issues';

   protected $fillable = [
        'company_id',
        'sector_id',
        'sales_employee_id',
        'trip_id',

        'voucher_number',
        'issue_date',

        'requested_amount',
        'approved_amount',

        'payment_method',
        'receive_account_head_id',
        'payment_head_id',
        'payment_reference',

        'purpose',
        'note',

        'cr_by',
        'app_by',

        'approved_at',
        'rejected_at',
        'paid_at',
        'rejection_reason',

        'status',

        'settled_amount',
        'remaining_amount',
        'settled_at',
    ];

    protected $casts = [
        'company_id'              => 'integer',
        'sector_id'               => 'integer',
        'sales_employee_id'       => 'integer',
        'trip_id'                 => 'integer',

        'issue_date'              => 'date:Y-m-d',

        'requested_amount'        => 'decimal:2',
        'approved_amount'         => 'decimal:2',
        'settled_amount'          => 'decimal:2',
        'remaining_amount'        => 'decimal:2',

        'receive_account_head_id' => 'integer',
        'payment_head_id'         => 'integer',

        'approved_at'             => 'datetime',
        'rejected_at'             => 'datetime',
        'paid_at'                 => 'datetime',
        'settled_at'              => 'datetime',
    ];

    // ==============================
    // Relationships
    // ==============================

    public function company()
    {
        return $this->belongsTo(
            Company::class,
            'company_id',
            'id'
        );
    }

    public function sector()
    {
        return $this->belongsTo(
            Sector::class,
            'sector_id',
            'id'
        );
    }

    public function employee()
    {
        return $this->belongsTo(
            SalesEmployeeFlat::class,
            'sales_employee_id',
            'employeeId'
        );
    }

    public function accountLedgerName()
    {
        return $this->belongsTo(
            AccountLedgerName::class,
            'receive_account_head_id',
            'id'
        );
    }

    public function bank()
    {
        return $this->belongsTo(
            AccountLedgerName::class,
            'payment_head_id',
            'id'
        );
    }

    public function createdBy()
    {
        return $this->belongsTo(
            User::class,
            'cr_by',
            'id'
        );
    }

    public function approvedBy()
    {
        return $this->belongsTo(
            User::class,
            'app_by',
            'id'
        );
    }

    // ==============================
    // Voucher Number Auto Generate
    // ==============================

    protected static function booted()
    {
        static::creating(function ($model) {

            if (empty($model->voucher_number)) {

                $nextId = (static::max('id') ?? 0) + 1;

                $model->voucher_number =
                    'SSI'
                    . now()->format('ym')
                    . str_pad(
                        $nextId,
                        4,
                        '0',
                        STR_PAD_LEFT
                    );
            }
        });
    }
}
