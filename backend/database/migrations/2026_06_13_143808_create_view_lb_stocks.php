<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement("
            CREATE VIEW view_lb_stocks AS
            SELECT
                ls.id AS lb_stock_id,
                ls.\"sectorId\",
                s.name AS sectorName,
                ls.\"productId\",
                p.\"productName\" AS productName,
                c.id AS categoryId,
                c.name AS categoryName,
                sc.id AS subCategoryId,
                sc.\"subCategoryName\" AS subCategoryName,
                cc.id AS childCategoryId,
                cc.\"childCategoryName\" AS childCategoryName,
                ls.closing,
                ls.\"lockQty\",
                ls.\"trDate\",
                ls.created_at,
                ls.updated_at
            FROM lb_stocks ls
            LEFT JOIN sectors s ON ls.\"sectorId\" = s.id
            LEFT JOIN products p ON ls.\"productId\" = p.id
            LEFT JOIN categories c ON p.\"categoryId\" = c.id
            LEFT JOIN sub_categories sc ON p.\"subCategoryId\" = sc.id
            LEFT JOIN child_categories cc ON p.\"childCategoryId\" = cc.id
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP VIEW IF EXISTS view_lb_stocks');
    }
};