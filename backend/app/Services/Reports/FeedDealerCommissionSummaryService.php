<?php

namespace App\Services\Reports;

use App\Models\AccountLedgerName;
use App\Models\CompanyAndDealerBasedTransactionView;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class FeedDealerCommissionSummaryService
{
    public function getSummary(
        ?string $startDate = null,
        ?string $endDate = null,
        array $dealerIds = [],
        array $depotIds = [],
        int $categoryId = 5
    ): array {
        $sql = <<<'SQL'
WITH filtered AS (
    SELECT v.*
    FROM view_feed_order_summary v
    WHERE v.type = 'order'
      AND LOWER(COALESCE(v.order_status::text, '')) IN ('approved', 'valid', '1', '2')
      AND v.order_deleted_at IS NULL
      AND v."saleCategoryId" = :categoryId

      AND (
            CAST(NULLIF(:startDate, '') AS date) IS NULL
            OR v."invoiceDate"::date >= CAST(NULLIF(:startDate, '') AS date)
          )
      AND (
            CAST(NULLIF(:endDate, '') AS date) IS NULL
            OR v."invoiceDate"::date <= CAST(NULLIF(:endDate, '') AS date)
          )

      AND (
            NULLIF(:dealerIds, '') IS NULL
            OR v."dealerId" = ANY(string_to_array(:dealerIds, ',')::bigint[])
          )
      AND (
            NULLIF(:depotIds, '') IS NULL
            OR v."salesPointId" = ANY(string_to_array(:depotIds, ',')::bigint[])
          )
),

dealer_last_date AS (
    SELECT
        f."dealerId" AS dealer_id,
        MAX(f."invoiceDate"::date) AS report_date
    FROM filtered f
    GROUP BY f."dealerId"
),

order_header AS (
    -- order-level amount duplication avoid
    SELECT DISTINCT ON (f.order_id)
        f.order_id,
        f."dealerId" AS dealer_id,
        COALESCE(f."totalAmount", 0)::numeric AS total_amount,
        COALESCE(f."dueAmount", 0)::numeric   AS due_amount
    FROM filtered f
    ORDER BY f.order_id
),

order_qty AS (
    SELECT
        f.order_id,
        -- KG
        SUM(COALESCE(f.qty, 0)::numeric) AS sale_qty_kg,

        -- BAG = qty / sizeOrWeight
        SUM(
            CASE
                WHEN COALESCE(f."sizeOrWeight", 0) > 0
                    THEN COALESCE(f.qty, 0)::numeric / f."sizeOrWeight"::numeric
                ELSE 0::numeric
            END
        ) AS sale_qty_bag
    FROM filtered f
    GROUP BY f.order_id
),

sales_agg AS (
    SELECT
        oh.dealer_id,
        SUM(COALESCE(oq.sale_qty_kg, 0))::numeric  AS total_sale_qty_kg,
        SUM(COALESCE(oq.sale_qty_bag, 0))::numeric AS total_sale_qty_bag,
        SUM(COALESCE(oh.total_amount, 0))::numeric AS total_sale_amount,
        SUM(COALESCE(oh.due_amount, 0))::numeric   AS due_amount
    FROM order_header oh
    LEFT JOIN order_qty oq ON oq.order_id = oh.order_id
    GROUP BY oh.dealer_id
),

load_point_agg AS (
    SELECT
        f."dealerId" AS dealer_id,
        string_agg(
            DISTINCT CASE
                WHEN f."salesPointId" IN (11, 12, 18, 19) THEN 'FM'
                ELSE 'Depot'
            END,
            ', '
        ) AS load_point
    FROM filtered f
    GROUP BY f."dealerId"
),

--
sales_person_agg AS (
    SELECT
        sp.dealer_id,
        jsonb_agg(
            jsonb_build_object(
                'employeeId', sp.employee_id,
                'employeeName', sp.employee_name
            )
            ORDER BY sp.employee_name
        ) AS sales_persons
    FROM (
        SELECT DISTINCT
            f."dealerId" AS dealer_id,
            sef."employeeId" AS employee_id,
            sef."employeeName" AS employee_name
        FROM filtered f
        INNER JOIN sales_employees_flat sef
            ON sef."employeeId"::text = f."salesPerson"::text
        WHERE f."salesPerson" IS NOT NULL
          AND NULLIF(
                BTRIM(COALESCE(sef."employeeName", '')),
                ''
              ) IS NOT NULL
    ) sp
    GROUP BY sp.dealer_id
),
--

approved_commission AS (
    SELECT DISTINCT ON (c."dealerId")
        c."dealerId" AS dealer_id,
        c.id AS commission_id

    FROM commissions c

    WHERE LOWER(TRIM(c.status::text)) = 'approved'

    ORDER BY c."dealerId", c.id DESC
),

commission_agg AS (
    SELECT
        ac.dealer_id,

        COUNT(DISTINCT cp."productId")::integer
            AS product_count,

        SUM(
            COALESCE(
                NULLIF(to_jsonb(cp)->>'currentProductAmount', '')::numeric,
                NULLIF(to_jsonb(cp)->>'totalPrice', '')::numeric,
                0
            )
        )::numeric AS current_product_amount,

        SUM(
            COALESCE(
                NULLIF(to_jsonb(cp)->>'incentiveCashBack', '')::numeric,
                0
            )
        )::numeric AS incentive_cash_back,

        SUM(
            COALESCE(
                NULLIF(to_jsonb(cp)->>'monthlyTargetQuantity', '')::numeric,
                0
            )
        )::numeric AS monthly_target_quantity,

        SUM(
            COALESCE(
                NULLIF(to_jsonb(cp)->>'yearlyTargetQuantity', '')::numeric,
                0
            )
        )::numeric AS yearly_target_quantity

    FROM approved_commission ac

    INNER JOIN commission_products cp
        ON cp."commissionId" = ac.commission_id

    WHERE COALESCE(
        LOWER(NULLIF(TRIM(to_jsonb(cp)->>'productStatus'), '')),
        'active'
    ) IN ('active', 'approved', 'valid', '1', '2')

    GROUP BY ac.dealer_id
),




payment_agg AS (
    SELECT
        p."chartOfHeadId" AS dealer_id,
        p."companyId"     AS company_id,
        MAX(p.companyname) AS company_name,
        SUM(COALESCE(p.amount, 0))::numeric AS received_amount
    FROM view_payment_receive_infos p
    WHERE p.deleted_at IS NULL
      AND LOWER(COALESCE(p.status::text, '')) IN ('approved', 'valid', '1', '2')

      AND (
            CAST(NULLIF(:startDate, '') AS date) IS NULL
            OR p."recDate"::date >= CAST(NULLIF(:startDate, '') AS date)
          )
      AND (
            CAST(NULLIF(:endDate, '') AS date) IS NULL
            OR p."recDate"::date <= CAST(NULLIF(:endDate, '') AS date)
          )
      AND (
            NULLIF(:dealerIds, '') IS NULL
            OR p."chartOfHeadId" = ANY(string_to_array(:dealerIds, ',')::bigint[])
          )
    GROUP BY p."chartOfHeadId", p."companyId"
),

payment_json AS (
    SELECT
        pa.dealer_id,
        jsonb_agg(
            jsonb_build_object(
                'companyId', pa.company_id,
                'companyName', pa.company_name,
                'amount', pa.received_amount
            ) ORDER BY pa.company_id
        ) AS company_wise_received
    FROM payment_agg pa
    GROUP BY pa.dealer_id
)

SELECT
    dv.dealer_id                             AS dealer_id,
    dv."tradeName"                           AS trade_name,
    dv."dealerCode"                           AS dealer_code,
    dv."phone"                               AS dealer_phone,
    COALESCE(lpa.load_point, '-')            AS load_point,
    COALESCE(dv."dueLimit", 0)::numeric      AS due_limit,
    dld.report_date                          AS report_date,

    COALESCE(sa.total_sale_qty_kg, 0)        AS total_sale_qty_kg,
    COALESCE(sa.total_sale_qty_bag, 0)       AS total_sale_qty_bag,
    COALESCE(sa.total_sale_amount, 0)        AS total_sale_amount,
    COALESCE(sa.due_amount, 0)               AS due_amount,

    COALESCE(ca.product_count, 0)            AS product_count,
    COALESCE(ca.current_product_amount, 0)   AS current_product_amount,
    COALESCE(ca.incentive_cash_back, 0)      AS incentive_cash_back,
    COALESCE(ca.monthly_target_quantity, 0)  AS monthly_target_quantity,
    COALESCE(ca.yearly_target_quantity, 0)   AS yearly_target_quantity,

    COALESCE(dal.current_balance, 0)::numeric AS current_balance,
    COALESCE(pj.company_wise_received, '[]'::jsonb) AS company_wise_received,
    COALESCE(spa.sales_persons, '[]'::jsonb) AS sales_persons
FROM sales_agg sa
INNER JOIN dealer_view dv ON dv.dealer_id = sa.dealer_id
LEFT JOIN dealer_account_ledger_view dal ON dal."dealerId" = sa.dealer_id
LEFT JOIN commission_agg ca ON ca.dealer_id = sa.dealer_id
LEFT JOIN payment_json pj ON pj.dealer_id = sa.dealer_id
LEFT JOIN sales_person_agg spa
    ON spa.dealer_id = sa.dealer_id
LEFT JOIN dealer_last_date dld ON dld.dealer_id = sa.dealer_id
LEFT JOIN load_point_agg lpa ON lpa.dealer_id = sa.dealer_id
ORDER BY dv."tradeName" ASC;
SQL;

        $bindings = [
            'categoryId' => $categoryId,
            'startDate'  => $startDate ?? '',
            'endDate'    => $endDate ?? '',
            'dealerIds'  => implode(',', array_map('intval', $dealerIds)),
            'depotIds'   => implode(',', array_map('intval', $depotIds)),
        ];

        $dbRows = DB::select($sql, $bindings);

        $rows = collect($dbRows)->map(function ($r) {
            $companyWise = $r->company_wise_received ?? [];

            if (is_string($companyWise)) {
                $companyWise = json_decode($companyWise, true) ?: [];
            } elseif (is_object($companyWise)) {
                $companyWise = json_decode(json_encode($companyWise), true) ?: [];
            } elseif (!is_array($companyWise)) {
                $companyWise = [];
            }

            $companyTotal = collect($companyWise)->sum(fn($x) => (float)($x['amount'] ?? 0));

            $salesPersons = $r->sales_persons ?? [];

            if (is_string($salesPersons)) {
                $salesPersons = json_decode($salesPersons, true) ?: [];
            } elseif (is_object($salesPersons)) {
                $salesPersons = json_decode(json_encode($salesPersons), true) ?: [];
            } elseif (!is_array($salesPersons)) {
                $salesPersons = [];
            }

            return [
                'dealerId' => (int)$r->dealer_id,
                'tradeName' => $r->trade_name,
                'dealerCode' => $r->dealer_code,
                'phone' => $r->dealer_phone,
                'loadPoint' => $r->load_point ?? '-',
                'dueLimit' => (float)$r->due_limit,
                'reportDate' => $r->report_date ? (string)$r->report_date : null,

                'totalSaleQtyKg'  => round((float)$r->total_sale_qty_kg, 2),
                'totalSaleQtyBag' => round((float)$r->total_sale_qty_bag, 2),
                'totalSaleAmount' => (float)$r->total_sale_amount,
                'dueAmount'       => (float)$r->due_amount,

                'productCount' => (int)($r->product_count ?? 0),

                'currentProductAmount'  => (float)$r->current_product_amount,
                'incentiveCashBack'     => (float)$r->incentive_cash_back,
                'monthlyTargetQuantity' => (float)$r->monthly_target_quantity,
                'yearlyTargetQuantity'  => (float)$r->yearly_target_quantity,

                'currentBalance' => (float)$r->current_balance,

                'companyWiseReceived'      => $companyWise,
                'companyWiseReceivedTotal' => (float)$companyTotal,
                'salesPersons' => $salesPersons,
            ];
        })->values();
        //F ledger balance add
        $rows = $this->attachLedgerRunningBalance($rows, $endDate);

        $totals = $this->buildTotals($rows);

        return [
            'rows'   => $rows,
            'totals' => $totals,
        ];
    }

    private function buildTotals(Collection $rows): array
    {
        return [
            'dealers' => $rows->count(),

            'totalSaleQtyKg'  => round((float)$rows->sum('totalSaleQtyKg'), 2),
            'totalSaleQtyBag' => round((float)$rows->sum('totalSaleQtyBag'), 2),

            'totalSaleAmount' => (float)$rows->sum('totalSaleAmount'),
            'dueAmount'       => (float)$rows->sum('dueAmount'),
            'dueLimitTotal'   => (float)$rows->sum('dueLimit'),
            'productCount' => (int)$rows->sum('productCount'),
            'currentProductAmount'  => (float)$rows->sum('currentProductAmount'),
            'incentiveCashBack'     => (float)$rows->sum('incentiveCashBack'),
            'monthlyTargetQuantity' => (float)$rows->sum('monthlyTargetQuantity'),
            'yearlyTargetQuantity'  => (float)$rows->sum('yearlyTargetQuantity'),

            'currentBalance'           => (float)$rows->sum('currentBalance'),
            'companyWiseReceivedTotal' => (float)$rows->sum('companyWiseReceivedTotal'),
            //F ledger balance add
            'ledgerRunningBalance' => (float)$rows->sum('ledgerRunningBalance'),
        ];
    }

    // Feed ledger balance add
    private function attachLedgerRunningBalance(Collection $rows, ?string $endDate): Collection
    {
        $end = $endDate ?: now()->toDateString();

        $dealerIds = $rows->pluck('dealerId')->filter()->unique()->values();
        if ($dealerIds->isEmpty()) return $rows;

        // dealerId -> ledgerId + opening_balance
        $ledgers = AccountLedgerName::query()
            ->select('id', 'partyId', 'opening_balance')
            ->whereIn('partyId', $dealerIds->all())
            ->where('partyType', 'D')
            ->orderBy('id', 'asc')
            ->get();

        $dealerToLedger = [];
        foreach ($ledgers as $l) {
            $did = (int) $l->partyId;
            if (!isset($dealerToLedger[$did])) {
                $dealerToLedger[$did] = [
                    'ledgerId' => (int) $l->id,
                    'opening'  => (float) ($l->opening_balance ?? 0),
                ];
            }
        }

        $ledgerIds = array_values(array_unique(array_map(fn($x) => $x['ledgerId'], $dealerToLedger)));
        if (!count($ledgerIds)) {

            // return $rows->map(fn($r) => array_merge($r, ['ledgerRunningBalance' => null]));
            return $rows->map(function ($r) {
                $r['chartOfHeadId'] = null;
                $r['ledgerRunningBalance'] = null;
                return $r;
            });
        }

        //
        $txSums = CompanyAndDealerBasedTransactionView::query()
            ->select('chartOfHeadId', DB::raw('COALESCE(SUM(debit),0) AS debit_sum'), DB::raw('COALESCE(SUM(credit),0) AS credit_sum'))
            ->whereIn('chartOfHeadId', $ledgerIds)
            ->whereDate('voucherDate', '<=', $end)
            ->whereNotIn('voucherType', ['FeedSaleCommission', 'FeedSaleCommissionReturnAdjust'])
            ->where(function ($w) {
                $w->where('companyId', 2)
                    ->orWhere(function ($w2) {
                        $w2->whereNull('companyId')
                            ->where('voucherType', 'not ilike', 'Chicks%');
                    });
            })
            ->groupBy('chartOfHeadId')
            ->get()
            ->keyBy('chartOfHeadId');

        return $rows->map(function ($r) use ($dealerToLedger, $txSums) {
            $dealerId = (int) ($r['dealerId'] ?? 0);

            if (!isset($dealerToLedger[$dealerId])) {
                $r['chartOfHeadId'] = null;
                $r['ledgerRunningBalance'] = null;
                return $r;
            }

            $ledgerId = $dealerToLedger[$dealerId]['ledgerId'];
            $opening  = $dealerToLedger[$dealerId]['opening'];

            $sum = $txSums->get($ledgerId);
            $debit  = $sum ? (float) $sum->debit_sum : 0;
            $credit = $sum ? (float) $sum->credit_sum : 0;

            $r['chartOfHeadId'] = $ledgerId;
            $r['ledgerRunningBalance'] = $opening + ($debit - $credit);
            return $r;
        });
    }

    //
    public function getCommissionDetailsForDealer(
        ?string $startDate = null,
        ?string $endDate = null,
        int $dealerId,
        array $depotIds = [],
        int $categoryId = 5
    ): array {

        $sql = <<<'SQL'
WITH filtered AS (
    SELECT v.*
    FROM view_feed_order_summary v
    WHERE v.type = 'order'
      AND LOWER(COALESCE(v.order_status::text, '')) IN ('approved', 'valid', '1', '2')
      AND v.order_deleted_at IS NULL
      AND v."saleCategoryId" = :categoryId
      AND v."dealerId" = :dealerId

      AND (
            CAST(NULLIF(:startDate, '') AS date) IS NULL
            OR v."invoiceDate"::date >= CAST(NULLIF(:startDate, '') AS date)
          )
      AND (
            CAST(NULLIF(:endDate, '') AS date) IS NULL
            OR v."invoiceDate"::date <= CAST(NULLIF(:endDate, '') AS date)
          )
      AND (
            NULLIF(:depotIds, '') IS NULL
            OR v."salesPointId" = ANY(string_to_array(:depotIds, ',')::bigint[])
          )
),
commission_ids AS (
    SELECT
        c.id AS commission_id

    FROM commissions c

    WHERE c."dealerId" = :dealerId
      AND LOWER(TRIM(c.status::text)) = 'approved'

    ORDER BY c.id DESC
    LIMIT 1
)

SELECT
    cp."productId" AS product_id,

    -- ✅ SAFE product name (no missing column crash)
    MAX(
      COALESCE(
        NULLIF(to_jsonb(p)->>'productName',''),
        NULLIF(to_jsonb(p)->>'productname',''),
        NULLIF(to_jsonb(p)->>'name',''),
        NULLIF(to_jsonb(p)->>'Name',''),
        ('Product-' || cp."productId"::text)
      )
    ) AS product_name,

    SUM(COALESCE(NULLIF(to_jsonb(cp)->>'monthlyTargetQuantity','')::numeric, 0))::numeric AS monthly_target,
    SUM(COALESCE(NULLIF(to_jsonb(cp)->>'yearlyTargetQuantity','')::numeric, 0))::numeric  AS yearly_target,
    SUM(COALESCE(NULLIF(to_jsonb(cp)->>'incentiveCashBack','')::numeric, 0))::numeric      AS cash_back,

    -- ✅ CT Price breakdown (prefer currentProductAmount, fallback totalPrice if exists)
    SUM(
      COALESCE(
        NULLIF(to_jsonb(cp)->>'currentProductAmount','')::numeric,
        NULLIF(to_jsonb(cp)->>'totalPrice','')::numeric,
        0
      )
    )::numeric AS total_price

FROM commission_ids ci
JOIN commissions c
  ON c.id = ci.commission_id
JOIN commission_products cp
  ON cp."commissionId" = c.id
LEFT JOIN products p
  ON p.id = cp."productId"
WHERE LOWER(COALESCE(c.status::text, '')) IN ('approved', 'valid', '1', '2')

  -- ✅ productStatus safe (if column missing -> treated active)
  AND COALESCE(lower(NULLIF(to_jsonb(cp)->>'productStatus','')), 'active')
      IN ('active','approved','valid','1','2')

GROUP BY cp."productId"
ORDER BY product_name ASC;
SQL;

        $bindings = [
            'categoryId' => $categoryId,
            'dealerId'   => $dealerId,
            'startDate'  => $startDate ?? '',
            'endDate'    => $endDate ?? '',
            'depotIds'   => implode(',', array_map('intval', $depotIds)),
        ];

        $dbRows = DB::select($sql, $bindings);

        $items = collect($dbRows)->map(function ($r) {
            return [
                'productId'     => (int)($r->product_id ?? 0),
                'productName'   => (string)($r->product_name ?? ''),
                'monthlyTarget' => (float)($r->monthly_target ?? 0),
                'yearlyTarget'  => (float)($r->yearly_target ?? 0),
                'cashBack'      => (float)($r->cash_back ?? 0),
                'totalPrice'    => (float)($r->total_price ?? 0),
            ];
        })->values();

        $totals = [
            'monthlyTarget' => (float)$items->sum('monthlyTarget'),
            'yearlyTarget'  => (float)$items->sum('yearlyTarget'),
            'cashBack'      => (float)$items->sum('cashBack'),
            'totalPrice'    => (float)$items->sum('totalPrice'),
            'items'         => (int)$items->count(),
        ];

        return ['items' => $items, 'totals' => $totals];
    }

    ////


    public function getProductWiseSalesDetails(
        ?string $startDate,
        ?string $endDate,
        int $dealerId,
        array $depotIds = [],
        int $categoryId = 5
    ): array {
        $sql = <<<'SQL'
    WITH filtered AS (
        SELECT
            v.order_id,
            v.detail_id,
            v."productId" AS product_id,
            COALESCE(v.productname, 'Unknown') AS product_name,
            v."shortName" AS short_name,
            COALESCE(v.qty, 0)::numeric AS qty_kg,
            COALESCE(v."sizeOrWeight", 0)::numeric AS bag_weight,
            COALESCE(v."salePrice", 0)::numeric AS sale_price,
            COALESCE(v."totalAmount", 0)::numeric AS order_amount
        FROM view_feed_order_summary v
        WHERE v.type = 'order'
          AND LOWER(COALESCE(v.order_status::text, ''))
              IN ('approved', 'valid', '1', '2')
          AND v.order_deleted_at IS NULL
          AND v."dealerId" = :dealerId
          AND v."saleCategoryId" = :categoryId
          AND (
              CAST(NULLIF(:startDate, '') AS date) IS NULL
              OR v."invoiceDate"::date >=
                 CAST(NULLIF(:startDate, '') AS date)
          )
          AND (
              CAST(NULLIF(:endDate, '') AS date) IS NULL
              OR v."invoiceDate"::date <=
                 CAST(NULLIF(:endDate, '') AS date)
          )
          AND (
              NULLIF(:depotIds, '') IS NULL
              OR v."salesPointId" =
                 ANY(string_to_array(:depotIds, ',')::bigint[])
          )
    ),
    line_values AS (
        SELECT
            *,
            CASE
                WHEN bag_weight > 0
                THEN qty_kg / bag_weight
                ELSE 0::numeric
            END AS qty_bag,
            ROUND(
                CASE
                    WHEN bag_weight > 0
                    THEN qty_kg / bag_weight * sale_price
                    ELSE 0::numeric
                END,
                2
            ) AS original_amount
        FROM filtered
    ),
    order_values AS (
        SELECT
            *,
            MAX(order_amount) OVER (
                PARTITION BY order_id
            ) AS final_order_amount,

            SUM(original_amount) OVER (
                PARTITION BY order_id
            ) AS original_order_amount,

            ROW_NUMBER() OVER (
                PARTITION BY order_id
                ORDER BY detail_id DESC
            ) AS line_number
        FROM line_values
    ),
    adjusted_lines AS (
        SELECT
            *,
            CASE
                WHEN line_number = 1
                THEN original_amount +
                     (final_order_amount - original_order_amount)
                ELSE original_amount
            END AS adjusted_amount
        FROM order_values
    ),
    product_agg AS (
        SELECT
            product_id,
            MAX(product_name) AS product_name,
            MAX(short_name) AS short_name,
            COUNT(DISTINCT order_id) AS order_count,

            SUM(qty_kg) AS qty_kg,
            SUM(qty_bag) AS qty_bag,

            SUM(original_amount) AS original_amount,
            SUM(adjusted_amount) AS sale_amount,

            SUM(adjusted_amount - original_amount)
                AS rounding_adjustment,

            CASE
                WHEN SUM(qty_bag) <> 0
                THEN SUM(adjusted_amount) / SUM(qty_bag)
                ELSE 0::numeric
            END AS avg_sale_price
        FROM adjusted_lines
        GROUP BY product_id
    )
    SELECT
        p.*,
        COALESCE(
            SUM(p.sale_amount) OVER (), 0
        ) AS report_sale_amount
    FROM product_agg p
    ORDER BY p.sale_amount DESC, p.product_name ASC
    SQL;

        $records = DB::select($sql, [
            'dealerId' => $dealerId,
            'categoryId' => $categoryId,
            'startDate' => $startDate ?? '',
            'endDate' => $endDate ?? '',
            'depotIds' => implode(',', array_map('intval', $depotIds)),
        ]);

        $rows = collect($records)->map(function ($r) {
            return [
                'productId' => (int) $r->product_id,
                'productName' => $r->product_name,
                'shortName' => $r->short_name,
                'orderCount' => (int) $r->order_count,

                'qtyKg' => round((float) $r->qty_kg, 2),
                'qtyBag' => round((float) $r->qty_bag, 2),
                'qtyTon' => round((float) $r->qty_kg / 1000, 3),

                'avgSalePrice' => round(
                    (float) $r->avg_sale_price,
                    6
                ),

                'originalSaleAmount' =>
                round((float) $r->original_amount, 2),

                'roundingAdjustment' =>
                round((float) $r->rounding_adjustment, 2),

                'saleAmount' =>
                round((float) $r->sale_amount, 2),
            ];
        })->values();

        $productTotal = round(
            (float) $rows->sum('saleAmount'),
            2
        );

        $originalTotal = round(
            (float) $rows->sum('originalSaleAmount'),
            2
        );

        $reportTotal = round(
            (float) ($records[0]->report_sale_amount ?? 0),
            2
        );

        return [
            'rows' => $rows->all(),
            'totals' => [
                'productCount' => $rows->count(),
                'qtyKg' => round((float) $rows->sum('qtyKg'), 2),
                'qtyBag' => round((float) $rows->sum('qtyBag'), 2),
                'qtyTon' => round((float) $rows->sum('qtyTon'), 3),

                'originalSaleAmount' => $originalTotal,
                'roundingAdjustment' => round(
                    $productTotal - $originalTotal,
                    2
                ),

                'productSaleAmount' => $productTotal,
                'reportSaleAmount' => $reportTotal,
                'difference' => round(
                    $reportTotal - $productTotal,
                    2
                ),
            ],
        ];
    }


    ////


}
