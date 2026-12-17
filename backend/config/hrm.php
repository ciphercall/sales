<?php

return [

    /*
    |--------------------------------------------------------------------------
    | HRM (source of truth for sectors)
    |--------------------------------------------------------------------------
    |
    | HRM exposes public master-data endpoints, an optional Bearer token can
    | be sent along with the request. Sectors are pulled from
    | /api/v1/getsectorlisturl and fall back to /api/v1/allsectors.
    |
    */

    'base_url' => env('HRM_BASE_URL', 'https://hrm.ciphercall.dev'),
    'token' => env('HRM_API_TOKEN', ''),
    'timeout' => (int) env('HRM_TIMEOUT', 60),
    // The daily sector pull is opt-in: an unreachable or unexpected HRM must
    // never rewrite the local sector master by accident.
    'sync_enabled' => env('HRM_SECTOR_SYNC_ENABLED', false),

];
