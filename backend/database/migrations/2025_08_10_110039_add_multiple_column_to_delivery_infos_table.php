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
        Schema::table('delivery_infos', function (Blueprint $table) {
            $table->bigInteger('vehicleId')->nullable()->index()->after('helperId');
            $table->string('outSideVehicleInfo')->nullable()->after('vehicleId');
            $table->json('distanceInfo')->nullable()->after('outSideVehicleInfo');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('delivery_infos', function (Blueprint $table) {
            $table->dropColumn('vehicleId');
            $table->dropColumn('outSideVehicleInfo');
            $table->dropColumn('distanceInfo');
        });
    }
};
