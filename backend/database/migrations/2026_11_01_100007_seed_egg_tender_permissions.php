<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $permissions = [
        'eggTender.create',
        'eggTender.read',
        'eggTender.update',
        'eggTender.delete',
        'eggTender.print',
        'eggTender.sendSms',
        'eggTender.status',
        'eggTender.selectPrice',
        'eggBid.read',
        'eggBid.update',
        'eggBid.delete',
        'eggBid.sale',
        'eggBid.print',
        'eggMessage.read',
        'eggMessage.fetch',
        'eggMessage.resolve',
        'eggMessage.print',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $now = now();

        foreach ($this->permissions as $name) {
            $exists = DB::table('permissions')->where('name', $name)->exists();

            if ($exists) {
                continue;
            }

            DB::table('permissions')->insert([
                'name' => $name,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('permissions')->whereIn('name', $this->permissions)->delete();
    }
};
