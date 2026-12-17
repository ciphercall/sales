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
            CREATE VIEW view_egg_stocks AS
            SELECT
                es.id,
                es.\"sectorId\",
                s.name AS sectorName,
                es.\"productId\",
                p.\"productName\" AS productName,
                es.\"closing\",
                es.\"lockQty\",
                es.\"trDate\",
                es.created_at,
                es.updated_at,
                es.deleted_at

            FROM egg_stocks es
            LEFT JOIN sectors s
                ON s.id = es.\"sectorId\"
            LEFT JOIN products p
                ON p.id = es.\"productId\"
        ");
    }
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_egg_stocks");
    }
};
