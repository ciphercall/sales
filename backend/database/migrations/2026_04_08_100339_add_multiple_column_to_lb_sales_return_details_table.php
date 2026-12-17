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
        Schema::table('lb_sales_return_details', function (Blueprint $table) {
            $table->string('pcsQty')->after('rQty')->nullable();
            $table->string('rPcsQty')->after('pcsQty')->nullable();
            $table->bigInteger('weightScaleId')->after('rPcsQty')->nullable()->index();
            $table->decimal('scaleWeight', 15, 2)->default(0)->after('weightScaleId')->nullable();

        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lb_sales_return_details', function (Blueprint $table) {
            $table->dropColumn('pcsQty');
            $table->dropColumn('rPcsQty');
            $table->dropColumn('weightScaleId');
            $table->dropColumn('scaleWeight');
        });
    }
};