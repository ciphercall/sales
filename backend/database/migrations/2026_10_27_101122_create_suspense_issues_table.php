<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suspense_issues', function (Blueprint $t) {

            // Primary Key
            $t->bigIncrements('id');

            // Company and Employee
            $t->unsignedBigInteger('company_id')->nullable();
            $t->unsignedBigInteger('sector_id')->nullable();
            $t->unsignedBigInteger('sales_employee_id')->nullable();
            $t->unsignedBigInteger('trip_id')->nullable();
            // Voucher Information
            $t->string('voucher_number', 64)->unique();
            $t->date('issue_date')->nullable();

            // Amount Information
            $t->decimal('requested_amount', 15, 2)->default(0);
            $t->decimal('approved_amount', 15, 2)->default(0);

            // Payment Information
            $t->string('payment_method', 32)->nullable();
            $t->unsignedBigInteger('receive_account_head_id')->nullable();
            $t->unsignedBigInteger('payment_head_id')->nullable();
            $t->string('payment_reference', 100)->nullable();

            // Purpose and Remarks
            $t->string('purpose')->nullable();
            $t->text('note')->nullable();

            // Approval and Audit
            $t->unsignedBigInteger('cr_by')->nullable();
            $t->unsignedBigInteger('app_by')->nullable();
            
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('rejected_at')->nullable();
            $t->timestamp('paid_at')->nullable();

            $t->text('rejection_reason')->nullable();

            // Workflow Status
            $t->string('status', 32)
                ->default('pending');

            // Settlement Tracking
            $t->decimal('settled_amount', 15, 2)->default(0);
            $t->decimal('remaining_amount', 15, 2)->default(0);
            $t->timestamp('settled_at')->nullable();

            // Timestamps
            $t->timestamps();

            // Indexes
            $t->index('company_id');
            $t->index('sector_id');
            $t->index('sales_employee_id');
            $t->index('issue_date');
            $t->index('status');

            $t->index([
                'sales_employee_id',
                'issue_date'
            ], 'suspense_employee_date_idx');

            $t->index([
                'company_id',
                'status',
                'issue_date'
            ], 'suspense_company_status_date_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suspense_issues');
    }
};