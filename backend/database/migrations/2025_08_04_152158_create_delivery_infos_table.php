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
        Schema::create('delivery_infos', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('dealerId')->nullable()->index();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->bigInteger('saleId')->nullable()->index();
            $table->bigInteger('routeId')->nullable();
            $table->bigInteger('driverId')->nullable();
            $table->bigInteger('helperId')->nullable();
            $table->date('invoiceDate')->nullable()->index();
            $table->date('deliveryDate')->nullable()->index();
            $table->string('isOurEmployee')->nullable();
            $table->json('outDriverInfo')->nullable();
            $table->string('isOutDriver')->nullable();
            $table->string('receiverType')->nullable();
            $table->string('recName')->nullable();
            $table->string('recPhone')->nullable();
            $table->string('dAddress')->nullable();
            $table->longText('note')->nullable();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->bigInteger('deliveryBy')->nullable();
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
        Schema::dropIfExists('delivery_infos');
    }
};