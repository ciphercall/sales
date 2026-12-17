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
        Schema::table('feed_production_ledgers', function (Blueprint $table) {
            $table->bigInteger('categoryId')->after('remarks')->nullable()->index();
            $table->bigInteger('subCategoryId')->after('categoryId')->nullable()->index();
            $table->bigInteger('childCategoryId')->after('subCategoryId')->nullable()->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('feed_production_ledgers', function (Blueprint $table) {
            $table->dropColumn('categoryId');
            $table->dropColumn('subCategoryId');
            $table->dropColumn('childCategoryId');
        });
    }
};