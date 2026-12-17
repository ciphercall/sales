<?php

namespace App\Services\Sms;

use App\Services\Sms\Contracts\BidReplyParser;
use App\Services\Sms\Dto\ParsedBidReply;
use App\Services\Sms\Dto\SmsReplyContext;
use Illuminate\Support\Facades\Log;
use Throwable;

class RuleBasedBidReplyParser implements BidReplyParser
{
    private int $minConfidence;

    public function __construct(?int $minConfidence = null)
    {
        $this->minConfidence = $minConfidence ?? 60;
    }

    public function parse(string $rawMessage, SmsReplyContext $context): ParsedBidReply
    {
        $reply = new ParsedBidReply();
        $reply->normalizedMessage = $this->normalize($rawMessage);

        $score = 0;

        try {
            $tender = $this->resolveTender($reply->normalizedMessage, $context, $reply, $score);
            $working = $this->stripTenderCode($reply->normalizedMessage);

            $item = $tender === null ? null : $this->resolveItem($working, $tender, $reply, $score);

            if ($item !== null) {
                $reply->tenderItemId = (int) $item['id'];
            }

            [$price, $quantity] = $this->extractNumbers($this->stripOrdinal($working), $reply, $score);

            $reply->unitBidPrice = $price;
            $reply->bidQuantity = $quantity;

            if ($price === null) {
                $reply->notes[] = 'no_price';
            }

            if ($quantity === null) {
                $reply->notes[] = 'no_qty';
            }
        } catch (Throwable $e) {
            // A malformed reply must never break the ingestion pipeline.
            Log::error('Egg bid reply parse failed', ['error' => $e->getMessage()]);
            $reply->notes[] = 'parser_exception';
        }

        $reply->confidence = max(0, min(100, $score));

        if ($reply->confidence < $this->minConfidence) {
            $reply->notes[] = 'low_confidence';
        }

        $reply->notes = array_values(array_unique($reply->notes));

        return $reply;
    }

    private function resolveTender(string $text, SmsReplyContext $context, ParsedBidReply $reply, int &$score): ?array
    {
        $tenders = array_values($context->tenders);
        $codeDigits = $this->extractTenderCode($text);

        if ($codeDigits !== null) {
            foreach ([true, false] as $byCode) {
                foreach ($tenders as $tender) {
                    if (!$this->matchesCode($tender, $codeDigits, $byCode)) {
                        continue;
                    }

                    $status = strtolower((string) ($tender['status'] ?? ''));

                    if ($status === 'draft' || !empty($tender['finished'])) {
                        $score -= 20;

                        return null;
                    }

                    $reply->tenderId = (int) $tender['id'];
                    $reply->notes[] = 'tender_by_code';
                    $score += 35;

                    if ($status === 'closed') {
                        $reply->notes[] = 'tender_closed';
                        $score -= 10;
                    }

                    return $tender;
                }
            }

            $score -= 20;

            return null;
        }

        $open = array_values(array_filter(
            $tenders,
            fn ($tender) => empty($tender['finished'])
                && in_array(strtolower((string) ($tender['status'] ?? '')), ['pending', 'running'], true)
        ));
        $openNotified = array_values(array_filter(
            $open,
            fn ($tender) => !empty($tender['notified'])
        ));

        if (count($openNotified) === 1) {
            $tender = $openNotified[0];
            $reply->tenderId = (int) $tender['id'];
            $reply->notes[] = 'tender_single_notified';
            $score += 20;

            return $tender;
        }

        if (count($open) === 1) {
            $tender = $open[0];
            $reply->tenderId = (int) $tender['id'];
            $reply->notes[] = 'tender_single_running';
            $score += 10;

            return $tender;
        }

        if (count($tenders) > 1) {
            $score -= 20;
        }

        return null;
    }

    private function resolveItem(string $text, array $tender, ParsedBidReply $reply, int &$score): ?array
    {
        $items = array_values($tender['items'] ?? []);

        if ($items === []) {
            return null;
        }

        $match = $this->matchProduct($text, $items);

        if ($match['item'] !== null) {
            $reply->notes[] = 'item_by_product';
            $score += 15;

            return $match['item'];
        }

        if ($match['ambiguous']) {
            $reply->notes[] = 'item_ambiguous';
            $score -= 20;
        }

        $ordinal = $this->matchOrdinal($text);

        if ($ordinal !== null && isset($items[$ordinal - 1])) {
            return $items[$ordinal - 1];
        }

        if (count($items) === 1) {
            $reply->notes[] = 'item_single';
            $score += 10;

            return $items[0];
        }

        $reply->notes[] = 'item_default_first';
        $score -= 20;

        return $items[0];
    }

