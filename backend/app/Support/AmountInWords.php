<?php

namespace App\Support;

/**
 * Port of the `num-to-words` package used by the sales SPA
 * (sales-frontend/src/helpers/convertAmountIntoWords.js) so the POS
 * receipt "In Words" line reads identically on the web and in the mobile app.
 */
class AmountInWords
{
    private const SCALE = [
        1000000000000 => 'trillion',
        1000000000 => 'billion',
        1000000 => 'million',
        1000 => 'thousand',
        100 => 'hundred',
        90 => 'ninety',
        80 => 'eighty',
        70 => 'seventy',
        60 => 'sixty',
        50 => 'fifty',
        40 => 'forty',
        30 => 'thirty',
        20 => 'twenty',
        19 => 'nineteen',
        18 => 'eighteen',
        17 => 'seventeen',
        16 => 'sixteen',
        15 => 'fifteen',
        14 => 'fourteen',
        13 => 'thirteen',
        12 => 'twelve',
        11 => 'eleven',
        10 => 'ten',
        9 => 'nine',
        8 => 'eight',
        7 => 'seven',
        6 => 'six',
        5 => 'five',
        4 => 'four',
        3 => 'three',
        2 => 'two',
        1 => 'one',
        0 => 'zero',
    ];

    public static function taka($amount): string
    {
        $value = (int) $amount;

        return self::convert($value) . ' taka only';
    }

    public static function convert(int $value): string
    {
        if ($value < 0) {
            return 'negative ' . self::convert(-$value);
        }

        foreach (self::SCALE as $number => $text) {
            if ($value === $number) {
                return ($number >= 100 ? 'one ' : '') . $text;
            }

            if ($value > $number) {
                $prefix = intdiv($value, $number);
                $remainder = $value - ($prefix * $number);

                $words = '';
                if ($prefix !== 1 || $number >= 100) {
                    $words .= self::convert($prefix) . ' ';
                }
                $words .= $text;

                if ($remainder > 0 && $number >= 20 && $number <= 99) {
                    $words .= '-';
                } else {
                    $words .= ' ';
                }

                if ($remainder > 0) {
                    $words .= self::convert($remainder);
                }

                return $words;
            }
        }

        return 'zero';
    }
}
