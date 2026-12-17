<?php

namespace App\Services\Reports;

use App\Models\AccountLedgerName;
use App\Models\CompanyAndDealerBasedTransactionView;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CullBirdDealerSaleReportService
{
    private const CULL_BIRD_CATEGORY_ID = 3;
    private const CULL_BIRD_COMPANY_IDS = [3, 7];

    public function getSummary(
        ?string $startDate = null,
        ?string $endDate = null,
        array $dealerIds = [],
        array $depotIds = []
    ): array {
        $sql = <<<'SQL'
WITH filtered_orders AS (
    SELECT v.*
    FROM view_lb_order_summary v
    WHERE v.type = 'order'
    AND LOWER(COALESCE(v.order_status::text, ''))
    IN ('approved', 'valid', 'delivered', '1', '2')
      AND v.order_deleted_at IS NULL
      AND COALESCE(v."saleCategoryId", 0) = :cullBirdCategoryId
      AND COALESCE(v."companyId", 0) IN (:companyId1, :companyId2)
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

filtered_returns AS (
    SELECT vr.*
    FROM view_lb_sale_return vr
    LEFT JOIN lb_orders lo ON lo.id = vr."saleId"
    WHERE LOWER(COALESCE(vr.status::text, '')) IN ('approved', 'valid', '1', '2')
      AND COALESCE(vr."categoryId", 0) = :cullBirdCategoryId
      AND COALESCE(lo."companyId", 0) IN (:companyId1, :companyId2)
      AND (
            CAST(NULLIF(:startDate, '') AS date) IS NULL
            OR vr."invoiceDate"::date >= CAST(NULLIF(:startDate, '') AS date)
          )
      AND (
            CAST(NULLIF(:endDate, '') AS date) IS NULL
            OR vr."invoiceDate"::date <= CAST(NULLIF(:endDate, '') AS date)
          )
      AND (
            NULLIF(:dealerIds, '') IS NULL
            OR vr."dealerId" = ANY(string_to_array(:dealerIds, ',')::bigint[])
          )
      AND (
            NULLIF(:depotIds, '') IS NULL
            OR vr."salesPointId" = ANY(string_to_array(:depotIds, ',')::bigint[])
          )
),

dealer_last_date AS (
    SELECT x.dealer_id, MAX(x.report_date) AS report_date
    FROM (
        SELECT fo."dealerId" AS dealer_id, fo."invoiceDate"::date AS report_date
        FROM filtered_orders fo
        UNION ALL
        SELECT fr."dealerId" AS dealer_id, fr."invoiceDate"::date AS report_date
        FROM filtered_returns fr
    ) x
    GROUP BY x.dealer_id
),

order_header AS (
    SELECT DISTINCT ON (fo.order_id)
        fo.order_id AS doc_id,
        fo."dealerId" AS dealer_id,
        COALESCE(NULLIF(fo."totalAmount"::text, '')::numeric, 0) AS total_amount,
        COALESCE(NULLIF(fo."dueAmount"::text, '')::numeric, 0) AS due_amount
    FROM filtered_orders fo
    ORDER BY fo.order_id
),

return_header AS (
    SELECT DISTINCT ON (fr.return_id)
        fr.return_id AS doc_id,
        fr."dealerId" AS dealer_id,
        COALESCE(NULLIF(fr."totalReturnAmount"::text, '')::numeric, 0) AS total_amount,
        COALESCE(NULLIF(fr."totalReturnAmount"::text, '')::numeric, 0) AS due_amount
    FROM filtered_returns fr
    ORDER BY fr.return_id
),

order_qty AS (
    SELECT
        fo.order_id AS doc_id,

        SUM(
            COALESCE(
                NULLIF(fo.qty::text, '')::numeric,
                0
            )
        ) AS sale_qty,

        SUM(
            CASE
                WHEN pg_input_is_valid(
                    NULLIF(TRIM(fo.pcsqty::text), ''),
                    'numeric'
                )
                THEN NULLIF(
                    TRIM(fo.pcsqty::text),
                    ''
                )::numeric
                ELSE 0
            END
        ) AS sale_pcs

    FROM filtered_orders fo
    GROUP BY fo.order_id
),

return_qty AS (
    SELECT
        fr.return_id AS doc_id,

        SUM(
            ABS(
                COALESCE(
                    NULLIF(fr."rQty"::text, '')::numeric,
                    0
                )
            )
        ) AS return_qty,

        SUM(
            CASE
                WHEN pg_input_is_valid(
                    NULLIF(TRIM(fr."rPcsQty"::text), ''),
                    'numeric'
                )
                THEN ABS(
                    NULLIF(
                        TRIM(fr."rPcsQty"::text),
                        ''
                    )::numeric
                )
                ELSE 0
            END
        ) AS return_pcs

    FROM filtered_returns fr
    GROUP BY fr.return_id
),

sales_agg AS (
    SELECT
        z.dealer_id,
        SUM(z.signed_qty)::numeric AS total_sale_qty,
        SUM(z.signed_pcs)::numeric AS total_sale_pcs,
        SUM(z.signed_amount)::numeric AS total_sale_amount,
        SUM(z.signed_due)::numeric AS due_amount
    FROM (
        SELECT
            oh.dealer_id,
            COALESCE(oq.sale_qty, 0) AS signed_qty,
            COALESCE(oq.sale_pcs, 0) AS signed_pcs,
            COALESCE(oh.total_amount, 0) AS signed_amount,
            COALESCE(oh.due_amount, 0) AS signed_due
        FROM order_header oh
        LEFT JOIN order_qty oq ON oq.doc_id = oh.doc_id

        UNION ALL

        SELECT
            rh.dealer_id,
            -1 * COALESCE(rq.return_qty, 0) AS signed_qty,
            -1 * COALESCE(rq.return_pcs, 0) AS signed_pcs,
            -1 * COALESCE(rh.total_amount, 0) AS signed_amount,
            -1 * COALESCE(rh.due_amount, 0) AS signed_due
        FROM return_header rh
        LEFT JOIN return_qty rq ON rq.doc_id = rh.doc_id
    ) z
    GROUP BY z.dealer_id
),

load_point_agg AS (
    SELECT
        fo."dealerId" AS dealer_id,

        string_agg(
            DISTINCT COALESCE(
                NULLIF(fo.salespointname, ''),
                'Depot'
            ),
            ', '
        ) AS load_point

    FROM filtered_orders fo
    GROUP BY fo."dealerId"
),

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
            fo."dealerId" AS dealer_id,
            sef."employeeId" AS employee_id,
            sef."employeeName" AS employee_name

        FROM filtered_orders fo

        INNER JOIN sales_employees_flat sef
            ON sef."employeeId"::text = fo."salesPerson"::text

        WHERE fo."salesPerson" IS NOT NULL
          AND NULLIF(
                BTRIM(
                    COALESCE(sef."employeeName", '')
                ),
                ''
              ) IS NOT NULL
    ) sp

    GROUP BY sp.dealer_id
),

payment_base AS (
    SELECT
        COALESCE(
            NULLIF(to_jsonb(p)->>'chartOfHeadId', ''),
            NULLIF(to_jsonb(p)->>'chartofheadid', '')
        )::bigint AS dealer_id,
        COALESCE(
            NULLIF(to_jsonb(p)->>'companyId', ''),
            NULLIF(to_jsonb(p)->>'companyid', '')
        )::bigint AS company_id,
        COALESCE(
            NULLIF(to_jsonb(p)->>'companyName', ''),
            NULLIF(to_jsonb(p)->>'companyname', ''),
            ''
        ) AS company_name,
        COALESCE(NULLIF(to_jsonb(p)->>'amount', '')::numeric, 0) AS amount,
        NULLIF(
            COALESCE(
                NULLIF(to_jsonb(p)->>'recDate', ''),
                NULLIF(to_jsonb(p)->>'recdate', '')
            ),
            ''
        )::date AS rec_date,
        LOWER(COALESCE(NULLIF(to_jsonb(p)->>'status', ''), '')) AS status_text,
        p.deleted_at
    FROM view_payment_receive_infos p
),

payment_agg AS (
    SELECT
        pb.dealer_id,
        pb.company_id,
        MAX(pb.company_name) AS company_name,
        SUM(pb.amount)::numeric AS received_amount
    FROM payment_base pb
    WHERE pb.deleted_at IS NULL
      AND pb.dealer_id IS NOT NULL
      AND pb.status_text IN ('approved', 'valid', '1', '2')
      AND pb.company_id IN (:companyId1, :companyId2)
      AND (
            CAST(NULLIF(:startDate, '') AS date) IS NULL
            OR pb.rec_date >= CAST(NULLIF(:startDate, '') AS date)
          )
      AND (
            CAST(NULLIF(:endDate, '') AS date) IS NULL
            OR pb.rec_date <= CAST(NULLIF(:endDate, '') AS date)
          )
      AND (
            NULLIF(:dealerIds, '') IS NULL
            OR pb.dealer_id = ANY(string_to_array(:dealerIds, ',')::bigint[])
          )
    GROUP BY pb.dealer_id, pb.company_id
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
    dv.dealer_id AS dealer_id,
    dv."tradeName" AS trade_name,
    COALESCE(lpa.load_point, '-') AS load_point,
    COALESCE(dv."dueLimit", 0)::numeric AS due_limit,
    dld.report_date AS report_date,
    COALESCE(sa.total_sale_qty, 0) AS total_sale_qty,
    COALESCE(sa.total_sale_pcs, 0) AS total_sale_pcs,
    COALESCE(sa.total_sale_amount, 0) AS total_sale_amount,
    COALESCE(sa.due_amount, 0) AS due_amount,
    COALESCE(dal.current_balance, 0)::numeric AS current_balance,
    COALESCE(pj.company_wise_received, '[]'::jsonb) AS company_wise_received,
    COALESCE(
    spa.sales_persons,
    '[]'::jsonb
) AS sales_persons
FROM sales_agg sa
INNER JOIN dealer_view dv ON dv.dealer_id = sa.dealer_id
LEFT JOIN LATERAL (
    SELECT d.current_balance
    FROM dealer_account_ledger_view d
    WHERE d."dealerId" = sa.dealer_id
    ORDER BY d."chartOfHeadId" ASC
    LIMIT 1
) dal ON TRUE
LEFT JOIN payment_json pj ON pj.dealer_id = sa.dealer_id
LEFT JOIN sales_person_agg spa
    ON spa.dealer_id = sa.dealer_id
LEFT JOIN dealer_last_date dld ON dld.dealer_id = sa.dealer_id
LEFT JOIN load_point_agg lpa ON lpa.dealer_id = sa.dealer_id
ORDER BY dv."tradeName" ASC
SQL;

        $bindings = [
            'startDate'          => $startDate ?? '',
            'endDate'            => $endDate ?? '',
            'dealerIds'          => implode(',', array_map('intval', $dealerIds)),
            'depotIds'           => implode(',', array_map('intval', $depotIds)),
            'cullBirdCategoryId' => self::CULL_BIRD_CATEGORY_ID,
            'companyId1'         => self::CULL_BIRD_COMPANY_IDS[0],
            'companyId2'         => self::CULL_BIRD_COMPANY_IDS[1],
        ];

        $dbRows = DB::select($sql, $bindings);

        $rows = collect($dbRows)->map(function ($row) {
            $companyWise = $row->company_wise_received ?? [];

            if (is_string($companyWise)) {
                $companyWise = json_decode($companyWise, true) ?: [];
            } elseif (is_object($companyWise)) {
                $companyWise = json_decode(json_encode($companyWise), true) ?: [];
            } elseif (!is_array($companyWise)) {
                $companyWise = [];
            }

            // $companyTotal = collect($companyWise)
            //     ->sum(fn ($item) => (float) ($item['amount'] ?? 0));

            // return [
            //     'dealerId'                 => (int) $row->dealer_id,
            //     'tradeName'                => (string) $row->trade_name,
            //     'loadPoint'                => $row->load_point ?? '-',
            //     'dueLimit'                 => (float) $row->due_limit,
            //     'reportDate'               => $row->report_date ? (string) $row->report_date : null,
            //     'totalSaleQty'             => round((float) $row->total_sale_qty, 2),
            //     'totalSalePcs'             => round((float) $row->total_sale_pcs, 2),
            //     'totalSaleAmount'          => (float) $row->total_sale_amount,
            //     'dueAmount'                => (float) $row->due_amount,
            //     'currentBalance'           => (float) $row->current_balance,
            //     'companyWiseReceived'      => $companyWise,
            //     'companyWiseReceivedTotal' => (float) $companyTotal,
            // ];
            $companyTotal = collect($companyWise)
                ->sum(fn($item) => (float) ($item['amount'] ?? 0));

            $salesPersons = $row->sales_persons ?? [];

            if (is_string($salesPersons)) {
                $salesPersons = json_decode(
                    $salesPersons,
                    true
                ) ?: [];
            } elseif (is_object($salesPersons)) {
                $salesPersons = json_decode(
                    json_encode($salesPersons),
                    true
                ) ?: [];
            } elseif (!is_array($salesPersons)) {
                $salesPersons = [];
            }

            /*
        |--------------------------------------------------------------------------
        | Date Range Due Amount
        |--------------------------------------------------------------------------
        |
        | Due Amount = Sale Amount - PR Total
        |
        | Sale Amount:
        |   selected invoiceDate range-এর sale/return adjusted amount
        |
        | PR Total:
        |   selected recDate range-এর Cull Bird payment receive
        |
        */

            $totalSaleAmount = (float) (
                $row->total_sale_amount ?? 0
            );

            $dateRangeDueAmount =
                $totalSaleAmount
                - (float) $companyTotal;

            return [
                'dealerId'                 => (int) $row->dealer_id,
                'tradeName'                => (string) $row->trade_name,
                'loadPoint'                => $row->load_point ?? '-',
                'dueLimit'                 => (float) $row->due_limit,

                'reportDate'               => $row->report_date
                    ? (string) $row->report_date
                    : null,

                'totalSaleQty'             => round(
                    (float) $row->total_sale_qty,
                    2
                ),

                'totalSalePcs'             => round(
                    (float) $row->total_sale_pcs,
                    2
                ),

                'totalSaleAmount'          => $totalSaleAmount,

                'dueAmount'                => $dateRangeDueAmount,

                'currentBalance'           => (float) $row->current_balance,

                'companyWiseReceived'      => $companyWise,

                'companyWiseReceivedTotal' => (float) $companyTotal,

                'salesPersons'             => $salesPersons,
            ];
        })->values();

        $rows = $this->attachLedgerRunningBalance($rows, $endDate);
        $totals = $this->buildTotals($rows);

        return ['rows' => $rows, 'totals' => $totals];
    }

    private function buildTotals(Collection $rows): array
    {
        return [
            'dealers'                  => $rows->count(),
            'totalSaleQty'             => round((float) $rows->sum('totalSaleQty'), 2),
            'totalSalePcs'             => round((float) $rows->sum('totalSalePcs'), 2),
            'totalSaleAmount'          => (float) $rows->sum('totalSaleAmount'),
            'dueAmount'                => (float) $rows->sum('dueAmount'),
            'dueLimitTotal'            => (float) $rows->sum('dueLimit'),
            'currentBalance'           => (float) $rows->sum('currentBalance'),
            'companyWiseReceivedTotal' => (float) $rows->sum('companyWiseReceivedTotal'),
            'ledgerRunningBalance'     => (float) $rows->sum('ledgerRunningBalance'),
        ];
    }

    private function attachLedgerRunningBalance(Collection $rows, ?string $endDate): Collection
    {
        $end = $endDate ?: now()->toDateString();

        $dealerIds = $rows->pluck('dealerId')->filter()->unique()->values();
        if ($dealerIds->isEmpty()) {
            return $rows;
        }

        $ledgers = AccountLedgerName::query()
            ->select('id', 'partyId', 'opening_balance', 'current_balance', 'partyType', 'name')
            ->whereIn('partyId', $dealerIds->all())
            ->where('partyType', 'D')
            ->orderBy('id', 'asc')
            ->get();

        $dealerToLedger = [];
        foreach ($ledgers as $ledger) {
            $dealerId = (int) $ledger->partyId;

            if (!isset($dealerToLedger[$dealerId])) {
                $dealerToLedger[$dealerId] = [
                    'ledgerId'       => (int) $ledger->id,
                    'opening'        => (float) ($ledger->opening_balance ?? 0),
                    'currentBalance' => (float) ($ledger->current_balance ?? 0),
                    'name'           => (string) ($ledger->name ?? ''),
                ];
            }
        }

        $ledgerIds = array_values(array_unique(array_map(
            fn($item) => $item['ledgerId'],
            $dealerToLedger
        )));

        if (!count($ledgerIds)) {
            return $rows->map(function ($row) {
                $row['chartOfHeadId'] = null;
                $row['ledgerRunningBalance'] = null;
                return $row;
            });
        }

        $txSums = CompanyAndDealerBasedTransactionView::query()
            ->select(
                'chartOfHeadId',
                DB::raw('COALESCE(SUM(debit), 0) AS debit_sum'),
                DB::raw('COALESCE(SUM(credit), 0) AS credit_sum')
            )
            ->whereIn('chartOfHeadId', $ledgerIds)
            ->whereDate('voucherDate', '<=', $end)
            ->whereIn('companyId', self::CULL_BIRD_COMPANY_IDS)
            ->groupBy('chartOfHeadId')
            ->get()
            ->keyBy('chartOfHeadId');

        return $rows->map(function ($row) use ($dealerToLedger, $txSums) {
            $dealerId = (int) ($row['dealerId'] ?? 0);

            if (!isset($dealerToLedger[$dealerId])) {
                $row['chartOfHeadId'] = null;
                $row['ledgerRunningBalance'] = null;
                return $row;
            }

            $ledgerId = $dealerToLedger[$dealerId]['ledgerId'];
            $opening = $dealerToLedger[$dealerId]['opening'];

            $sum = $txSums->get($ledgerId);
            $debit = $sum ? (float) $sum->debit_sum : 0;
            $credit = $sum ? (float) $sum->credit_sum : 0;

            $calculated = $opening + ($debit - $credit);

            if (!$sum && isset($row['currentBalance'])) {
                $calculated = (float) $row['currentBalance'];
            }

            $row['chartOfHeadId'] = $ledgerId;
            $row['ledgerRunningBalance'] = $calculated;

            return $row;
        });
    }
}
