<?php

namespace App\Services\Reports;

use App\Models\AccountLedgerName;
use App\Models\CompanyAndDealerBasedTransactionView;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ChicksDealerSaleReportService
{
    private const CHICKS_COMPANY_ID = 3;

    public function getSummary(
        ?string $startDate = null,
        ?string $endDate = null,
        array $dealerIds = [],
        array $depotIds = []
    ): array {
        $sql = <<<'SQL'
WITH filtered_orders AS (
    SELECT v.*
    FROM view_chicks_sales_summary v
    WHERE LOWER(COALESCE(v.status::text, '')) IN ('approved', 'valid', '1', '2')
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
            OR v."dealerId"::bigint = ANY(string_to_array(:dealerIds, ',')::bigint[])
          )
      AND (
            NULLIF(:depotIds, '') IS NULL
            OR v."salesPointId"::bigint = ANY(string_to_array(:depotIds, ',')::bigint[])
          )
),

filtered_returns AS (
    SELECT vr.*
    FROM view_chicks_sale_return vr
    WHERE LOWER(COALESCE(vr.status::text, '')) IN ('approved', 'valid', '1', '2')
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
            OR vr."dealerId"::bigint = ANY(string_to_array(:dealerIds, ',')::bigint[])
          )
      AND (
            NULLIF(:depotIds, '') IS NULL
            OR vr."salesPointId"::bigint = ANY(string_to_array(:depotIds, ',')::bigint[])
          )
),

dealer_last_date AS (
    SELECT
        x.dealer_id,
        MAX(x.report_date) AS report_date
    FROM (
        SELECT fo."dealerId"::bigint AS dealer_id, fo."invoiceDate"::date AS report_date
        FROM filtered_orders fo

        UNION ALL

        SELECT fr."dealerId"::bigint AS dealer_id, fr."invoiceDate"::date AS report_date
        FROM filtered_returns fr
    ) x
    GROUP BY x.dealer_id
),

order_header AS (
    SELECT DISTINCT ON (fo.id)
        fo.id AS doc_id,
        fo."dealerId"::bigint AS dealer_id,
        COALESCE(NULLIF(fo."totalAmount"::text, '')::numeric, 0) AS total_amount,
        COALESCE(NULLIF(fo."dueAmount"::text, '')::numeric, 0)   AS due_amount
    FROM filtered_orders fo
    ORDER BY fo.id
),

return_header AS (
    SELECT DISTINCT ON (fr.return_id)
        fr.return_id AS doc_id,
        fr."dealerId"::bigint AS dealer_id,
        COALESCE(NULLIF(fr."totalReturnAmount"::text, '')::numeric, 0) AS total_amount,
        COALESCE(NULLIF(fr."totalReturnAmount"::text, '')::numeric, 0) AS due_amount
    FROM filtered_returns fr
    ORDER BY fr.return_id
),

order_qty AS (
    SELECT
        fo.id AS doc_id,
        SUM(COALESCE(NULLIF(fo."saleQty"::text, '')::numeric, 0)) AS sale_qty
    FROM filtered_orders fo
    GROUP BY fo.id
),

return_qty AS (
    SELECT
        fr.return_id AS doc_id,
        SUM(COALESCE(NULLIF(fr."rQty"::text, '')::numeric, 0)) AS return_qty
    FROM filtered_returns fr
    GROUP BY fr.return_id
),

sales_agg AS (
    SELECT
        z.dealer_id,
        SUM(z.signed_qty)::numeric    AS total_sale_qty,
        SUM(z.signed_amount)::numeric AS total_sale_amount,
        SUM(z.signed_due)::numeric    AS due_amount
    FROM (
        SELECT
            oh.dealer_id,
            COALESCE(oq.sale_qty, 0)     AS signed_qty,
            COALESCE(oh.total_amount, 0) AS signed_amount,
            COALESCE(oh.due_amount, 0)   AS signed_due
        FROM order_header oh
        LEFT JOIN order_qty oq ON oq.doc_id = oh.doc_id

        UNION ALL

        SELECT
            rh.dealer_id,
            -1 * COALESCE(rq.return_qty, 0)   AS signed_qty,
            -1 * COALESCE(rh.total_amount, 0) AS signed_amount,
            -1 * COALESCE(rh.due_amount, 0)   AS signed_due
        FROM return_header rh
        LEFT JOIN return_qty rq ON rq.doc_id = rh.doc_id
    ) z
    GROUP BY z.dealer_id
),

