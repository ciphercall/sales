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
        Schema::create('egg_bids', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('tenderId')->index();
            $table->bigInteger('tenderItemId')->index();
            $table->bigInteger('dealerId')->index();
            $table->bigInteger('smsMessageId')->nullable()->index();
            $table->decimal('offerQuantity', 20, 2)->default(0);
            $table->decimal('unitOfferPrice', 20, 2)->default(0);
            $table->decimal('bidQuantity', 20, 2)->default(0);
            $table->decimal('unitBidPrice', 20, 2)->default(0);
            $table->decimal('totalBidPrice', 20, 2)->default(0);
            $table->string('status', 20)->default('pending');
            $table->boolean('sale')->default(false);
            $table->decimal('salePrice', 20, 2)->default(0);
            $table->boolean('isLatest')->default(true)->index();
            $table->string('parseSource', 20)->default('rules');
            $table->smallInteger('parseConfidence')->nullable();
            $table->text('parseNotes')->nullable();
            $table->boolean('needsReview')->default(false)->index();
            $table->text('rawReply')->nullable();
            $table->bigInteger('addedBy')->nullable();
            $table->bigInteger('editedBy')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('egg_bids');
    }
};
