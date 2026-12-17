<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement(
            'CREATE UNIQUE INDEX IF NOT EXISTS egg_sms_messages_mobile_hash_null_time_unique '
            . 'ON egg_sms_messages ("mobileNormalized", "messageHash") WHERE "timeMo" IS NULL'
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS egg_sms_messages_mobile_hash_null_time_unique');
    }
};
