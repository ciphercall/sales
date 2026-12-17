
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenditure_voucher_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('expenditureVoucherId')
                ->constrained('expenditure_vouchers')
                ->cascadeOnDelete();

            $table->unsignedBigInteger('ledgerId')->index();
            $table->text('description')->nullable();

            $table->decimal('qty', 18, 3)->default(1);
            $table->decimal('rate', 18, 4)->default(0);
            $table->decimal('amount', 18, 2)->default(0);

            $table->decimal('vatAmount', 18, 2)->default(0);
            $table->decimal('taxAmount', 18, 2)->default(0);
            $table->decimal('netAmount', 18, 2)->default(0);

            $table->unsignedBigInteger('departmentId')->nullable()->index();
            $table->unsignedBigInteger('costCenterId')->nullable()->index();

            $table->unsignedBigInteger('vehicleId')->nullable()->index();
            $table->unsignedBigInteger('farmId')->nullable()->index();
            $table->unsignedBigInteger('flockId')->nullable()->index();
            $table->unsignedBigInteger('employeeId')->nullable()->index();
            $table->unsignedBigInteger('projectId')->nullable()->index();

            $table->timestamps();

            $table->index([
                'expenditureVoucherId',
                'ledgerId'
            ], 'expense_voucher_ledger_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenditure_voucher_items');
    }
};
