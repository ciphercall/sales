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
            CREATE VIEW view_ep_ledgers AS
            SELECT
                el.id,
                el.\"sectorId\",
                s.name AS sectorName,

                el.\"productId\",
                p.\"productName\" AS productName,

                el.\"transactionId\",
                el.\"trType\",
                el.\"date\",
                el.qty,

                el.\"lockQty\",
                el.\"closingBalance\",

                el.remarks,
                el.\"appBy\",
                u.name AS approvedByName,

                el.status,
                el.created_at,
                el.updated_at,
                el.deleted_at

            FROM ep_ledgers el

            LEFT JOIN sectors s
                ON s.id = el.\"sectorId\"

            LEFT JOIN products p
                ON p.id = el.\"productId\"

            LEFT JOIN users u
                ON u.id = el.\"appBy\"
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_ep_ledgers");
    }
};