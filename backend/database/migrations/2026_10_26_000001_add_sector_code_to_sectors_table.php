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
        Schema::table('sectors', function (Blueprint $table) {
            $table->integer('sectorCode')->after('id')->nullable()->unique();
            $table->index('sectorCode');
            $table->timestamp('synced_at')->nullable();
            $table->string('source', 32)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('sectors', function (Blueprint $table) {
            $table->dropUnique(['sectorCode']);
            $table->dropIndex(['sectorCode']);
            $table->dropColumn(['sectorCode', 'synced_at', 'source']);
        });
    }
};
