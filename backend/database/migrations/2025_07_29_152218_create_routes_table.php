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
        Schema::create('routes', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->nullable();
            $table->string('routeDetail', 200)->nullable();
            $table->string('sourceLocation', 100)->nullable();
            $table->string('destinationLocation', 100)->nullable();
            $table->decimal('estimatedDistanceKm', 10, 2)->nullable();
            $table->bigInteger('estimatedTimeMinutes')->nullable();
            $table->string('routeType', 50)->nullable();
            $table->longText('remarks')->nullable();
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
        Schema::dropIfExists('routes');
    }
};
