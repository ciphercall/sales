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
        Schema::table('feed_order_details', function (Blueprint $table) {
            $table->bigInteger('weightScaleId')->after('unitBatchNo')->nullable()->index();
            $table->decimal('scaleWeight', 15, 2)->default(0)->after('weightScaleId')->nullable();
            $table->string('pcsQty')->after('scaleWeight')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('feed_order_details', function (Blueprint $table) {
            $table->dropColumn('weightScaleId');
            $table->dropColumn('scaleWeight');
            $table->dropColumn('pcsQty');
        });
    }
};
