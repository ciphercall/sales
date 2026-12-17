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
        Schema::table('invoice_wise_payment_receives', function (Blueprint $table) {
            $table->bigInteger('dealerId')->nullable()->index();
            $table->string('voucherNumber')->nullable();
            $table->date('invoiceDate')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('invoice_wise_payment_receives', function (Blueprint $table) {
            $table->dropColumn('dealerId');
            $table->dropColumn('voucherNumber');
            $table->dropColumn('invoiceDate');
        });
    }
};
