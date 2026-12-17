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
        Schema::table('expenditure_vouchers', function (Blueprint $table) {
            $table->foreignId('settlement_id')
                ->nullable()
                ->after('transactionId')
                ->constrained('suspense_settlements')
                ->restrictOnDelete();
        });
    }
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('expenditure_vouchers', function (Blueprint $table) {
            $table->dropConstrainedForeignId('settlement_id');
        });
    }
};
