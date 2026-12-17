<?php

namespace App\Services\Reports;

use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OfficerWiseFeedTargetService
{
    public function generate(int $year, int $companyId = 2, ?int $zoneId = null, ?int $employeeId = null, int $throughMonth = 12): array
    {
        // One approved monthly plan per employee, zone and month. Never silently add
        // two approved plans targeting the same person for the same month.
        $rows = DB::table('sales_target_plans as p')
            ->join('sales_target_lines as el', function ($join) {
                $join->on('el.sales_target_plan_id', '=', 'p.id')
                    ->where('el.target_level', '=', 'employee');
            })
            ->join('sales_target_lines as zl', function ($join) {
                $join->on('zl.id', '=', 'el.parent_line_id')
                    ->on('zl.sales_target_plan_id', '=', 'p.id')
                    ->where('zl.target_level', '=', 'zone');
            })
            ->leftJoin('zones as z', 'z.id', '=', 'zl.zone_id')
            ->leftJoin('sales_employees_flat as e', 'e.employeeId', '=', 'el.employee_id')
            ->where('p.company_id', $companyId)
            ->where('p.year', $year)
            ->where('p.period_type', 'monthly')
            ->where('p.status', 'approved')
            ->whereNotNull('p.month')
            ->whereBetween('p.month', [1, 12])
            ->whereNotNull('el.employee_id')
            ->where('el.kpi_type', 'sales')
            ->when($zoneId, fn ($q) => $q->where('zl.zone_id', $zoneId))
            ->when($employeeId, fn ($q) => $q->where('el.employee_id', $employeeId))
            ->select([
                'p.id as plan_id', 'p.target_code', 'p.month',
                'zl.zone_id', 'z.zoneName as zone_name',
                'el.id as line_id', 'el.employee_id',
                'e.employeeName as employee_name',
                'e.designationName as designation',
                'el.target_weight_kg as target_kg',
            ])
            ->orderBy('zl.zone_id')
            ->orderBy('el.employee_id')
            ->orderBy('p.month')
            ->get();

        $seen = [];
        $employees = [];
        $conflicts = [];
        $monthPlanIds = array_fill(1, 12, []);

        foreach ($rows as $r) {
            $month = (int) $r->month;
            $empId = (int) $r->employee_id;
            $zId = (int) $r->zone_id;
            // Detect duplicate same employee/month even across zones.
            $uniqueKey = $month . ':' . $empId;
            if (isset($seen[$uniqueKey])) {
                $conflicts[] = [
                    'month' => $month,
                    'employeeId' => $empId,
                    'firstPlanId' => $seen[$uniqueKey],
                    'secondPlanId' => (int) $r->plan_id,
                ];
                continue;
            }
            $seen[$uniqueKey] = (int) $r->plan_id;
            $monthPlanIds[$month][(int) $r->plan_id] = true;

            $kg = (float) ($r->target_kg ?? 0);
            if ($kg < 0) {
                throw ValidationException::withMessages([
                    'target' => ["Negative target found on target line {$r->line_id}."],
                ]);
            }

            $key = $zId . ':' . $empId;
            if (!isset($employees[$key])) {
                $employees[$key] = [
                    'zoneId' => $zId,
                    'zoneName' => $r->zone_name ?: "Zone #{$zId}",
                    'employeeId' => $empId,
                    'employeeName' => $r->employee_name ?: "Employee #{$empId}",
                    'designation' => $r->designation ?: '—',
                    'monthlyTon' => array_fill(1, 12, null),
                ];
            }
            $employees[$key]['monthlyTon'][$month] = round($kg / 1000, 4);
        }

        if ($conflicts) {
            throw ValidationException::withMessages([
                'targetPlans' => ['Overlapping approved monthly employee targets exist. Resolve them before reporting.'],
            ])->errorBag('default');
        }

        $result = array_values(array_map(function ($emp) use ($throughMonth) {
            $values = array_map(fn ($v) => (float) ($v ?? 0), $emp['monthlyTon']);
            $emp['firstHalfTon'] = round(array_sum(array_slice($values, 0, 6)), 4);
            $emp['secondHalfTon'] = round(array_sum(array_slice($values, 6, 6)), 4);
            $emp['annualTargetTon'] = round(array_sum($values), 4);
            $emp['ytdTargetTon'] = round(array_sum(array_slice($values, 0, $throughMonth)), 4);
            $emp['monthlyAverageTon'] = round($emp['ytdTargetTon'] / $throughMonth, 4);
            $emp['monthsWithTarget'] = count(array_filter($emp['monthlyTon'], fn ($v) => $v !== null));
            return $emp;
        }, $employees));

        // Ranking is by total target in the selected January..throughMonth window.
        usort($result, fn ($a, $b) => ($b['ytdTargetTon'] <=> $a['ytdTargetTon']) ?: strcasecmp($a['employeeName'], $b['employeeName']));
        $lastScore = null;
        $lastRank = 0;
        foreach ($result as $i => &$emp) {
            if ($lastScore === null || abs($emp['ytdTargetTon'] - $lastScore) > 0.00001) {
                $lastRank = $i + 1;
                $lastScore = $emp['ytdTargetTon'];
            }
            $emp['rank'] = $lastRank;
        }
        unset($emp);

        $zones = [];
        foreach ($result as $emp) {
            $id = $emp['zoneId'];
            if (!isset($zones[$id])) {
                $zones[$id] = ['zoneId' => $id, 'zoneName' => $emp['zoneName'], 'employees' => [], 'totals' => $this->emptyTotals()];
            }
            $zones[$id]['employees'][] = $emp;
            $this->addTotals($zones[$id]['totals'], $emp);
        }
        uasort($zones, fn ($a, $b) => strcasecmp($a['zoneName'], $b['zoneName']));
        $grand = $this->emptyTotals();
        foreach ($result as $emp) $this->addTotals($grand, $emp);

        return [
            'year' => $year,
            'companyId' => $companyId,
            'throughMonth' => $throughMonth,
            'basis' => 'approved_monthly_employee_sales_target',
            'unit' => 'Ton',
            'monthlyAverageDefinition' => 'Jan-throughMonth total / throughMonth (calendar months)',
            'sixMonthDefinition' => 'January-June / July-December',
            'missingMonthIsNull' => true,
            'zones' => array_values($zones),
            'totals' => $grand,
            'employeeCount' => count($result),
            'approvedPlanIdsByMonth' => array_map(fn ($ids) => array_map('intval', array_keys($ids)), $monthPlanIds),
        ];
    }

    private function emptyTotals(): array
    {
        return ['monthlyTon' => array_fill(1, 12, 0), 'firstHalfTon' => 0, 'secondHalfTon' => 0, 'annualTargetTon' => 0, 'ytdTargetTon' => 0, 'monthlyAverageTon' => 0, 'employeeCount' => 0];
    }

    private function addTotals(array &$total, array $row): void
    {
        foreach (range(1, 12) as $m) $total['monthlyTon'][$m] += (float) ($row['monthlyTon'][$m] ?? 0);
        foreach (['firstHalfTon', 'secondHalfTon', 'annualTargetTon', 'ytdTargetTon', 'monthlyAverageTon'] as $key) {
            $total[$key] += (float) $row[$key];
        }
        $total['employeeCount']++;
        foreach (range(1, 12) as $m) $total['monthlyTon'][$m] = round($total['monthlyTon'][$m], 4);
        foreach (['firstHalfTon', 'secondHalfTon', 'annualTargetTon', 'ytdTargetTon', 'monthlyAverageTon'] as $key) $total[$key] = round($total[$key], 4);
    }
}
