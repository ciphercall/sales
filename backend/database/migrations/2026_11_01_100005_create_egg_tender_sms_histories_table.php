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
        Schema::create('egg_tender_sms_histories', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('tenderId')->index();
            $table->bigInteger('dealerId')->nullable()->index();
            $table->string('smsToMobile', 20)->nullable();
            $table->text('message');
            $table->string('status', 20)->default('sent');
            $table->text('gatewayResponse')->nullable();
            $table->bigInteger('sentBy')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('egg_tender_sms_histories');
    }
};
