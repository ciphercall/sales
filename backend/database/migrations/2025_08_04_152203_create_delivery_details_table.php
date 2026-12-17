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
        Schema::create('delivery_details', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('deliveryId')->nullable()->index();
            $table->bigInteger('pId')->nullable()->index();
            $table->string('invoiceName')->nullable();
            $table->string('batchNo')->nullable();
            $table->decimal('sQty', 8, 2)->nullable();
            $table->decimal('recQty', 8, 2)->nullable();
            $table->decimal('dQty', 8, 2)->nullable();
            $table->longText('note')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('delivery_details');
    }
};