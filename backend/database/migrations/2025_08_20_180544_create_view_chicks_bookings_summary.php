<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
{
    DB::statement("
        CREATE VIEW view_chicks_bookings_summary AS
        SELECT
            cb.id AS id,
            cb.\"cBookingId\" AS cBookingId,
            cb.\"dealerId\",
            d.\"tradeName\" AS dealerName,
            cb.\"categoryId\",
            c.\"name\" AS categoryName,
            cb.\"subCategoryId\",
            sc.\"subCategoryName\" AS subCategoryName,
            cb.\"childCategoryId\",
            cc.\"childCategoryName\" AS childCategoryName,
            cb.\"commissionId\",
            com.\"commissionNo\" AS commissionNo,
            cb.\"bookingPointId\",
            sp.\"name\" AS bookingPointName,
            cb.\"chicksPriceId\",
            cb.\"cZoneId\",
            cz.\"zoneName\" AS zoneName,
            cb.\"bookingPerson\",
            cb.\"bookingType\",
            cb.\"isBookingMoney\",
            cb.\"isMultiDelivery\",
            cb.\"deliveryDetails\",
            cb.\"discount\",
            cb.\"discountType\",
            cb.\"advanceAmount\",
            cb.\"totalAmount\",
            cb.\"bookingDate\",
            cb.\"invoiceDate\",
            cb.\"note\" AS note,
            cb.\"crBy\",
            created_user.\"name\" AS createdByName,
            cb.\"appBy\",
            approved_user.\"name\" AS appByName,
            cb.\"status\",

            cbd.id AS detail_id,
            cbd.\"cbId\" AS cbId,
            cbd.\"pId\" AS productId,
            p.\"productName\" AS productName,
            p.\"sizeOrWeight\",
            p.\"shortName\",
            p.\"basePrice\",
            cbd.\"cdPriceId\",
            cbd.\"unitId\",
            u.\"name\" AS unitName,
            cbd.\"settingId\"::json AS settingId,
            cbd.\"flockId\"::json AS flockId,
            cbd.\"bQty\",
            cbd.\"salePrice\",
            cbd.\"mrp\",
            cbd.\"note\" AS detail_note


        FROM chicks_bookings cb
        JOIN chicks_booking_details cbd ON cb.id = cbd.\"cbId\"
        LEFT JOIN dealers d ON d.id = cb.\"dealerId\"::bigint
        LEFT JOIN categories c ON c.id = cb.\"categoryId\"::bigint
        LEFT JOIN sub_categories sc ON sc.id = cb.\"subCategoryId\"::bigint
        LEFT JOIN child_categories cc ON cc.id = cb.\"childCategoryId\"::bigint
        LEFT JOIN commissions com ON com.id = cb.\"commissionId\"::bigint
        LEFT JOIN sectors sp ON sp.id = cb.\"bookingPointId\"::bigint
        LEFT JOIN chicks_zones cz ON cz.id = cb.\"cZoneId\"::bigint
        LEFT JOIN chicks_prices cp ON cp.id = cb.\"chicksPriceId\"::bigint
        LEFT JOIN users created_user ON created_user.id = cb.\"crBy\"::bigint
        LEFT JOIN users approved_user ON approved_user.id = cb.\"appBy\"::bigint
        LEFT JOIN products p ON p.id = cbd.\"pId\"::bigint
        LEFT JOIN units u ON u.id = cbd.\"unitId\"::bigint
    ");
}

public function down(): void
{
    DB::statement('DROP VIEW IF EXISTS view_chicks_bookings_summary');
}

};
