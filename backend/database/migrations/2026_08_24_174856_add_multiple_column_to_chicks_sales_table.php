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
        Schema::table('chicks_sales', function (Blueprint $table) {
            $table->string('tallySessionId')->after('deliveryAddress')->nullable();
            $table->boolean('isTallyPosting')->default(false)->index()->after('tallySessionId');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('chicks_sales', function (Blueprint $table) {
            $table->dropColumn('tallySessionId');
            $table->dropColumn('isTallyPosting');
        });
    }
};