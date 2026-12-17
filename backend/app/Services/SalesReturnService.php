<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class SalesReturnService
{

    public function getReturnDetails(string $voucherNo, string $voucherType): ?array
    {
        // ---- FEED RETURN (FSR / FeedSalesReturn) -> view_feed_sale_return
        if (str_starts_with($voucherNo, 'FSR') || strcasecmp($voucherType, 'FeedSalesReturn') === 0) {
            $rows = DB::table('view_feed_sale_return')
                ->selectRaw('"shortName" as "shortName",
                             "rQty"        as "qty",
                             "salePrice"   as "salePrice",
                             "sizeOrWeight" as "sizeOrWeight"')
                ->whereRaw('"saleReturnId" = ?', [$voucherNo])
                ->get();

            if ($rows->isEmpty()) return null;

            return $rows->map(function ($r) {
                $qty  = (float)($r->qty ?? 0);
                $size = (float)($r->sizeOrWeight ?? 0);
                $bag  = ($size > 0) ? round($qty / $size, 2) : $qty;

                return [
                    'shortName' => $r->shortName,
                    'displayQty'  => $bag,
                    'salePrice'   => (float)($r->salePrice ?? 0),
                    'qtyLabel'    => ($size > 0 ? 'bag' : 'qty'),
                ];
            })->all();
        }

        // ---- CHICKS RETURN (CSR / ChicksSalesReturn) -> view_chicks_sale_return
        if (str_starts_with($voucherNo, 'CSR') || strcasecmp($voucherType, 'ChicksSalesReturn') === 0) {
            $rows = DB::table('view_chicks_sale_return')
                ->selectRaw('"shortName" as "shortName",
                             "rQty"        as "qty",
                             COALESCE("unitPrice","salePrice",0) as "price"')
                ->whereRaw('"saleReturnId" = ?', [$voucherNo])
                ->get();

            if ($rows->isEmpty()) return null;

            return $rows->map(function ($r) {
                return [
                    'shortName' => $r->shortName,
                    'displayQty'  => (float)($r->qty ?? 0),
                    'salePrice'   => (float)($r->price ?? 0),
                    'qtyLabel'    => 'pcs',
                ];
            })->all();
        }

        return null;
    }
}