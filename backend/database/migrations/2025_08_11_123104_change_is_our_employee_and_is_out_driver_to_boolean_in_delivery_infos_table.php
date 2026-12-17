<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;

use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement('ALTER TABLE delivery_infos ALTER COLUMN "isOurEmployee" TYPE boolean USING ("isOurEmployee"::boolean)');
        DB::statement('ALTER TABLE delivery_infos ALTER COLUMN "isOutDriver" TYPE boolean USING ("isOutDriver"::boolean)');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE delivery_infos ALTER COLUMN "isOurEmployee" TYPE varchar USING ("isOurEmployee"::varchar)');
        DB::statement('ALTER TABLE delivery_infos ALTER COLUMN "isOutDriver" TYPE varchar USING ("isOutDriver"::varchar)');
    }
};
