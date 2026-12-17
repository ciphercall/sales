<?php

return [

    'finder' => [
        'base_url' => env('FINDER_API_BASE_URL', 'https://dev.findergpstracking.com/api/v3'),
        'token' => env('FINDER_API_TOKEN'),
    ],

    /*
    | SCM (supply chain) read-only vendor lookup used by the vendor ledgers.
    | Empty/blank disables the call: the vendor reports then fall back to the
    | local account_ledger_name rows.
    */
    'scm' => [
        'base_url' => env('SCM_BASE_URL', 'https://scm.ciphercall.dev'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme' => 'https',
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'mram' => [
        'api_key' => env('MRAM_API_KEY'),
        'sender_id' => env('MRAM_SENDER_ID'),
        'send_url' => env('MRAM_SEND_URL', 'https://msg.mram.com.bd/smsapi'),
        'reply_url' => env('MRAM_REPLY_URL', 'https://msg.mram.com.bd/miscapi'),
        'timeout' => (int) env('MRAM_TIMEOUT', 15),
        'dry_run' => (bool) env('MRAM_DRY_RUN', false),
    ],

];