    private function matchProduct(string $text, array $items): array
    {
        $wholeWord = $this->matchProductBy($text, $items, true);

        if ($wholeWord['item'] !== null || $wholeWord['ambiguous']) {
            return $wholeWord;
        }

        return $this->matchProductBy($text, $items, false);
    }

    private function matchProductBy(string $text, array $items, bool $wholeWord): array
    {
        $haystack = $wholeWord ? '' : $this->keyword($text);
        $matches = [];
        $bestLength = 0;

        if (!$wholeWord && $haystack === '') {
            return ['item' => null, 'ambiguous' => false];
        }

        foreach ($items as $item) {
            foreach (['shortName', 'productName', 'batchNo'] as $field) {
                $value = trim((string) ($item[$field] ?? ''));
                $needle = $this->keyword($value);

                if ($needle === '' || mb_strlen($needle) < 2) {
                    continue;
                }

                // Two letter short names ("TE") only match as standalone words, otherwise
                // they hit unrelated tokens such as "item".
                if (!$wholeWord && mb_strlen($needle) < 3) {
                    continue;
                }

                $found = $wholeWord
                    ? $this->containsWholeWords($text, $value)
                    : str_contains($haystack, $needle);

                if (!$found) {
                    continue;
                }

                $length = mb_strlen($needle);

                if ($length > $bestLength) {
                    $bestLength = $length;
                    $matches = [$item];

                    continue;
                }

                if ($length === $bestLength) {
                    $alreadyMatched = false;

                    foreach ($matches as $matched) {
                        if ((int) ($matched['id'] ?? 0) === (int) ($item['id'] ?? 0)) {
                            $alreadyMatched = true;
                            break;
                        }
                    }

                    if (!$alreadyMatched) {
                        $matches[] = $item;
                    }
                }
            }
        }

        if (count($matches) > 1) {
            return ['item' => null, 'ambiguous' => true];
        }

        return ['item' => $matches[0] ?? null, 'ambiguous' => false];
    }

    private function containsWholeWords(string $text, string $value): bool
    {
        $words = preg_split('/[\s\-_]+/u', mb_strtolower($value), -1, PREG_SPLIT_NO_EMPTY);

        if (!is_array($words) || $words === []) {
            return false;
        }

        $pattern = '/(?<![\p{L}\p{N}])'
            . implode('[\s\-_]*', array_map(fn ($word) => preg_quote($word, '/'), $words))
            . '(?![\p{L}\p{N}])/iu';

        return (bool) preg_match($pattern, mb_strtolower($text));
    }

    private function matchOrdinal(string $text): ?int
    {
        if (preg_match('/(?:\bitem\b|\bno\b|#)\s*[:#-]?\s*([1-9])(?![0-9])/i', $text, $matches)) {
            return (int) $matches[1];
        }

        if (preg_match('/(?:^|\s)([1-9])\s*(?:[\):]|\.(?=\s|$))/u', $text, $matches)) {
            return (int) $matches[1];
        }

        return null;
    }

    private function extractNumbers(string $text, ParsedBidReply $reply, int &$score): array
    {
        $price = null;
        $quantity = null;

        if (preg_match('/(\d[\d,]*(?:\.\d+)?)\s*[@*]\s*(\d[\d,]*(?:\.\d+)?)/u', $text, $matches)) {
            $first = $this->toFloat($matches[1]);
            $second = $this->toFloat($matches[2]);
            // qty is the larger number for both "qty@price" and "qty*price"; dealers
            // sometimes write the price first ("11.60@7200").
            $quantity = max($first, $second);
            $price = min($first, $second);
            $reply->notes[] = 'qty_inferred';
            $reply->notes[] = 'price_inferred';
            $score += 30;
        }

        if ($price === null && preg_match('/(?:price|rate|দাম|রেট|মূল্য)\s*[:=]?\s*(\d[\d,]*(?:\.\d+)?)/ui', $text, $matches)) {
            $price = $this->toFloat($matches[1]);
            $reply->notes[] = 'price_label';
            $score += 25;
        }

        if ($quantity === null && preg_match('/(?:quantity|qty|qnt|qt|পরিমাণ|সংখ্যা)\s*[:=]?\s*(\d[\d,]*(?:\.\d+)?)/ui', $text, $matches)) {
            $quantity = $this->toFloat($matches[1]);
            $reply->notes[] = 'qty_label';
            $score += 25;
        }

        if ($price === null) {
            $before = preg_match('/(\d[\d,]*(?:\.\d+)?)\s*(?:৳|টাকা|taka\b|tk\b|bdt\b)/ui', $text, $matches);
            $after = $before ? 1 : preg_match('/(?:৳|টাকা|taka\b|tk\b|bdt\b)\s*(\d[\d,]*(?:\.\d+)?)/ui', $text, $matches);

            if ($before || $after) {
                $price = $this->toFloat($matches[1]);
                $reply->notes[] = 'price_inferred';
                $score += 15;
            }
        }

        if ($quantity === null && preg_match('/(\d[\d,]*(?:\.\d+)?)\s*(?:pcs\b|pc\b|pieces\b|পিস|বস্তা|box\b|carton\b|ডিম)/ui', $text, $matches)) {
            $quantity = $this->toFloat($matches[1]);
            $reply->notes[] = 'qty_inferred';
            $score += 15;
        }

        if ($price === null || $quantity === null) {
            preg_match_all('/\d[\d,]*(?:\.\d+)?/u', $text, $matches);

            foreach ($matches[0] as $token) {
                $value = $this->toFloat($token);
                $hasDecimal = str_contains($token, '.');
                $decimals = $hasDecimal ? strlen(substr(strrchr($token, '.'), 1)) : 0;

                if ($price === null && $hasDecimal && $decimals <= 2 && $value < 1000) {
                    $price = $value;
                    $reply->notes[] = 'price_inferred';
                    $score += 15;
                    continue;
                }

                if ($price === null && !$hasDecimal && $value > 0 && $value < 100) {
                    $price = $value;
                    $reply->notes[] = 'price_inferred';
                    $score += 15;
                    continue;
                }

                if ($quantity === null && !$hasDecimal && $value >= 100) {
                    $quantity = $value;
                    $reply->notes[] = 'qty_inferred';
                    $score += 15;
                    continue;
                }
            }
        }

        return [$price, $quantity];
    }

