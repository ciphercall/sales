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
        Schema::table('chicks_zones', function (Blueprint $table) {
            $table->dropColumn('location');
        });
        Schema::table('chicks_zones', function (Blueprint $table) {
            $table->bigInteger('location')->nullable()->after('zoneName');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('chicks_zones', function (Blueprint $table) {
            $table->dropColumn('location');
        });

        Schema::table('chicks_zones', function (Blueprint $table) {
            $table->string('location')->nullable()->after('zoneName');
        });
    }
};
