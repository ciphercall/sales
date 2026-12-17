<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class MramSmsService
{
    public function normalizeBdMobile(?string $mobile): ?string
    {
        $digits = preg_replace('/\D+/', '', (string) $mobile);

        if ($digits === '') {
            return null;
        }

        if (strlen($digits) === 10 && $digits[0] === '1') {
            $digits = '0' . $digits;
        }

        if (str_starts_with($digits, '880')) {
            $digits = substr($digits, 3);
        }

        if (str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }

        if (strlen($digits) !== 10 || $digits[0] !== '1') {
            return null;
        }

        return '880' . $digits;
    }

    public function send(string $to, string $message): array
    {
        $normalized = $this->normalizeBdMobile($to);

        if ($normalized === null) {
            return ['ok' => false, 'status' => null, 'body' => null, 'error' => 'invalid_mobile'];
        }

        if ((bool) config('services.mram.dry_run', false)) {
            Log::info('MRAM SMS dry run', ['to' => $normalized]);

            return ['ok' => true, 'status' => null, 'body' => 'DRY_RUN', 'error' => null];
        }

        if (empty(config('services.mram.send_url'))) {
            return ['ok' => false, 'status' => null, 'body' => null, 'error' => 'sms_not_configured'];
        }

        try {
            $response = Http::timeout($this->timeout())->get(config('services.mram.send_url'), [
                'api_key' => config('services.mram.api_key'),
                'type' => 'text',
                'contacts' => $normalized,
                'senderid' => config('services.mram.sender_id'),
                'msg' => $message,
            ]);

            return [
                'ok' => $response->successful(),
                'status' => $response->status(),
                'body' => $response->body(),
                'error' => $response->successful() ? null : 'http_' . $response->status(),
            ];
        } catch (Throwable $e) {
            $error = $this->sanitizeError($e->getMessage());

            Log::error('MRAM SMS send failed', ['to' => $normalized, 'error' => $error]);

            return ['ok' => false, 'status' => null, 'body' => null, 'error' => $error];
        }
    }

    public function fetchUnreadReplies(): array
    {
        if (empty(config('services.mram.reply_url')) || empty(config('services.mram.api_key'))) {
            Log::warning('MRAM reply endpoint is not configured');

            return [];
        }

        try {
            $url = rtrim((string) config('services.mram.reply_url'), '/')
                . '/' . config('services.mram.api_key')
                . '/getUnreadReplies';

            $response = Http::timeout($this->timeout())->retry(2, 500)->get($url);

            if ($response->failed()) {
                Log::error('MRAM reply fetch failed', ['status' => $response->status()]);

                return [];
            }

            $rows = $response->json();
        } catch (Throwable $e) {
            Log::error('MRAM reply fetch failed', ['error' => $this->sanitizeError($e->getMessage())]);

            return [];
        }

        if (!is_array($rows)) {
            return [];
        }

        foreach (['data', 'replies', 'result'] as $key) {
            if (isset($rows[$key]) && is_array($rows[$key])) {
                $rows = $rows[$key];
                break;
            }
        }

        if ($this->isAssoc($rows)) {
            $rows = [$rows];
        }

        $normalized = [];

        foreach ($rows as $row) {
            if (!is_array($row)) {
                continue;
            }

            $mobile = $row['mobile'] ?? $row['sender'] ?? $row['from'] ?? null;

            $normalized[] = [
                'mobile' => $mobile,
                'mobileNormalized' => $this->normalizeBdMobile($mobile === null ? null : (string) $mobile),
                'message' => $row['message'] ?? $row['msg'] ?? $row['text'] ?? null,
                'timeMo' => $row['time_MO'] ?? $row['time'] ?? $row['date'] ?? null,
                'replyNumber' => $row['reply_number'] ?? $row['replyNumber'] ?? $row['to'] ?? null,
            ];
        }

        return $normalized;
    }

    private function timeout(): int
    {
        return max((int) config('services.mram.timeout', 15), 1);
    }

    /**
     * Guzzle error messages include the full request URI, which carries the API
     * key and the SMS body. Never persist or return those values.
     */
    private function sanitizeError(string $message): string
    {
        $message = (string) preg_replace('#(/miscapi/)[^/\s]+#i', '$1***', $message);

        return (string) preg_replace(
            '/(api_key|msg|contacts|senderid)=[^&\s]*/i',
            '$1=***',
            $message
        );
    }

    private function isAssoc(array $value): bool
    {
        return $value !== [] && array_keys($value) !== range(0, count($value) - 1);
    }
}
