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
        Schema::table('payment_payable_infos', function (Blueprint $table) {
            $table->bigInteger('authBy')->nullable()->index();
            $table->bigInteger('paymentConcern')->nullable()->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payment_payable_infos', function (Blueprint $table) {
            $table->dropColumn('authBy');
            $table->dropColumn('paymentConcern');
        });
    }
};
