<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE VIEW farm_feed_productions_view AS
            SELECT
                fep.id,
                fep.\"productionId\" AS feed_productionId,
                fep.\"sectorId\",
                s.name AS sectorName,
                fep.\"productId\",
                p.\"productName\" AS productName,
                fep.\"categoryId\",
                c.\"name\" AS categoryName,
                fep.\"batchNo\",
                fep.\"productionDate\",
                fep.\"expDate\",
                fep.\"qty\",
                fep.\"note\",
                fep.\"crBy\",
                created_user.name AS createdByName,
                fep.\"appBy\",
                approved_user.name AS appByName,
                fep.created_at,
                fep.updated_at,
                fep.deleted_at,
                fep.\"status\"

            FROM feed_farm_productions fep
            LEFT JOIN sectors s ON s.id = fep.\"sectorId\"
            LEFT JOIN products p ON p.id = fep.\"productId\"
            LEFT JOIN categories c ON c.id = fep.\"categoryId\"
            LEFT JOIN users created_user ON created_user.id = fep.\"crBy\"
            LEFT JOIN users approved_user ON approved_user.id = fep.\"appBy\"
        ");
    }

    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS farm_feed_productions_view");
    }
};