
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('lb_orders', 'isOutSidePosting')) {
            Schema::table('lb_orders', function (Blueprint $table) {
                $table->boolean('isOutSidePosting')
                    ->default(false);
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('lb_orders', 'isOutSidePosting')) {
            Schema::table('lb_orders', function (Blueprint $table) {
                $table->dropColumn('isOutSidePosting');
            });
        }
    }
};
