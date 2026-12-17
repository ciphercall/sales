
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suspense_settlement_details', function (Blueprint $t) {

            $t->bigIncrements('id');

            // Settlement Header
            $t->foreignId('settlement_id')
                ->constrained('suspense_settlements')
                ->cascadeOnDelete();

            // Source Details
            // suspense_issue, sales_expense, cash_return,
            // employee_payment, adjustment
            $t->string('source_type', 100)->nullable();
            $t->unsignedBigInteger('source_id')->nullable();

            // Amount
            $t->decimal('amount', 15, 2)->default(0);

            // Remarks
            $t->text('note')->nullable();

            // Timestamps
            $t->timestamps();

            // Indexes
            $t->index(
                ['source_type', 'source_id'],
                'settlement_detail_source_idx'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suspense_settlement_details');
    }
};
