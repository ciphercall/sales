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
            CREATE VIEW view_chicks_sales_summary AS
            SELECT
                cs.id AS id,
                cs.\"chicksId\" AS chicksId,
                cs.\"bookingId\",
                cs.\"dealerId\",
                d.\"tradeName\" AS dealerName,
                cs.\"salesPointId\",
                sp.name AS salesPointName,
                cs.\"saleType\",
                cs.\"salesPerson\",
                e.\"employeeName\" AS spName,
                cs.\"companyId\",
                com.\"nameEn\" AS companyName,
                cs.\"cZoneId\",
                cz.\"zoneName\" AS zoneName,
                cs.\"routeIds\"::json AS routeIds,
                cs.\"commissionId\",
                coms.\"commissionNo\" AS commissionNo,
                cs.\"saleCategoryId\",
                sc.name AS saleCategoryName,
                cs.\"isMultiDelivery\",
                cs.\"dueAmount\",
                cs.\"totalAmount\",
                cs.\"subTotal\",
                cs.\"discount\",
                cs.\"discountType\",
                cs.\"fDiscount\",
                cs.\"vat\",
                cs.\"invoiceDate\",
                cs.\"dueDate\",
                cs.\"pOverRideBy\",
                cs.\"transportCost\",
                cs.\"othersCost\"::json AS othersCost,
                cs.\"paymentStatus\",
                cs.\"paymentType\",
                cs.\"deliveryAddress\",
                cs.\"note\" AS order_note,
                cs.\"hNote\",
                cs.\"crBy\",
                created_user.name AS createdByName,
                cs.\"appBy\",
                approved_user.name AS appByName,
                cs.\"authBy\",
                authorized_user.name AS authByName,
                cs.\"status\",


                csd.id AS detail_id,
                csd.\"chicksId\" AS detail_chicksId,
                csd.\"categoryId\",
                c.name AS categoryName,
                csd.\"subCategoryId\",
                ssc.\"subCategoryName\" AS subCategoryName,
                csd.\"childCategoryId\",
                cc.\"childCategoryName\" AS childCategoryName,
                csd.\"pId\",
                p.\"productName\" AS productName,
                p.\"sizeOrWeight\",
                p.\"shortName\",
                p.\"minStock\",
                p.\"basePrice\",
                csd.\"settingId\"::json AS settingId,
                csd.\"invoiceName\",
                csd.\"saleQty\",
                csd.\"dQty\",
                csd.\"zonePrice\",
                csd.\"salePrice\",
                csd.\"batchNo\",
                csd.\"note\" AS detail_note,
                csd.\"created_at\" AS detail_created_at,
                csd.\"updated_at\" AS detail_updated_at

            FROM chicks_sales cs
            JOIN chicks_sale_details csd ON cs.id = csd.\"chicksId\"
            LEFT JOIN dealers d ON d.id = cs.\"dealerId\"::bigint
            LEFT JOIN sectors sp ON sp.id = cs.\"salesPointId\"::bigint
            LEFT JOIN sales_employees_flat e ON e.id = cs.\"salesPerson\"::bigint
            LEFT JOIN companies com ON com.id = cs.\"companyId\"::bigint
            LEFT JOIN commissions coms ON coms.id = cs.\"commissionId\"::bigint
            LEFT JOIN chicks_bookings b ON b.id = cs.\"bookingId\"::bigint
            LEFT JOIN chicks_zones cz ON cz.id = cs.\"cZoneId\"::bigint
            LEFT JOIN categories sc ON sc.id = cs.\"saleCategoryId\"::bigint
            LEFT JOIN categories c ON c.id = csd.\"categoryId\"::bigint
            LEFT JOIN sub_categories ssc ON ssc.id = csd.\"subCategoryId\"::bigint
            LEFT JOIN child_categories cc ON cc.id = csd.\"childCategoryId\"::bigint
            LEFT JOIN products p ON p.id = csd.\"pId\"::bigint
            LEFT JOIN users created_user ON created_user.id = cs.\"crBy\"::bigint
            LEFT JOIN users approved_user ON approved_user.id = cs.\"appBy\"::bigint
            LEFT JOIN users authorized_user ON authorized_user.id = cs.\"authBy\"::bigint
            WHERE cs.deleted_at IS NULL
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_chicks_sales_summary");
    }
};