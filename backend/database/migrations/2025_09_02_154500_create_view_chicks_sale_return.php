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
        CREATE VIEW view_chicks_sale_return AS
        SELECT
            csr.\"id\" AS return_id,
            csr.\"saleReturnId\",
            csr.\"saleId\",

            cs.\"chicksId\" AS chicks_order_code,
            cs.\"salesPointId\",
            sp.\"name\" AS salesPointName,
            cs.\"commissionId\",
            coms.\"commissionNo\" AS commissionNo,
            cs.\"salesPerson\",
            sef.\"employeeName\" AS salesPersonName,
            cs.\"totalAmount\",
            cs.\"dueAmount\",
            cs.\"transportCost\",
            cs.\"paymentStatus\",

            csr.\"dealerId\",
            d.\"tradeName\" AS dealerName,
            csr.\"bookingId\",
            b.\"cBookingId\" AS chicks_booking_code,
            csr.\"cZoneId\",
            cz.\"zoneName\" AS cZoneName,
            csr.\"returnBy\",
            sef2.\"employeeName\" AS returnByName,
            csr.\"returnDate\",
            csr.\"invoiceDate\",
            csr.\"returnType\",
            csr.\"reasonSummary\",
            csr.\"totalReturnQty\",
            csr.\"totalReturnAmount\",
            csr.\"detectionAmount\",
            csr.\"remarks\" AS returnRemarks,
            csr.\"crBy\",
            created_user.name AS createdByName,
            csr.\"appBy\",
            approved_user.name AS appByName,
            csr.\"status\",

            csrd.\"productId\",
            p.\"productName\",
            p.\"basePrice\",
            p.\"sizeOrWeight\",
            p.\"shortName\",
            csrd.\"unitId\",
            u.\"name\" AS unitName,
            csrd.\"batchNo\",
            csrd.\"salePrice\",
            csrd.\"sQty\",
            csrd.\"rQty\",
            csrd.\"unitPrice\",
            csrd.\"remarks\" AS detailRemarks,

            csr.\"created_at\",
            csr.\"updated_at\"

        FROM \"chicks_sale_returns\" csr
        LEFT JOIN \"chicks_sale_return_details\" csrd
               ON csrd.\"saleReturnId\" = csr.\"id\"::bigint
        LEFT JOIN \"products\" p
               ON p.\"id\" = csrd.\"productId\"::bigint
        LEFT JOIN \"units\" u
               ON u.\"id\" = csrd.\"unitId\"::bigint
        LEFT JOIN \"dealers\" d
               ON d.\"id\" = csr.\"dealerId\"::bigint
        LEFT JOIN \"chicks_zones\" cz
               ON cz.\"id\" = csr.\"cZoneId\"::bigint
        LEFT JOIN \"chicks_sales\" cs
               ON cs.\"id\" = csr.\"saleId\"::bigint
        LEFT JOIN \"chicks_bookings\" b
               ON b.\"id\" = csr.\"bookingId\"::bigint
        LEFT JOIN \"sectors\" sp
               ON sp.\"id\" = cs.\"salesPointId\"::bigint
        LEFT JOIN \"commissions\" coms
               ON coms.\"id\" = cs.\"commissionId\"::bigint
        LEFT JOIN \"sales_employees_flat\" sef
               ON sef.\"id\" = cs.\"salesPerson\"::bigint
        LEFT JOIN \"sales_employees_flat\" sef2
               ON sef2.\"id\" = csr.\"returnBy\"::bigint
        LEFT JOIN users created_user ON created_user.id = csr.\"crBy\"::bigint
        LEFT JOIN users approved_user ON approved_user.id = csr.\"appBy\"::bigint
        WHERE csr.deleted_at IS NULL
    ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP VIEW IF EXISTS view_chicks_sale_return');
    }
};