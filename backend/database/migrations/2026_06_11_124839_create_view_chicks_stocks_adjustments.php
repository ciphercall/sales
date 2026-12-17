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
            CREATE VIEW view_chicks_stocks_adjustments AS
            SELECT
            csa.id,
            csa.\"adjId\",

            csa.\"sectorId\",
            s.name AS sectorName,

            csa.\"productId\",
            p.\"productName\",
            p.\"shortName\",
            p.\"sizeOrWeight\",

            csa.\"chartOfHeadId\",
            coh.\"name\" AS chartOfHeadName,

            csa.\"settingId\",

            csa.\"salesPerson\",
            sef.\"employeeName\" AS salesPersonName,

            csa.\"date\",
            csa.\"initialQty\",
            csa.\"adjQty\",
            csa.\"finalQty\",
            csa.price,
            csa.\"lossAmount\",
            csa.\"totalLossAmount\",

            csa.\"adjType\",
            csa.\"adjCategory\",

            csa.\"referenceId\",
            csa.\"referenceType\",

            csa.\"batchNo\",
            csa.image,
            csa.note,

            csa.\"crBy\",
            created_user.name AS createdByName,

            csa.\"appBy\",
            approved_user.name AS appByName,

            csa.status,
            csa.created_at,
            csa.updated_at,
            csa.deleted_at

        FROM chicks_stock_adjustments csa

        LEFT JOIN sectors s
            ON s.id = csa.\"sectorId\"

        LEFT JOIN products p
            ON p.id = csa.\"productId\"

        LEFT JOIN account_ledger_name coh
            ON coh.id = csa.\"chartOfHeadId\"

        LEFT JOIN sales_employees_flat sef
            ON sef.id = csa.\"salesPerson\"::bigint

        LEFT JOIN users created_user
            ON created_user.id = csa.\"crBy\"

        LEFT JOIN users approved_user
            ON approved_user.id = csa.\"appBy\"

        WHERE csa.deleted_at IS NULL
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_chicks_stocks_adjustments");
    }
};