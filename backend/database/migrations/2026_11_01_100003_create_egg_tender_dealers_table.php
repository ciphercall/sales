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
        Schema::create('egg_tender_dealers', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('tenderId')->index();
            $table->bigInteger('dealerId')->index();
            $table->string('smsStatus', 20)->default('pending');
            $table->timestamp('notifiedAt')->nullable();
            $table->timestamps();

            $table->unique(['tenderId', 'dealerId']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('egg_tender_dealers');
    }
};
