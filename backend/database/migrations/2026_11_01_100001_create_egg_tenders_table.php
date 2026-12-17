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
        Schema::create('egg_tenders', function (Blueprint $table) {
            $table->id();
            $table->string('tenderCode', 20)->unique();
            $table->date('tenderDate');
            $table->bigInteger('categoryId')->index();
            $table->bigInteger('sectorId')->nullable()->index();
            $table->timestamp('bidStartAt')->nullable()->index();
            $table->timestamp('bidEndAt')->nullable()->index();
            $table->string('contactTimeFrom', 10)->nullable();
            $table->string('contactTimeTo', 10)->nullable();
            $table->string('replyTo', 20)->nullable();
            $table->string('status', 20)->default('draft');
            $table->boolean('finished')->default(false);
            $table->timestamp('closedAt')->nullable();
            $table->bigInteger('closedBy')->nullable();
            $table->text('smsBody')->nullable();
            $table->boolean('showUpcoming')->default(false);
            $table->bigInteger('addedBy')->nullable();
            $table->bigInteger('editedBy')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('egg_tenders');
    }
};
