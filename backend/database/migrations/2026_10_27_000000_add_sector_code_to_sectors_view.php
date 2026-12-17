<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $columns = [
            'sectors.id',
            'sectors."companyId"',
            'companies."nameEn" AS companyName',
            'sectors.name',
            'sectors."isFarm"',
            'sectors."isSalesPoint"',
            'sectors."salesPointName"',
            'sectors.description',
            'sectors.status',
            'sectors.created_at',
            'sectors.updated_at',
        ];

        // These were added after the original view in the live schema, and are
        // missing from a fresh migrate. Guard every one so the view is valid in
        // both states.
        foreach ([
            'feedDepotCost',
            'chicksDepotCost',
            'sectorType',
            'inchargeName',
            'inchargePhone',
            'inchargeAddress',
            'sectorCode',
            'storeType',
        ] as $column) {
            if (Schema::hasColumn('sectors', $column)) {
                $columns[] = 'sectors."'.$column.'"';
            }
        }

        DB::statement('DROP VIEW IF EXISTS sectors_view');

        DB::statement("
            CREATE VIEW sectors_view AS
            SELECT
                ".implode(",\n                ", $columns)."
            FROM sectors
            LEFT JOIN companies ON companies.id = sectors.\"companyId\"
            WHERE sectors.deleted_at IS NULL
        ");
    }

    public function down(): void
    {
        DB::statement('DROP VIEW IF EXISTS sectors_view');
    }
};
