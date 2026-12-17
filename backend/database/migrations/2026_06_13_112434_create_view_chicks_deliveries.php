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
            CREATE VIEW view_chicks_deliveries AS
            SELECT
                di.id,

                di.\"dealerId\",
                d.\"tradeName\" AS dealerName,

                di.\"sectorId\",
                s.name AS sectorName,

                di.\"saleId\",

                di.\"routeId\",
                r.\"name\" AS routeName,

                di.\"driverId\",
                drv.\"employeeName\" AS driverName,

                di.\"helperId\",
                hlp.\"employeeName\" AS helperName,

                di.\"dOrderId\",

                di.\"vehicleId\",
                v.\"vehicleNo\" AS vehicleNo,

                di.\"outSideVehicleInfo\",
                di.\"distanceInfo\",
                di.\"invoiceDate\",
                di.\"deliveryDate\",

                di.\"isOurEmployee\",
                di.\"outDriverInfo\",
                di.\"isOutDriver\",

                di.\"receiverType\",
                di.\"recName\",
                di.\"recPhone\",
                di.\"dAddress\",

                di.\"hNote\",
                di.note,

                di.\"crBy\",
                created_user.name AS createdByName,

                di.\"appBy\",
                approved_user.name AS appByName,

                di.\"deliveryBy\",
                delivery_user.\"employeeName\" AS deliveryByName,

                di.status,
                di.created_at,
                di.updated_at,
                di.deleted_at,

                dd.id AS detailId,
                dd.\"deliveryId\",

                dd.\"pId\",
                p.\"productName\",
                p.\"shortName\",
                p.\"sizeOrWeight\",

                dd.\"invoiceName\",
                dd.\"batchNo\",
                dd.\"sQty\",
                dd.\"recQty\",
                dd.\"dQty\",
                dd.note AS detailNote,

                dd.created_at AS detailCreatedAt,
                dd.updated_at AS detailUpdatedAt

            FROM delivery_infos di

            LEFT JOIN delivery_details dd
                ON dd.\"deliveryId\" = di.id

            LEFT JOIN dealers d
                ON d.id = di.\"dealerId\"

            LEFT JOIN sectors s
                ON s.id = di.\"sectorId\"

            LEFT JOIN routes r
                ON r.id = di.\"routeId\"

            LEFT JOIN vehicles v
                ON v.id = di.\"vehicleId\"

            LEFT JOIN products p
                ON p.id = dd.\"pId\"

            LEFT JOIN sales_employees_flat drv
                ON drv.id = di.\"driverId\"

            LEFT JOIN sales_employees_flat hlp
                ON hlp.id = di.\"helperId\"

            LEFT JOIN sales_employees_flat delivery_user
                ON delivery_user.id = di.\"deliveryBy\"

            LEFT JOIN users created_user
                ON created_user.id = di.\"crBy\"

            LEFT JOIN users approved_user
                ON approved_user.id = di.\"appBy\"

            WHERE di.deleted_at IS NULL
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_chicks_deliveries");
    }
};
