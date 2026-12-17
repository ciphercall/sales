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
        Schema::table('lb_stocks', function (Blueprint $table) {
            $table->decimal('pcsClosingBalance', 10, 2)->nullable();
            $table->double('lockPcsQty')->default(0)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lb_stocks', function (Blueprint $table) {
            $table->dropColumn('pcsClosingBalance');
            $table->dropColumn('lockPcsQty');
        });
    }
};
