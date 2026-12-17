<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('new_weight_transactions', function (Blueprint $table) {
            $table->id();

            $table->string('transaction_id', 255)->nullable();
            $table->string('weight_type', 255)->nullable();
            $table->string('transfer_type', 255)->nullable();
            $table->string('select_mode', 255)->nullable();

            $table->string('vehicle_type', 255)->nullable();
            $table->string('vehicle_no', 255)->nullable();

            $table->string('material', 255)->nullable();
            $table->string('productType', 255)->nullable();

            $table->decimal('gross_weight', 12, 2)->nullable();
            $table->timestamp('gross_time')->nullable();
            $table->string('gross_operator', 100)->nullable();

            $table->decimal('tare_weight', 12, 2)->nullable();
            $table->timestamp('tare_time')->nullable();
            $table->string('tare_operator', 100)->nullable();

            $table->decimal('volume', 10, 2)->nullable();
            $table->decimal('price', 10, 2)->nullable();
            $table->decimal('amount', 12, 2)->nullable();
            $table->decimal('discount', 10, 2)->nullable();
            $table->decimal('real_net', 12, 2)->nullable();

            $table->bigInteger('customer_id')->nullable();
            $table->bigInteger('vendor_id')->nullable();
            $table->string('customer_name', 255)->nullable();

            $table->string('sale_id', 255)->nullable();
            $table->string('purchase_id', 255)->nullable();
            $table->bigInteger('sector_id')->nullable();
            $table->string('sector_name', 255)->nullable();

            $table->text('note')->nullable();
            $table->text('others')->nullable();

            $table->string('username', 255)->nullable();
            $table->string('status', 255)->nullable();

            $table->decimal('detractionQty', 12, 2)->nullable();
            $table->string('vendor_name', 255)->nullable();
            $table->decimal('deduction', 12, 2)->nullable();
            $table->string('detection', 255)->nullable();
            $table->boolean('isOutSidePosting')->default(false)->index();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('new_weight_transactions');
    }
};
