<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_target_lines', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('sales_target_plan_id')
                ->nullable()
                ->index(); // Demo: 1

            $table->string('kpi_type', 30)
                ->nullable(); // Demo: sales, collection, due_recovery

            $table->string('target_level', 30)
                ->nullable(); // Demo: employee, zone, category, product

            $table->unsignedBigInteger('zone_id')
                ->nullable()
                ->index(); // Demo: 5

            $table->unsignedBigInteger('territory_id')
                ->nullable()
                ->index(); // Demo: 12

            $table->unsignedBigInteger('employee_id')
                ->nullable()
                ->index(); // Demo: 103

            $table->unsignedBigInteger('category_id')
                ->nullable()
                ->index(); // Demo: 2

            $table->unsignedBigInteger('sub_category_id')
                ->nullable()
                ->index(); // Demo: 8

            $table->unsignedBigInteger('product_id')
                ->nullable()
                ->index(); // Demo: 125

            $table->unsignedBigInteger('customer_id')
                ->nullable()
                ->index(); // Demo: 1505

            $table->unsignedBigInteger('unit_id')
                ->nullable()
                ->index(); // Demo: 3

            $table->decimal('target_qty', 18, 4)
                ->nullable()
                ->default(0); // Demo: 5000.0000

            $table->decimal('target_bag_qty', 18, 4)
                ->nullable()
                ->default(0); // Demo: 1000.0000 bags

            $table->decimal('target_weight_kg', 18, 4)
                ->nullable()
                ->default(0); // Demo: 50000.0000 kg

            $table->decimal('target_amount', 18, 2)
                ->nullable()
                ->default(0); // Demo: 2500000.00

            $table->unsignedBigInteger('parent_line_id')
                ->nullable()
                ->index(); // Demo: 10

            $table->boolean('is_summary')
                ->nullable()
                ->default(false); // Demo: false

            $table->decimal('weight_percent', 8, 2)
                ->nullable()
                ->default(0); // Demo: 25.00

            $table->integer('sort_order')
                ->nullable()
                ->default(0); // Demo: 1

            $table->text('remarks')
                ->nullable(); // Demo: Zone A feed target

            $table->timestamps();

            $table->foreign('sales_target_plan_id')
                ->references('id')
                ->on('sales_target_plans')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->foreign('parent_line_id')
                ->references('id')
                ->on('sales_target_lines')
                ->cascadeOnUpdate()
                ->nullOnDelete();

            $table->index(
                ['sales_target_plan_id', 'employee_id'],
                'sales_target_lines_plan_employee_index'
            );

            $table->index(
                ['sales_target_plan_id', 'zone_id'],
                'sales_target_lines_plan_zone_index'
            );

            $table->index(
                ['sales_target_plan_id', 'category_id'],
                'sales_target_lines_plan_category_index'
            );

            $table->index(
                ['sales_target_plan_id', 'product_id'],
                'sales_target_lines_plan_product_index'
            );

            $table->index(
                ['sales_target_plan_id', 'kpi_type'],
                'sales_target_lines_plan_kpi_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales_target_lines');
    }
};
