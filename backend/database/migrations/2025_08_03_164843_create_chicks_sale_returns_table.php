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
        Schema::create('chicks_sale_returns', function (Blueprint $table) {
            $table->id();
            $table->string('saleReturnId')->nullable();
            $table->bigInteger('saleId')->nullable()->index();
            $table->bigInteger('dealerId')->nullable()->index();
            $table->bigInteger('bookingId')->nullable()->index();
            $table->bigInteger('cZoneId')->nullable();
            $table->bigInteger('salesPointId')->nullable()->index();
            $table->string('returnBy')->nullable(); //salesPersonName
            $table->date('returnDate')->nullable()->index();
            $table->date('invoiceDate')->nullable()->index();
            $table->string('returnType')->nullable();
            $table->string('reasonSummary')->nullable();
            $table->double('totalReturnQty')->nullable();
            $table->double('totalReturnAmount')->nullable();
            $table->double('detectionAmount')->nullable();
            $table->longText('remarks')->nullable();
            $table->bigInteger('crBy')->nullable();
            $table->bigInteger('appBy')->nullable();
            $table->string('status')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('chicks_sale_returns');
    }
};
