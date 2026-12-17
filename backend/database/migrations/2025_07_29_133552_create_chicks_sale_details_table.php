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
        Schema::create('chicks_sale_details', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('chicksId')->nullable()->index();
            $table->bigInteger('categoryId')->nullable();
            $table->bigInteger('subCategoryId')->nullable();
            $table->bigInteger('childCategoryId')->nullable();
            $table->bigInteger('pId')->nullable()->index();
            $table->json('settingId')->nullable();
            $table->string('invoiceName')->nullable();
            $table->decimal('saleQty', 8, 2)->nullable();
            $table->decimal('dQty', 8, 2)->nullable();
            $table->double('zonePrice')->nullable();
            $table->double('salePrice')->nullable();
            $table->string('batchNo')->nullable();
            $table->longText('note')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('chicks_sale_details');
    }
};
