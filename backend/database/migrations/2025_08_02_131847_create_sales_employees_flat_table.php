<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateSalesEmployeesFlatTable extends Migration
{
    public function up()
    {
        Schema::create('sales_employees_flat', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('employeeId')->index();       // Index added
            $table->string('employeeName')->index();       // Index added
            $table->string('phone_number')->nullable();       // Index added
            $table->string('companyName');        // Index added
            $table->string('sectorName')->nullable()->index();  // Index added
            $table->string('departmentName')->nullable()->index(); // Index added
            $table->string('designationName')->nullable()->index(); // Index added
            $table->string('status')->nullable()->index(); // Index added
            $table->decimal('sGross', 10, 2)->nullable();
            $table->date('jDate')->nullable()->index();    // Index added
            $table->integer('tLeave')->nullable();


            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('sales_employees_flat');
    }
}
