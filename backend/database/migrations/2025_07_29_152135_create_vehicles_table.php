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
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('vehicleNo', 20)->unique();
            $table->string('vehicleType', 50)->nullable();
            $table->string('brand', 50)->nullable();
            $table->string('model', 50)->nullable();
            $table->string('engineNo', 50)->nullable();
            $table->string('chassisNo', 50)->nullable();
            $table->string('registrationNo', 50)->nullable();
            $table->date('registrationDate')->nullable();
            $table->date('purchaseDate')->nullable();
            $table->decimal('capacityKg', 10, 2)->nullable();
            $table->decimal('boxQty', 10, 2)->nullable();
            $table->string('fuelType', 20)->nullable();
            $table->decimal('currentMeterReading', 10, 2)->nullable();
            $table->string('status')->nullable();
            $table->longText('remarks')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};