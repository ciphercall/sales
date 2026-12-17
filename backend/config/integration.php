<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Machine-to-machine access for the attendance mobile app
    |--------------------------------------------------------------------------
    |
    | The attendance app never holds a sales user account. It authenticates
    | against HRM (`hrm-backend`), which derives the caller's sales scope and then
    | calls the `/api/integration/*` endpoints below with this shared token.
    |
    | Set the same value on HRM as `SALES_INTEGRATION_TOKEN`. Leaving it empty
    | disables the whole integration surface: every request answers 401 rather
    | than falling back to an unauthenticated route.
    |
    */

    'service_token' => env('SALES_INTEGRATION_TOKEN'),

    /*
    | Sector identity between HRM and sales is `sectors.sectorCode` (see
    | docs/SECTOR_SYNC_FROM_HRM.md). HRM sends sector codes, never its own ids,
    | and this application resolves them to its own `sectors.id` values.
    */
    'sector_code_column' => 'sectorCode',

    'timeout' => (int) env('SALES_INTEGRATION_TIMEOUT', 30),

];
