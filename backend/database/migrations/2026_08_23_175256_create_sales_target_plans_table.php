<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_target_plans', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('company_id')
                ->nullable()
                ->index(); // Demo: 1

            $table->string('target_code', 50)
                ->nullable(); // Demo: STP-2026-08-001

            $table->string('target_name', 150)
                ->nullable(); // Demo: August 2026 Feed Sales Target

            $table->string('period_type', 20)
                ->nullable()
                ->default('monthly'); // Demo: monthly

            $table->smallInteger('year')
                ->nullable(); // Demo: 2026

            $table->smallInteger('month')
                ->nullable(); // Demo: 8

            $table->date('from_date')
                ->nullable(); // Demo: 2026-08-01

            $table->date('to_date')
                ->nullable(); // Demo: 2026-08-31

            $table->string('status', 30)
                ->nullable()
                ->default('draft'); // Demo: draft, pending, approved, cancelled

            $table->unsignedBigInteger('created_by')
                ->nullable()
                ->index(); // Demo: 101

            $table->unsignedBigInteger('approved_by')
                ->nullable()
                ->index(); // Demo: 15

            $table->timestamp('approved_at')
                ->nullable(); // Demo: 2026-08-05 10:30:00

            $table->text('remarks')
                ->nullable(); // Demo: Monthly feed sales target

            $table->timestamps();

            $table->unique(
                ['company_id', 'target_code'],
                'sales_target_plans_company_code_unique'
            );

            $table->index(
                ['company_id', 'year', 'month'],
                'sales_target_plans_period_index'
            );

            $table->index(
                ['company_id', 'status'],
                'sales_target_plans_status_index'
            );

            $table->index(
                ['from_date', 'to_date'],
                'sales_target_plans_date_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales_target_plans');
    }
};
