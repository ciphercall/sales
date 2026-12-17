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
            CREATE VIEW view_feed_receives AS
            SELECT
                er.id,
                er.\"recId\",
                er.\"transferId\",
                er.\"transferFrom\",
                er.\"recHead\",
                er.\"recStore\",
                er.\"chalanNo\",
                er.\"date\",

                er.\"unLoadBy\",
                li.\"labourName\" AS labourName,

                er.\"labourGroupId\",
                er.\"labourBill\",
                er.\"isLabourBill\",
                er.remarks,
                er.\"crBy\",
                created_user.name AS createdByName,

                er.\"appBy\",
                approved_user.name AS appByName,

                er.status,
                er.created_at,
                er.updated_at,
                er.deleted_at,

                erd.id AS detailId,
                erd.\"receiveId\",
                erd.\"productId\",
                p.\"productName\" AS productName,
                erd.\"trQty\",
                erd.\"rQty\",
                erd.\"deviationQty\",
                erd.\"batchNo\",
                erd.note AS detailNote,
                erd.created_at AS detailCreatedAt,
                erd.updated_at AS detailUpdatedAt

            FROM feed_receives er

            LEFT JOIN feed_receive_details erd
                ON erd.\"receiveId\" = er.id

            LEFT JOIN products p
                ON p.id = erd.\"productId\"

            LEFT JOIN labour_infos li
                ON li.id = er.\"unLoadBy\"

            LEFT JOIN users created_user
                ON created_user.id = er.\"crBy\"

            LEFT JOIN users approved_user
               ON approved_user.id = er.\"appBy\"
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_feed_receives");
    }
};
