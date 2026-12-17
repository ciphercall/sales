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
        Schema::create('drivers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('phone', 20);
            $table->string('isOurEmployee')->nullable();
            $table->bigInteger('employeeId')->nullable();
            $table->string('licenseNo', 50)->nullable();
            $table->date('licenseIssueDate')->nullable();
            $table->date('licenseExpiryDate')->nullable();
            $table->text('address')->nullable();
            $table->string('bloodGroup', 5)->nullable();
            $table->longText('remarks')->nullable();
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
        Schema::dropIfExists('drivers');
    }
};
