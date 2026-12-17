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
            CREATE VIEW view_feed_bookings AS
            SELECT
                sb.id,
                sb.\"bookingId\",
                sb.\"dealerId\",
                d.\"tradeName\" AS dealerName,

                sb.\"saleCategoryId\",
                c.name AS saleCategoryName,

                sb.\"subCategoryId\",
                sc.\"subCategoryName\" AS subCategoryName,

                sb.\"childCategoryId\",
                cc.\"childCategoryName\" AS childCategoryName,

                sb.\"commissionId\",
                coms.\"commissionNo\" AS commissionNo,

                sb.\"bookingPointId\",
                bp.name AS bookingPointName,

                sb.\"bookingPerson\",
                bp_user.name AS bookingPersonName,

                sb.\"bookingType\",
                sb.\"isBookingMoney\",
                sb.\"discount\",
                sb.\"discountType\",
                sb.\"advanceAmount\",
                sb.\"totalAmount\",
                sb.\"bookingDate\",
                sb.\"invoiceDate\",
                sb.note,

                sb.\"crBy\",
                created_user.name AS createdByName,

                sb.\"appBy\",
                approved_user.name AS appByName,

                sb.status,
                sb.created_at,
                sb.updated_at,
                sb.deleted_at,

                sbd.id AS detailId,
                sbd.\"bookingId\" AS detailBookingId,
                sbd.\"productId\",
                p.\"productName\" AS productName,
                p.\"basePrice\",
                p.\"sizeOrWeight\",
                p.\"minStock\",
                p.\"shortName\",

                sbd.\"unitId\",
                u.name AS unitName,

                sbd.\"bookingQty\",
                sbd.\"bookingPrice\",
                sbd.\"noteDetails\" AS detailNote,

                sbd.created_at AS detailCreatedAt,
                sbd.updated_at AS detailUpdatedAt

            FROM feed_bookings sb

            LEFT JOIN feed_booking_details sbd
                ON sbd.\"bookingId\" = sb.id

            LEFT JOIN dealers d
                ON d.id = sb.\"dealerId\"

            LEFT JOIN categories c
                ON c.id = sb.\"saleCategoryId\"

            LEFT JOIN sub_categories sc
                ON sc.id = sb.\"subCategoryId\"

            LEFT JOIN child_categories cc
                ON cc.id = sb.\"childCategoryId\"

            LEFT JOIN commissions coms
               ON coms.id = sb.\"commissionId\"

            LEFT JOIN sectors bp
                ON bp.id = sb.\"bookingPointId\"

            LEFT JOIN users bp_user
                ON bp_user.id = sb.\"bookingPerson\"

            LEFT JOIN products p
                ON p.id = sbd.\"productId\"

            LEFT JOIN units u
                ON u.id = sbd.\"unitId\"

            LEFT JOIN users created_user
                ON created_user.id = sb.\"crBy\"

            LEFT JOIN users approved_user
                ON approved_user.id = sb.\"appBy\"
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_feed_bookings");
    }
};