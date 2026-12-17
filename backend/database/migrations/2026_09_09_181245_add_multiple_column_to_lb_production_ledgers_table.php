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
        Schema::table('lb_production_ledgers', function (Blueprint $table) {
            $table->string('pcsQty')->nullable();
            $table->double('lockPcsQty')->default(0);
            $table->double('pcsClosingBalance')->default(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lb_production_ledgers', function (Blueprint $table) {
            $table->dropColumn('pcsQty');
            $table->dropColumn('lockPcsQty');
            $table->dropColumn('pcsClosingBalance');
        });
    }
};
