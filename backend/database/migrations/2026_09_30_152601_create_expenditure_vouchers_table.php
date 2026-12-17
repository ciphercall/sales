
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenditure_vouchers', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('companyId')->index();
            $table->unsignedBigInteger('sectorId')->nullable()->index();

            $table->string('voucherNo', 50)->unique();
            $table->date('voucherDate')->index();

            $table->string('partyType', 50)->nullable();
            $table->unsignedBigInteger('partyId')->nullable();

            $table->string('invoiceNo', 100)->nullable();
            $table->date('invoiceDate')->nullable();

            $table->string('paymentType', 50)->nullable();

            $table->decimal('grossAmount', 18, 2)->default(0);
            $table->decimal('discountAmount', 18, 2)->default(0);
            $table->decimal('vatAmount', 18, 2)->default(0);
            $table->decimal('taxAmount', 18, 2)->default(0);
            $table->decimal('netAmount', 18, 2)->default(0);

            $table->text('purpose')->nullable();
            $table->text('remarks')->nullable();

            $table->string('status', 30)->default('draft')->index();

            $table->unsignedBigInteger('createdBy')->nullable();
            $table->unsignedBigInteger('approvedBy')->nullable();
            $table->timestamp('approvedAt')->nullable();

            $table->unsignedBigInteger('transactionId')->nullable()->index();

            $table->timestamps();

            $table->index(['companyId', 'voucherDate']);
            $table->index(['partyType', 'partyId']);
            $table->index(['companyId', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenditure_vouchers');
    }
};
