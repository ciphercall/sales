<?php

namespace App\Services\Reports;

use Illuminate\Support\Facades\DB;

class PaymentPerformanceService
{
    private const PAY_VIEW = 'view_payment_receive_infos';

    private array $columnMapCache = [];

    /**
     * @param string $startAt 'YYYY-MM-DD HH:MM:SS'
     * @param string $endAt   'YYYY-MM-DD HH:MM:SS'
     * @param int|null $companyId
     * @param array $paymentForNames e.g. ['Feed'], ['Egg'], ['Chicks']
     */
    public function summarize(string $startAt, string $endAt, ?int $companyId = null, array $paymentForNames = []): array
    {
        if (!$this->relationExists(self::PAY_VIEW)) {
            return ['payment_amount' => 0, 'payment_count' => 0];
        }

        // columns
        $statusCol         = $this->pickColumn(self::PAY_VIEW, ['status']);
        $dateCol           = $this->pickColumn(self::PAY_VIEW, ['recDate', 'recdate', 'rec_date']);
        $amountCol         = $this->pickColumn(self::PAY_VIEW, ['amount']);
        $companyCol        = $this->pickColumn(self::PAY_VIEW, ['companyId', 'companyid', 'company_id']);
        $deletedCol        = $this->pickColumn(self::PAY_VIEW, ['deleted_at']);
        $paymentForNameCol = $this->pickColumn(self::PAY_VIEW, ['paymentForName', 'paymentforname']);

        if (!$statusCol || !$dateCol || !$amountCol) {
            return ['payment_amount' => 0, 'payment_count' => 0];
        }

        // normalize paymentForNames
        $paymentForNames = is_array($paymentForNames) ? $paymentForNames : [$paymentForNames];
        $paymentForNames = array_values(array_unique(array_filter(array_map(function ($v) {
            $v = trim((string)$v);
            return $v === '' ? null : strtolower($v);
        }, $paymentForNames))));

        $q = DB::table(self::PAY_VIEW . ' as v');

        //  approved filter: supports status=1 OR status='approved'
        $q->whereRaw(
            "TRIM(LOWER(COALESCE(" . $this->ref('v', $statusCol) . "::text, ''))) IN ('approved','1')"
        );

        // date range
        $q->whereRaw(
            $this->ref('v', $dateCol) . " >= ? AND " . $this->ref('v', $dateCol) . " <= ?",
            [$startAt, $endAt]
        );

        if ($deletedCol) {
            $q->whereRaw($this->ref('v', $deletedCol) . " IS NULL");
        }

        // company filter (strict)
        if (!is_null($companyId)) {
            if ($companyCol) {
                $q->whereRaw($this->ref('v', $companyCol) . " = ?", [(int)$companyId]);
            } else {
                $q->whereRaw("1=0");
            }
        }

        // paymentForName filter (Egg/Feed/Chicks)
        if (!empty($paymentForNames)) {
            if ($paymentForNameCol) {
                $ph = implode(',', array_fill(0, count($paymentForNames), '?'));
                $q->whereRaw(
                    "LOWER(TRIM(COALESCE(" . $this->ref('v', $paymentForNameCol) . "::text, ''))) IN ($ph)",
                    $paymentForNames
                );
            } else {
                $q->whereRaw("1=0");
            }
        }

        $amountExpr = $this->num($this->ref('v', $amountCol));

        $row = $q->selectRaw("
            COALESCE(SUM($amountExpr), 0) AS payment_amount,
            COALESCE(COUNT(*), 0) AS payment_count
        ")->first();

        return [
            'payment_amount' => (float)($row->payment_amount ?? 0),
            'payment_count'  => (int)($row->payment_count ?? 0),
        ];
    }

    // ---------------- helpers ----------------

    private function relationExists(string $relation): bool
    {
        $row = DB::selectOne("
            SELECT EXISTS (
                SELECT 1
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = current_schema()
                  AND c.relname = ?
                  AND c.relkind IN ('r','p','v','m')
            ) AS ok
        ", [$relation]);

        return (bool)($row->ok ?? false);
    }

    private function columnMap(string $table): array
    {
        if (array_key_exists($table, $this->columnMapCache)) {
            return $this->columnMapCache[$table];
        }

        if (!$this->relationExists($table)) {
            return $this->columnMapCache[$table] = [];
        }

        $rows = DB::select("
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = ?
            ORDER BY ordinal_position
        ", [$table]);

        $map = [];
        foreach ($rows as $r) {
            $col = (string)$r->column_name;
            $map[strtolower($col)] = $col;
        }

        return $this->columnMapCache[$table] = $map;
    }

    private function pickColumn(string $table, array $candidates): ?string
    {
        $map = $this->columnMap($table);

        foreach ($candidates as $c) {
            $k = strtolower($c);
            if (isset($map[$k])) return $map[$k];
        }

        return null;
    }

    private function q(string $identifier): string
    {
        return '"' . str_replace('"', '""', $identifier) . '"';
    }

    private function ref(string $alias, string $col): string
    {
        return $alias . '.' . $this->q($col);
    }

    private function nullableNum(string $col): string
    {
        return "NULLIF(REGEXP_REPLACE(COALESCE(($col)::text, ''), '[^0-9.\\-]', '', 'g'), '')::numeric";
    }

    private function num(string $col): string
    {
        return "COALESCE(" . $this->nullableNum($col) . ", 0)";
    }
}
