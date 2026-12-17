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
        Schema::table('sales_employees_flat', function (Blueprint $table) {
            $table->bigInteger('zoneId')->nullable()->index();

        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('sales_employees_flat', function (Blueprint $table) {
            $table->dropColumn('zoneId');
        });
    }
};