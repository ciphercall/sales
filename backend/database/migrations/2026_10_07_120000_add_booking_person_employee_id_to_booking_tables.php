<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The HRM employee id of the officer who posted a booking.
 *
 * Mobile bookings used to require a Sales account, so `bookingPerson` could
 * always hold a Sales id — `users.id` for feed, `sales_employees_flat.id` for
 * chicks. Officers without a sales account can now post too: their HRM
 * `employees.id` is kept here and the API resolves `bookingPerson` from it
 * whenever a matching Sales row exists.
 */
class AddBookingPersonEmployeeIdToBookingTables extends Migration
{
    public function up()
    {
        Schema::table('feed_bookings', function (Blueprint $table) {
            $table->bigInteger('bookingPersonEmployeeId')->nullable()->index()->after('bookingPerson');
        });

        Schema::table('chicks_bookings', function (Blueprint $table) {
            $table->bigInteger('bookingPersonEmployeeId')->nullable()->index()->after('bookingPerson');
        });
    }

    public function down()
    {
        Schema::table('feed_bookings', function (Blueprint $table) {
            $table->dropColumn('bookingPersonEmployeeId');
        });

        Schema::table('chicks_bookings', function (Blueprint $table) {
            $table->dropColumn('bookingPersonEmployeeId');
        });
    }
}
