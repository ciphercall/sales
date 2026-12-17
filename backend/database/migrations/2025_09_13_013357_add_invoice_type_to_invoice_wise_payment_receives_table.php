<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('invoice_wise_payment_receives', function (Blueprint $table) {
            $table->bigInteger('invoiceType')
                  ->nullable()
                  ->after('note');

            $table->index('invoiceType');
        });
    }

    public function down(): void
    {
        Schema::table('invoice_wise_payment_receives', function (Blueprint $table) {
            $table->dropIndex(['invoiceType']);
            $table->dropColumn('invoiceType');
        });
    }
};
