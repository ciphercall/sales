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
        Schema::create('egg_tender_items', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('tenderId')->index();
            $table->bigInteger('productId')->index();
            $table->bigInteger('unitId')->nullable();
            $table->decimal('unitOfferPrice', 20, 2)->default(0);
            $table->decimal('quantity', 20, 2)->default(0);
            $table->decimal('totalOfferPrice', 20, 2)->default(0);
            $table->decimal('unitBidAcceptedPrice', 20, 2)->default(0);
            $table->decimal('totalBidPrice', 20, 2)->default(0);
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['tenderId', 'productId']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('egg_tender_items');
    }
};
