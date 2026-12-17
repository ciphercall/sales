<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
        CREATE OR REPLACE VIEW farm_chicks_productions_view AS
        SELECT
            cp.id,
            cp.\"productionId\" AS chicks_ProductionId,
            cp.\"hatcheryId\",
            cp.\"settingId\" AS settingId,
            cp.\"eggSource\",
            cp.\"settingDate\",
            cp.\"hatchDate\",
            cp.\"breedId\" AS breedId,
            cp.\"flockId\",
            f.\"flockName\" AS flockName,
            cp.\"color\",
            cp.\"totalEggSetting\",
            cp.\"note\" AS cpNote,
            cp.\"crBy\",
            cu.name AS createdByName,
            cp.\"appBy\",
            au.name AS approvedByName,
            cp.\"status\",
            cp.\"deleted_at\",
            cp.\"created_at\",
            cp.\"updated_at\",
            cp.\"hatcheryName\",
            cp.\"settingNo\",
            cp.\"flockNo\",
            cp.\"breedName\",

            cpd.id AS detailId,
            cpd.\"pId\",
            cpd.\"productId\",
            p.\"productName\" AS productName,
            cpd.\"settingId\" AS detailSettingId,
            cpd.\"breedId\" AS detailBreedId,
            cpd.\"chicksType\",
            cpd.\"batchNo\",
            cpd.\"grade\",
            cpd.\"approxQty\",
            cpd.\"finalQty\",
            cpd.\"deleted_at\" AS detailDeletedAt,
            cpd.\"created_at\" AS detailCreatedAt,
            cpd.\"updated_at\" AS detailUpdatedAt

        FROM chicks_productions cp

        LEFT JOIN chicks_production_details cpd
            ON cp.id = cpd.\"pId\"

        LEFT JOIN flocks f
            ON f.id = cp.\"flockId\"

        LEFT JOIN products p
            ON p.id = cpd.\"productId\"

        LEFT JOIN users cu
            ON cu.id = cp.\"crBy\"

        LEFT JOIN users au
            ON au.id = cp.\"appBy\"
        ");
    }


    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS farm_chicks_productions_view");
    }
};