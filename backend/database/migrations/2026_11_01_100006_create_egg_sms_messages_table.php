<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('egg_sms_messages', function (Blueprint $table) {
            $table->id();
            $table->string('mobile', 20)->nullable();
            $table->string('mobileNormalized', 20)->nullable()->index();
            $table->text('message');
            $table->string('messageHash', 32)->nullable();
            $table->string('replyNumber', 30)->nullable();
            $table->timestamp('timeMo')->nullable()->index();
            $table->decimal('price', 20, 2)->nullable();
            $table->decimal('qty', 20, 2)->nullable();
            $table->bigInteger('tenderId')->nullable()->index();
            $table->bigInteger('tenderItemId')->nullable()->index();
            $table->bigInteger('dealerId')->nullable()->index();
            $table->string('parseStatus', 20)->default('unparsed');
            $table->text('parseNotes')->nullable();
            $table->smallInteger('parseConfidence')->nullable();
            $table->bigInteger('bidId')->nullable();
            $table->bigInteger('reviewedBy')->nullable();
            $table->timestamp('reviewedAt')->nullable();
            $table->timestamps();

            $table->unique(['mobileNormalized', 'timeMo', 'messageHash']);
        });

        // Postgres treats NULLs as distinct in a normal unique index, so a gateway
        // row without a timestamp would be re-ingested on every poll.
        DB::statement(
            'CREATE UNIQUE INDEX egg_sms_messages_mobile_hash_null_time_unique '
            . 'ON egg_sms_messages ("mobileNormalized", "messageHash") WHERE "timeMo" IS NULL'
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('egg_sms_messages');
    }
};
