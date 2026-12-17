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
        Schema::create('transaction_images', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_id', 128)->nullable();
            $table->string('camera_no', 16)->nullable();

            // PostgreSQL: timestamp with time zone
            $table->timestampTz('captured_at')->nullable();

            $table->text('image_path')->nullable();
            $table->string('storage_backend', 32)->nullable();
            $table->string('content_type', 64)->nullable();

            $table->integer('size_bytes')->nullable();
            $table->string('checksum_sha256', 64)->nullable();
            $table->string('ingest_status', 32)->nullable();

            $table->json('extra_meta')->nullable();

            $table->bigInteger('weighing_id')->nullable();
            $table->bigInteger('sector_id')->nullable();
            $table->string('mode', 255)->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transaction_images');
    }
};
