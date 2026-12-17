<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddOfficeNumberToSalesEmployeesFlatTable extends Migration
{
    public function up()
    {
        Schema::table('sales_employees_flat', function (Blueprint $table) {
            $table->string('officeNumber')->nullable()->after('phone_number')->index();
        });
    }

    public function down()
    {
        Schema::table('sales_employees_flat', function (Blueprint $table) {
            $table->dropColumn('officeNumber');
        });
    }
}
