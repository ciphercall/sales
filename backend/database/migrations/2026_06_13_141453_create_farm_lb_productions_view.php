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
            CREATE VIEW farm_lb_productions_view AS
            SELECT
                lbp.id,
                lbp.\"productionId\" AS lb_productionId,
                lbp.\"sectorId\",
                s.name AS sectorName,
                lbp.\"productId\",
                p.\"productName\" AS productName,
                lbp.\"categoryId\",
                c.\"name\" AS categoryName,
                lbp.\"batchNo\",
                lbp.\"productionDate\",
                lbp.\"expDate\",
                lbp.\"qty\",
                lbp.\"note\",
                lbp.\"crBy\",
                created_user.name AS createdByName,
                lbp.\"appBy\",
                approved_user.name AS appByName,
                lbp.created_at,
                lbp.updated_at,
                lbp.deleted_at,
                lbp.\"status\"

            FROM lb_farm_productions lbp
            LEFT JOIN sectors s ON s.id = lbp.\"sectorId\"
            LEFT JOIN products p ON p.id = lbp.\"productId\"
            LEFT JOIN categories c ON c.id = lbp.\"categoryId\"
            LEFT JOIN users created_user ON created_user.id = lbp.\"crBy\"
            LEFT JOIN users approved_user ON approved_user.id = lbp.\"appBy\"
        ");
    }
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS farm_lb_productions_view");
    }
};
