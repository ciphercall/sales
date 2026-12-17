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
        CREATE VIEW view_payment_payable_infos AS
        SELECT
            ppi.id,
            ppi.\"voucherNo\",
            ppi.\"companyId\",
            c.\"nameEn\" AS companyName,
            ppi.\"paidType\",
            ppi.\"chartOfHeadId\",
            coa.\"tradeName\" AS chartOfHeadName,
            ppi.amount,
            ppi.\"paidDate\",
            ppi.\"paymentType\",
            bank.\"bankName\" AS bankName,
            bank.\"shortName\" AS shortName,
            ppi.\"paymentMode\",
            ppi.\"paymentFor\",
            pt.name AS paymentForName,
            ppi.\"invoiceType\",
            ppi.\"checkNo\",
            ppi.\"checkDate\",
            ppi.\"trxId\",
            ppi.ref,
            ppi.status,
            ppi.\"createdBy\",
            created_user.name AS createdByName,
            ppi.\"modifiedBy\",
            ppi.\"deletedBy\",
            ppi.note,
            ppi.\"appBy\",
            approved_user.name AS appByName,
            ppi.created_at,
            ppi.updated_at,
            ppi.deleted_at
        FROM payment_payable_infos ppi
        LEFT JOIN companies c ON c.id = ppi.\"companyId\"
        LEFT JOIN dealers coa ON coa.id = ppi.\"chartOfHeadId\"
        LEFT JOIN users created_user ON created_user.id = ppi.\"createdBy\"
        LEFT JOIN users approved_user ON approved_user.id = ppi.\"appBy\"
        LEFT JOIN bank_lists bank ON bank.id = ppi.\"paymentType\"
        LEFT JOIN payment_types pt ON pt.id = ppi.\"paymentFor\"
    ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_payment_payable_infos");
    }
};