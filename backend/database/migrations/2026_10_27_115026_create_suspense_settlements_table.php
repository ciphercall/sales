
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suspense_settlements', function (Blueprint $t) {

            $t->bigIncrements('id');

            // Sales References
            $t->unsignedBigInteger('company_id')->nullable();
            $t->unsignedBigInteger('sector_id')->nullable();
            $t->unsignedBigInteger('sales_employee_id')->nullable();

            // Suspense Issue Reference
            $t->foreignId('suspense_id')
                ->constrained('suspense_issues')
                ->restrictOnDelete();

            // Settlement Information
            $t->date('settlement_date')->nullable();

            // Amount Summary
            $t->decimal('advance_amount', 15, 2)->default(0);
            $t->decimal('expense_total', 15, 2)->default(0);
            $t->decimal('used_total', 15, 2)->default(0);

            $t->decimal('return_amount', 15, 2)->default(0);
            $t->decimal('payable_amount', 15, 2)->default(0);

            // Cash Adjustment
            $t->decimal('cash_return_received', 15, 2)->default(0);
            $t->decimal('cash_paid_to_employee', 15, 2)->default(0);

            // Employee Outstanding Balance
            $t->decimal('employee_due_carried', 15, 2)->default(0);
            $t->decimal('employee_payable_carried', 15, 2)->default(0);

            // Payment Information
            $t->string('payment_method', 32)->nullable();
            $t->string('payment_reference', 100)->nullable();

            // Accounting References
            $t->unsignedBigInteger('receive_account_head_id')->nullable();
            $t->unsignedBigInteger('payment_head_id')->nullable();
            $t->unsignedBigInteger('expense_head_id')->nullable();

            $t->unsignedBigInteger('payable_id')->nullable();
            $t->unsignedBigInteger('receivable_id')->nullable();

            // Remarks
            $t->text('note')->nullable();

            // Approval Information
            $t->unsignedBigInteger('cr_by')->nullable();
            $t->unsignedBigInteger('app_by')->nullable();

            $t->timestamp('approved_at')->nullable();

            // Status
            $t->string('status', 32)
                ->default('pending');

            // Timestamps
            $t->timestamps();

            // Indexes
            $t->index('company_id');
            $t->index('sector_id');
            $t->index('sales_employee_id');
            $t->index('settlement_date');
            $t->index('status');

            $t->index(
                ['sales_employee_id', 'settlement_date'],
                'settlement_employee_date_idx'
            );

            $t->index(
                ['company_id', 'status', 'settlement_date'],
                'settlement_company_status_idx'
            );

            // Ledger Foreign Keys
            $t->foreign('payable_id')
                ->references('id')
                ->on('account_ledger_name')
                ->nullOnDelete();

            $t->foreign('receivable_id')
                ->references('id')
                ->on('account_ledger_name')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suspense_settlements');
    }
};
