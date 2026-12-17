<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('feed_sale_commission_adjustments', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('feed_order_id')->index();

            // ✅ same return rerun হলে ডাবল adjust হবে না
            $table->unsignedBigInteger('sale_return_id')->unique();

            $table->unsignedBigInteger('company_id')->index();
            $table->unsignedBigInteger('dealer_id')->index();

            $table->string('voucher_no', 64)->index();  // saleReturnId (or return id)
            $table->date('voucher_date')->index();      // returnDate

            $table->double('adjust_amount')->default(0);

            $table->unsignedBigInteger('posted_by')->nullable();
            $table->timestamp('posted_at')->nullable();

            $table->timestamps();

            // (Optional) FK
            // $table->foreign('feed_order_id')->references('id')->on('feed_orders');
            // $table->foreign('sale_return_id')->references('id')->on('feed_sales_returns');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feed_sale_commission_adjustments');
    }
};
