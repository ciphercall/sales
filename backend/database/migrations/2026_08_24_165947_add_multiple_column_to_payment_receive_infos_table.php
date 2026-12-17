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
        Schema::table('payment_receive_infos', function (Blueprint $table) {
            $table->string('tallySessionId')->after('paymentConcern')->nullable();
            $table->boolean('isTallyPosting')->default(false)->index()->after('tallySessionId');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payment_receive_infos', function (Blueprint $table) {
            $table->dropColumn('tallySessionId');
            $table->dropColumn('isTallyPosting');
        });
    }
};