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
            CREATE VIEW view_egg_transfers AS
            SELECT
                et.id,
                et.\"trId\",
                et.\"transferHead\",
                et.\"trType\",

                et.\"fromStore\",
                fs.name AS fromStoreName,

                et.\"toStore\",
                ts.name AS toStoreName,

                et.\"transportType\",
                et.\"driverName\",
                et.mobile,
                et.\"vehicleNo\",
                et.\"labourGroupId\",
                et.\"labourBill\",
                et.\"date\",
                et.\"loadBy\",

                et.note,
                et.\"crBy\",
                created_user.name AS createdByName,

                et.\"appBy\",
                approved_user.name AS appByName,

                et.status,
                et.created_at,
                et.updated_at,
                et.deleted_at,

                etd.id AS detailId,
                etd.\"transferId\",
                etd.\"productId\",
                p.\"productName\" AS productName,
                etd.qty,
                etd.\"transferFor\",
                etd.note AS detailNote,
                etd.created_at AS detailCreatedAt,
                etd.updated_at AS detailUpdatedAt

            FROM egg_transfers et

            LEFT JOIN egg_transfer_details etd
                ON etd.\"transferId\" = et.id

            LEFT JOIN products p
                ON p.id = etd.\"productId\"

            LEFT JOIN sectors fs
                ON fs.id = et.\"fromStore\"

            LEFT JOIN sectors ts
                ON ts.id = et.\"toStore\"

            LEFT JOIN users created_user
                ON created_user.id = et.\"crBy\"

            LEFT JOIN users approved_user
                ON approved_user.id = et.\"appBy\"
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_egg_transfers");

    }
};
