<?php

return [

    'key' => 'egg',
    // Label embedded in the outgoing tender SMS (e.g. "04/08/2024 (Demo Egg) ...").
    'label' => env('EGG_TENDER_LABEL', 'Demo Egg'),
    'category_name' => env('EGG_TENDER_CATEGORY_NAME', 'Egg'),
    'dealer_group' => env('EGG_TENDER_DEALER_GROUP', 'Egg'),
    'tender_prefix' => env('EGG_TENDER_PREFIX', 'T'),
    'reply_to' => env('EGG_TENDER_REPLY_TO', ''),

    'parser' => [
        'driver' => env('EGG_BID_PARSER_DRIVER', 'rules'),
        'min_confidence' => (int) env('EGG_BID_PARSER_MIN_CONFIDENCE', 60),
        'lookback_days' => (int) env('EGG_BID_PARSER_LOOKBACK_DAYS', 7),
    ],

    'scheduler' => [
        // Inbound reply polling is opt-in: with no MRAM credentials the poller
        // only produces errors, so the schedule is skipped unless enabled.
        'fetch_enabled' => (bool) env('EGG_SMS_FETCH_ENABLED', false),
    ],

];
