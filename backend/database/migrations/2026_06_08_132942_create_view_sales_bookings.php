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
            CREATE VIEW view_sales_bookings AS
            SELECT
                sb.id,
                sb.\"bookingId\",
                sb.\"dealerId\",
                d.\"tradeName\" AS dealerName,

                sb.\"saleCategoryId\",
                sc.name AS saleCategoryName,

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

            FROM sales_bookings sb

            LEFT JOIN sales_booking_details sbd
                ON sbd.\"bookingId\" = sb.id

            LEFT JOIN dealers d
                ON d.id = sb.\"dealerId\"

            LEFT JOIN categories sc
                ON sc.id = sb.\"saleCategoryId\"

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
        DB::statement("DROP VIEW IF EXISTS view_sales_bookings");

    }
};
