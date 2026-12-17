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
            CREATE VIEW view_feed_stock_adjustments AS
            SELECT
                esa.id,
                esa.\"adjId\",
                esa.\"sectorId\",
                s.name AS sectorName,
                esa.\"productId\",
                p.\"productName\" AS productName,
                esa.\"date\",
                esa.\"initialQty\",
                esa.\"adjQty\",
                esa.\"finalQty\",
                esa.\"adjType\",
                esa.\"adjCategory\",
                esa.note,
                esa.\"crBy\",
                created_user.name AS createdByName,
                esa.\"appBy\",
                approved_user.name AS appByName,
                esa.status,
                esa.created_at,
                esa.updated_at,
                esa.deleted_at

            FROM feed_stock_adjustments esa
            LEFT JOIN sectors s
                ON s.id = esa.\"sectorId\"
            LEFT JOIN products p
                ON p.id = esa.\"productId\"
            LEFT JOIN users created_user
                ON created_user.id = esa.\"crBy\"
            LEFT JOIN users approved_user
                ON approved_user.id = esa.\"appBy\"
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_feed_stock_adjustments");
    }
};
