<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class FeedSalesOrderService
{
    /**
     *
     *
     * @param string $voucherNo
     * @param string $voucherType
     * @return array|null
     */

    public function getSalesOrderDetailsWithProducts(string $voucherNo, string $voucherType): ?array
    {

        if ($voucherType === 'PaymentRecieve') {
            return null;
        }

        $salesOrder = DB::table('feed_orders as fo')
            ->leftJoin('feed_order_details as fod', 'fo.id', '=', 'fod.feedId')
            ->leftJoin('products as p', 'fod.productId', '=', 'p.id')
            ->select(
                'fo.id as salesOrderId',
                'fo.feedId',
                'fo.saleType',
                'fo.totalAmount',
                'fo.dueAmount',
                'fo.salesPointId as sectorId',
                'fod.productId',
                'p.productName',
                'fod.qty',
                'fod.tradePrice',
                'fod.salePrice',
                'p.batchNo',
                DB::raw('CASE
                            WHEN NULLIF(p."sizeOrWeight", 0) IS NULL THEN NULL
                            ELSE ROUND((fod.qty::numeric / NULLIF(p."sizeOrWeight"::numeric, 0))::numeric, 2)
                        END AS "bagQty"')
            )
            ->where('fo.feedId', $voucherNo)
            ->get();

        return $salesOrder->isEmpty() ? null : $salesOrder->toArray();
    }

}