    private function extractTenderCode(string $text): ?string
    {
        if (preg_match('/(?:^|[^A-Za-z0-9])T\s*[-#:]?\s*0*(\d{1,6})(?![0-9])/i', $text, $matches)) {
            return $this->digitsOnly($matches[1]);
        }

        if (preg_match('/(?:tender|tndr|tnr)\s*(?:id|no|#|:)?\s*[-#:]?\s*0*(\d{1,6})/i', $text, $matches)) {
            return $this->digitsOnly($matches[1]);
        }

        return null;
    }

    private function stripTenderCode(string $text): string
    {
        $stripped = preg_replace('/(?:^|[^A-Za-z0-9])T\s*[-#:]?\s*0*\d{1,6}(?![0-9])/i', ' ', $text);

        if (is_string($stripped)) {
            $text = $stripped;
        }

        $stripped = preg_replace('/(?:tender|tndr|tnr)\s*(?:id|no|#|:)?\s*[-#:]?\s*0*\d{1,6}/i', ' ', $text);

        if (is_string($stripped)) {
            $text = $stripped;
        }

        return trim((string) preg_replace('/\s+/u', ' ', $text));
    }

    private function stripOrdinal(string $text): string
    {
        $stripped = preg_replace('/(?:\bitem\b|\bno\b|#)\s*[:#-]?\s*[1-9](?![0-9])/i', ' ', $text);

        if (is_string($stripped)) {
            $text = $stripped;
        }

        $stripped = preg_replace('/(?:^|\s)[1-9]\s*(?:[\):]|\.(?=\s|$))/u', ' ', $text);

        if (is_string($stripped)) {
            $text = $stripped;
        }

        return trim((string) preg_replace('/\s+/u', ' ', $text));
    }

    private function matchesCode(array $tender, string $codeDigits, bool $byCode): bool
    {
        $target = $this->trimZeros($codeDigits);

        if ($byCode) {
            $codeNumber = $this->digitsOnly((string) ($tender['code'] ?? ''));

            return $codeNumber !== '' && $target === $this->trimZeros($codeNumber);
        }

        return $target === $this->trimZeros((string) ($tender['id'] ?? ''));
    }

    private function digitsOnly(string $value): string
    {
        $digits = preg_replace('/\D+/', '', $value);

        return is_string($digits) ? $digits : '';
    }

    private function trimZeros(string $value): string
    {
        $trimmed = ltrim($value, '0');

        return $trimmed === '' ? '0' : $trimmed;
    }

    private function toFloat(string $token): float
    {
        return (float) str_replace(',', '', $token);
    }

    private function normalize(string $raw): string
    {
        $text = $this->toAsciiDigits($raw);
        $text = str_replace(['×', '✕', '✖', '⨯'], '*', $text);

        $replaced = preg_replace('/(?<=\d)\s*[xX]\s*(?=(\d))/u', '*', $text);

        if (is_string($replaced)) {
            $text = $replaced;
        }

        $collapsed = preg_replace('/\s+/u', ' ', $text);

        return trim(is_string($collapsed) ? $collapsed : $text);
    }

    private function keyword(string $value): string
    {
        $value = mb_strtolower($this->normalize($value));

        return (string) preg_replace('/[\s\-]+/u', '', $value);
    }

    private function toAsciiDigits(string $text): string
    {
        return strtr($text, [
            '০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4',
            '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
            '٫' => '.',
        ]);
    }
}
