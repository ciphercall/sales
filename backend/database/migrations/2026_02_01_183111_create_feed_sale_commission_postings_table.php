<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('feed_sale_commission_postings', function (Blueprint $table) {
            $table->id();

            // ✅ one sale order => one posting
            $table->unsignedBigInteger('feed_order_id')->unique();

            $table->unsignedBigInteger('company_id')->index();
            $table->unsignedBigInteger('dealer_id')->index();

            // কোন commission সেটিংস apply হয়েছে
            $table->unsignedBigInteger('commission_id')->nullable()->index();

            // reference
            $table->string('voucher_no', 64)->index();  // feedId
            $table->date('voucher_date')->index();      // invoiceDate

            $table->double('total_cashback')->default(0);

            // ✅ snapshot lines (PostgreSQL => jsonb best)
            // lines example: [{productId, bagQty, cashbackPerBag, amount, qtyKg, productName}, ...]
            $table->jsonb('lines')->nullable();

            $table->unsignedBigInteger('posted_by')->nullable();
            $table->timestamp('posted_at')->nullable();

            $table->timestamps();

            // (Optional) FK দিতে চাইলে uncomment করতে পারেন
            // $table->foreign('feed_order_id')->references('id')->on('feed_orders');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feed_sale_commission_postings');
    }
};
