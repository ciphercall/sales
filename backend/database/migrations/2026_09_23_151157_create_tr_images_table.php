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
        Schema::create('tr_images', function (Blueprint $table) {
            $table->id();

            $table->string('trType', 100)->nullable()->index();
            $table->unsignedBigInteger('trId')->nullable()->index();

            $table->string('trfId')
                ->nullable()
                ->index();

            $table->string('image')->nullable();

            $table->uuid('imageId')
                ->unique();

            $table->string('imagePath')
                ->nullable();

            $table->date('date')
                ->nullable()
                ->index();

            $table->unsignedBigInteger('crBy')
                ->nullable()
                ->index();

            $table->unsignedBigInteger('appBy')
                ->nullable()
                ->index();

            $table->string('status', 50)
                ->default('pending')
                ->index();

            $table->timestamps();

            $table->index(
                ['trType', 'trId'],
                'tr_images_type_id_index'
            );

            $table->index(
                ['trType', 'trId', 'trfId'],
                'tr_images_transaction_index'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tr_images');
    }
};