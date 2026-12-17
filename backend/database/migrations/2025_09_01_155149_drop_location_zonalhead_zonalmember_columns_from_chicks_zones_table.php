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

        Schema::table('chicks_zones', function (Blueprint $table) {
            if (Schema::hasColumn('chicks_zones', 'location')) {
                $table->dropColumn('location');
            }
            if (Schema::hasColumn('chicks_zones', 'zonalHead')) {
                $table->dropColumn('zonalHead');
            }
            if (Schema::hasColumn('chicks_zones', 'zonalMember')) {
                $table->dropColumn('zonalMember');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('chicks_zones', function (Blueprint $table) {
            $table->bigInteger('location')->nullable();
            $table->string('zonalHead')->nullable();
            $table->string('zonalMember')->nullable();
        });
    }
};
