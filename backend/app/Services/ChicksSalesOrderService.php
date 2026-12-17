<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class ChicksSalesOrderService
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

        $salesOrder = DB::table('chicks_sales as co')
            ->leftJoin('chicks_sale_details as cod', 'co.id', '=', 'cod.chicksId')
            ->leftJoin('products as p', 'cod.pId', '=', 'p.id')
            ->select(
                'co.id as salesOrderId',
                'co.chicksId',
                'co.saleType',
                'co.totalAmount',
                'co.dueAmount',
                'co.salesPointId as sectorId',
                'cod.pId',
                'p.productName',
                'cod.saleQty',
                'cod.salePrice',
                'p.batchNo'
            )
            ->where('co.chicksId', $voucherNo)
            ->get();

        return $salesOrder->isEmpty() ? null : $salesOrder->toArray();
    }
}