<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SuspenseSettlement extends Model
{
    use HasFactory;

    protected $table = 'suspense_settlements';

    protected $fillable = [
        // Company and Employee
        'company_id',
        'sector_id',
        'sales_employee_id',

        // Suspense Reference
        'suspense_id',

        // Settlement Information
        'settlement_date',

        // Amount Summary
        'advance_amount',
        'expense_total',
        'used_total',
        'return_amount',
        'payable_amount',

        // Cash Adjustment
        'cash_return_received',
        'cash_paid_to_employee',

        // Employee Outstanding
        'employee_due_carried',
        'employee_payable_carried',

        // Payment Information
        'payment_method',
        'payment_reference',

        // Accounting References
        'receive_account_head_id',
        'payment_head_id',
        'expense_head_id',
        'payable_id',
        'receivable_id',

        // Remarks
        'note',

        // Approval Information
        'cr_by',
        'app_by',
        'approved_at',

        // Status
        'status',
    ];

    protected $casts = [
        // IDs
        'company_id'              => 'integer',
        'sector_id'               => 'integer',
        'sales_employee_id'       => 'integer',
        'suspense_id'             => 'integer',

        // Dates
        'settlement_date'         => 'date:Y-m-d',
        'approved_at'             => 'datetime',

        // Amount Summary
        'advance_amount'          => 'decimal:2',
        'expense_total'           => 'decimal:2',
        'used_total'              => 'decimal:2',
        'return_amount'           => 'decimal:2',
        'payable_amount'          => 'decimal:2',

        // Cash Adjustment
        'cash_return_received'    => 'decimal:2',
        'cash_paid_to_employee'   => 'decimal:2',

        // Employee Outstanding
        'employee_due_carried'    => 'decimal:2',
        'employee_payable_carried'=> 'decimal:2',

        // Accounting IDs
        'receive_account_head_id' => 'integer',
        'payment_head_id'         => 'integer',
        'expense_head_id'         => 'integer',
        'payable_id'              => 'integer',
        'receivable_id'           => 'integer',
    ];

    // ==================================
    // Company and Sector Relationships
    // ==================================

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

    // ==================================
    // Employee Relationship
    // ==================================

    public function employee()
    {
        return $this->belongsTo(
            SalesEmployeeFlat::class,
            'sales_employee_id',
            'employeeId'
        );
    }

    // ==================================
    // Suspense Issue Relationship
    // ==================================

    public function suspense()
    {
        return $this->belongsTo(
            SuspenseIssue::class,
            'suspense_id',
            'id'
        );
    }

    // ==================================
    // Accounting Relationships
    // ==================================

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

    public function expenseLedger()
    {
        return $this->belongsTo(
            AccountLedgerName::class,
            'expense_head_id',
            'id'
        );
    }

    public function payableLedger()
    {
        return $this->belongsTo(
            AccountLedgerName::class,
            'payable_id',
            'id'
        );
    }

    public function receivableLedger()
    {
        return $this->belongsTo(
            AccountLedgerName::class,
            'receivable_id',
            'id'
        );
    }

    // ==================================
    // User Relationships
    // ==================================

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

    // ==================================
    // Settlement Details Relationship
    // ==================================

    public function details()
    {
        return $this->hasMany(
            SuspenseSettlementDetail::class,
            'settlement_id',
            'id'
        );
    }

    public function expenses()
{
    return $this->hasMany(
        ExpenditureVoucher::class,
        'settlement_id',
        'id'
    );
}

}