load_point_agg AS (
    SELECT
        fo."dealerId"::bigint AS dealer_id,
        string_agg(
            DISTINCT COALESCE(
                NULLIF(to_jsonb(fo)->>'salespointname', ''),
                NULLIF(to_jsonb(fo)->>'salesPointName', ''),
                '-'
            ),
            ', '
        ) AS load_point
    FROM filtered_orders fo
    GROUP BY fo."dealerId"::bigint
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
            fo."dealerId"::bigint AS dealer_id,
            sef."employeeId" AS employee_id,
            sef."employeeName" AS employee_name

        FROM filtered_orders fo

        INNER JOIN sales_employees_flat sef
            ON sef.id::text = fo."salesPerson"::text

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

payment_agg AS (
    SELECT
        p."chartOfHeadId"::bigint AS dealer_id,
        p."companyId"             AS company_id,
        MAX(
            COALESCE(
                NULLIF(to_jsonb(p)->>'companyname', ''),
                NULLIF(to_jsonb(p)->>'companyName', ''),
                ''
            )
        ) AS company_name,
        SUM(COALESCE(p.amount, 0))::numeric AS received_amount
    FROM view_payment_receive_infos p
    WHERE p.deleted_at IS NULL
      AND LOWER(COALESCE(p.status::text, '')) IN ('approved', 'valid', '1', '2')
      AND (
            LOWER(
                COALESCE(
                    NULLIF(to_jsonb(p)->>'paymentforname', ''),
                    NULLIF(to_jsonb(p)->>'paymentForName', ''),
                    ''
                )
            ) = 'chicks'
            OR LOWER(
                COALESCE(
                    NULLIF(to_jsonb(p)->>'invoicetype', ''),
                    NULLIF(to_jsonb(p)->>'invoiceType', ''),
                    ''
                )
            ) = 'chicks'
            OR LOWER(COALESCE(NULLIF(to_jsonb(p)->>'note', ''), '')) LIKE '%chicks%'
          )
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
            OR p."chartOfHeadId"::bigint = ANY(string_to_array(:dealerIds, ',')::bigint[])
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
    d.id AS dealer_id,
    d."tradeName" AS trade_name,
    COALESCE(lpa.load_point, '-') AS load_point,
    COALESCE(d."dueLimit", 0)::numeric AS due_limit,
    dld.report_date AS report_date,
    COALESCE(sa.total_sale_qty, 0) AS total_sale_qty,
    COALESCE(sa.total_sale_amount, 0) AS total_sale_amount,
    COALESCE(sa.due_amount, 0) AS due_amount,
    COALESCE(pj.company_wise_received, '[]'::jsonb) AS company_wise_received,
    COALESCE(
    spa.sales_persons,
    '[]'::jsonb
) AS sales_persons

FROM sales_agg sa
INNER JOIN dealers d
    ON d.id = sa.dealer_id
LEFT JOIN payment_json pj
    ON pj.dealer_id = sa.dealer_id
LEFT JOIN sales_person_agg spa
    ON spa.dealer_id = sa.dealer_id
LEFT JOIN dealer_last_date dld
    ON dld.dealer_id = sa.dealer_id
LEFT JOIN load_point_agg lpa
    ON lpa.dealer_id = sa.dealer_id
ORDER BY d."tradeName" ASC
SQL;

        $bindings = [
            'startDate' => $startDate ?? '',
            'endDate'   => $endDate ?? '',
            'dealerIds' => implode(',', array_map('intval', $dealerIds)),
            'depotIds'  => implode(',', array_map('intval', $depotIds)),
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

            // $companyTotal = collect($companyWise)->sum(
            //     fn ($x) => (float) ($x['amount'] ?? 0)
            // );

            // return [
            //     'dealerId'                 => (int) $r->dealer_id,
            //     'tradeName'                => (string) $r->trade_name,
            //     'loadPoint'                => $r->load_point ?? '-',
            //     'dueLimit'                 => (float) $r->due_limit,
            //     'reportDate'               => $r->report_date ? (string) $r->report_date : null,
            //     'totalSaleQty'             => round((float) $r->total_sale_qty, 2),
            //     'totalSaleAmount'          => (float) $r->total_sale_amount,
            //     'dueAmount'                => (float) $r->due_amount,
            //     'companyWiseReceived'      => $companyWise,
            //     'companyWiseReceivedTotal' => (float) $companyTotal,
            //     'currentBalance'           => 0,
            //     'ledgerRunningBalance'     => 0,
            // ];
            $companyTotal = collect($companyWise)->sum(
                fn($x) => (float) ($x['amount'] ?? 0)
            );

            $salesPersons = $r->sales_persons ?? [];

            if (is_string($salesPersons)) {

                $salesPersons =
                    json_decode(
                        $salesPersons,
                        true
                    ) ?: [];
            } elseif (is_object($salesPersons)) {

                $salesPersons =
                    json_decode(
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
            |   selected recDate range-এর Chicks payment receive
            |
            */

            $totalSaleAmount = (float) (
                $r->total_sale_amount ?? 0
            );

            $dateRangeDueAmount =
                $totalSaleAmount
                - (float) $companyTotal;

            return [
                'dealerId'                 => (int) $r->dealer_id,
                'tradeName'                => (string) $r->trade_name,
                'loadPoint'                => $r->load_point ?? '-',
                'dueLimit'                 => (float) $r->due_limit,
                'reportDate'               => $r->report_date
                    ? (string) $r->report_date
                    : null,

                'totalSaleQty'             => round(
                    (float) $r->total_sale_qty,
                    2
                ),

                'totalSaleAmount'          => $totalSaleAmount,

                'dueAmount'                => $dateRangeDueAmount,

                'companyWiseReceived'      => $companyWise,

                'companyWiseReceivedTotal' => (float) $companyTotal,

                'salesPersons' => $salesPersons,

                'currentBalance'           => 0,

                'ledgerRunningBalance'     => 0,
            ];
        })->values();

        $rows = $this->attachChicksLedgerBalances($rows, $endDate);
        $totals = $this->buildTotals($rows);

        return [
            'rows'   => $rows,
            'totals' => $totals,
        ];
    }

    private function buildTotals(Collection $rows): array
    {
        return [
            'dealers'                  => $rows->count(),
            'totalSaleQty'             => round((float) $rows->sum('totalSaleQty'), 2),
            'totalSaleAmount'          => (float) $rows->sum('totalSaleAmount'),
            'dueAmount'                => (float) $rows->sum('dueAmount'),
            'dueLimitTotal'            => (float) $rows->sum('dueLimit'),
            'currentBalance'           => (float) $rows->sum('currentBalance'),
            'companyWiseReceivedTotal' => (float) $rows->sum('companyWiseReceivedTotal'),
            'ledgerRunningBalance'     => (float) $rows->sum('ledgerRunningBalance'),
        ];
    }

    // private function attachChicksLedgerBalances(Collection $rows, ?string $endDate): Collection
    // {
    //     $end = $endDate ?: now()->toDateString();

    //     $dealerIds = $rows->pluck('dealerId')->filter()->unique()->values();
    //     if ($dealerIds->isEmpty()) {
    //         return $rows;
    //     }

    //     $ledgers = AccountLedgerName::query()
    //         ->select(
    //             'id',
    //             'partyId',
    //             'partyType',
    //             'name',
    //             'othersPCurrentBalance',
    //             'chicksCurrentBalance'
    //         )
    //         ->whereIn('partyId', $dealerIds->all())
    //         ->where('partyType', 'D')
    //         ->orderBy('id', 'asc')
    //         ->get();

    //     $dealerToLedger = [];
    //     foreach ($ledgers as $l) {
    //         $did = (int) $l->partyId;

    //         if (!isset($dealerToLedger[$did])) {
    //             $dealerToLedger[$did] = [
    //                 'ledgerId'      => (int) $l->id,
    //                 'openingChicks' => (float) ($l->othersPCurrentBalance ?? 0),
    //                 'currentChicks' => (float) ($l->chicksCurrentBalance ?? 0),
    //                 'name'          => (string) ($l->name ?? ''),
    //             ];
    //         }
    //     }

    //     $ledgerIds = array_values(array_unique(array_map(fn ($x) => $x['ledgerId'], $dealerToLedger)));

    //     if (!count($ledgerIds)) {
    //         return $rows->map(fn ($r) => array_merge($r, [
    //             'currentBalance'       => 0,
    //             'ledgerRunningBalance' => 0,
    //         ]));
    //     }

    //     $txSums = CompanyAndDealerBasedTransactionView::query()
    //         ->select(
    //             'chartOfHeadId',
    //             DB::raw('COALESCE(SUM(debit),0) AS debit_sum'),
    //             DB::raw('COALESCE(SUM(credit),0) AS credit_sum')
    //         )
    //         ->whereIn('chartOfHeadId', $ledgerIds)
    //         ->whereDate('voucherDate', '<=', $end)
    //         ->where(function ($w) {
    //             $w->where('companyId', self::CHICKS_COMPANY_ID)
    //               ->orWhere(function ($w2) {
    //                   $w2->whereNull('companyId')
    //                      ->where('voucherType', 'ilike', 'Chicks%');
    //               });
    //         })
    //         ->groupBy('chartOfHeadId')
    //         ->get()
    //         ->keyBy('chartOfHeadId');

    //     return $rows->map(function ($r) use ($dealerToLedger, $txSums) {
    //         $dealerId = (int) ($r['dealerId'] ?? 0);

    //         if (!isset($dealerToLedger[$dealerId])) {
    //             $r['currentBalance'] = 0;
    //             $r['ledgerRunningBalance'] = 0;
    //             return $r;
    //         }

    //         $ledgerId = $dealerToLedger[$dealerId]['ledgerId'];
    //         $opening  = $dealerToLedger[$dealerId]['openingChicks'];
    //         $current  = $dealerToLedger[$dealerId]['currentChicks'];

    //         $sum = $txSums->get($ledgerId);
    //         $debit  = $sum ? (float) $sum->debit_sum : 0;
    //         $credit = $sum ? (float) $sum->credit_sum : 0;

    //         $running = $opening + ($debit - $credit);

    //         if (!$sum) {
    //             $running = $current;
    //         }

    //         $r['currentBalance'] = $current;
    //         $r['ledgerRunningBalance'] = $running;

    //         return $r;
    //     });
    // }


    private function attachChicksLedgerBalances(Collection $rows, ?string $endDate): Collection
    {
        $end = $endDate ?: now()->toDateString();

        $dealerIds = $rows->pluck('dealerId')->filter()->unique()->values();
        if ($dealerIds->isEmpty()) {
            return $rows;
        }

        $ledgers = AccountLedgerName::query()
            ->select(
                'id',
                'partyId',
                'partyType',
                'name',
                'othersPCurrentBalance',
                'chicksCurrentBalance'
            )
            ->whereIn('partyId', $dealerIds->all())
            ->where('partyType', 'D')
            ->orderBy('id', 'asc')
            ->get();

        $dealerToLedger = [];
        foreach ($ledgers as $l) {
            $did = (int) $l->partyId;

            if (!isset($dealerToLedger[$did])) {
                $dealerToLedger[$did] = [
                    'ledgerId'      => (int) $l->id,
                    'openingChicks' => (float) ($l->othersPCurrentBalance ?? 0),
                    'currentChicks' => (float) ($l->chicksCurrentBalance ?? 0),
                    'name'          => (string) ($l->name ?? ''),
                ];
            }
        }

        $ledgerIds = array_values(array_unique(array_map(fn($x) => $x['ledgerId'], $dealerToLedger)));

        if (!count($ledgerIds)) {
            return $rows->map(fn($r) => array_merge($r, [
                'chartOfHeadId'       => null,
                'currentBalance'      => 0,
                'ledgerRunningBalance' => 0,
            ]));
        }

        $txSums = CompanyAndDealerBasedTransactionView::query()
            ->select(
                'chartOfHeadId',
                DB::raw('COALESCE(SUM(debit),0) AS debit_sum'),
                DB::raw('COALESCE(SUM(credit),0) AS credit_sum')
            )
            ->whereIn('chartOfHeadId', $ledgerIds)
            ->whereDate('voucherDate', '<=', $end)
            ->where(function ($w) {
                $w->where('companyId', self::CHICKS_COMPANY_ID)
                    ->orWhere(function ($w2) {
                        $w2->whereNull('companyId')
                            ->where('voucherType', 'ilike', 'Chicks%');
                    });
            })
            ->groupBy('chartOfHeadId')
            ->get()
            ->keyBy('chartOfHeadId');

        return $rows->map(function ($r) use ($dealerToLedger, $txSums) {
            $dealerId = (int) ($r['dealerId'] ?? 0);

            if (!isset($dealerToLedger[$dealerId])) {
                $r['chartOfHeadId'] = null;
                $r['currentBalance'] = 0;
                $r['ledgerRunningBalance'] = 0;
                return $r;
            }

            $ledgerId = $dealerToLedger[$dealerId]['ledgerId'];
            $opening  = $dealerToLedger[$dealerId]['openingChicks'];
            $current  = $dealerToLedger[$dealerId]['currentChicks'];

            $sum = $txSums->get($ledgerId);
            $debit  = $sum ? (float) $sum->debit_sum : 0;
            $credit = $sum ? (float) $sum->credit_sum : 0;

            $running = $opening + ($debit - $credit);

            if (!$sum) {
                $running = $current;
            }

            $r['chartOfHeadId'] = $ledgerId;
            $r['currentBalance'] = $current;
            $r['ledgerRunningBalance'] = $running;

            return $r;
        });
    }
}
