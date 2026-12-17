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
        Schema::table('account_ledger_name', function (Blueprint $table) {
            $table->decimal('chicksCurrentBalance', 15, 2)->default(0)->after('partyType');
            $table->decimal('othersPCurrentBalance', 15, 2)->default(0)->after('chicksCurrentBalance');

        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('account_ledger_name', function (Blueprint $table) {
            $table->dropColumn('chicksCurrentBalance');
            $table->dropColumn('othersPCurrentBalance');
        });
    }
};