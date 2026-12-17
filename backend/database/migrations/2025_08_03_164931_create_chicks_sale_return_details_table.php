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
        Schema::create('chicks_sale_return_details', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('saleReturnId')->nullable()->index();
            $table->bigInteger('productId')->nullable()->index();
            $table->bigInteger('unitId')->nullable()->index();
            $table->string('batchNo')->nullable();
            $table->double('salePrice')->nullable();
            $table->string('sQty')->nullable();
            $table->string('rQty')->nullable();
            $table->double('unitPrice')->nullable();
            $table->longText('remarks')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('chicks_sale_return_details');
    }
};