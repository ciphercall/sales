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
        Schema::create('lb_farm_productions', function (Blueprint $table) {
            $table->id();
            $table->string('productionId')->nullable();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->bigInteger('productId')->nullable()->index();
            $table->bigInteger('categoryId')->nullable()->index();
            $table->string('batchNo')->nullable();
            $table->date('productionDate')->nullable()->index();
            $table->date('expDate')->nullable()->index();
            $table->decimal('qty', 10, 2)->nullable();
            $table->longText('note')->nullable();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->string('status')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lb_farm_productions');
    }
};
