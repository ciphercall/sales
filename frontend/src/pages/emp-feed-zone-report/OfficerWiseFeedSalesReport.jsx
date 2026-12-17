import React, { useEffect, useMemo, useState } from "react";
import OfficerWiseFeedSalesService from "@/services/OfficerWiseFeedSalesService";
import Select2 from "react-select";
import { useNavigate } from "react-router-dom";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

const number = (value, digits = 2) =>
  Number(value ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const getMonth = (row, key, month) => Number(row?.[key]?.[month] ?? 0);

const sumRange = (row, key, start, end) => {
  let total = 0;

  for (let month = start; month <= end; month++) {
    total += getMonth(row, key, month);
  }

  return total;
};

const positionText = (rank) => {
  if (!rank) return "—";

  const suffix =
    rank % 100 >= 11 && rank % 100 <= 13
      ? "th"
      : rank % 10 === 1
        ? "st"
        : rank % 10 === 2
          ? "nd"
          : rank % 10 === 3
            ? "rd"
            : "th";

  return `${rank}${suffix}`;
};

const createTotals = () => ({
  monthlyTon: Array(13).fill(0),
  monthlyBag: Array(13).fill(0),
  firstHalfTon: 0,
  secondHalfTon: 0,
  yearlyTon: 0,
  monthlyAverageTon: 0,
  ytdBag: 0,
  ytdTargetTon: 0,
  monthlyTargetTon: Array(13).fill(0),
  employeeCount: 0,
});

const addEmployeeToTotals = (totals, employee, fromMonth, throughMonth) => {
  for (let month = fromMonth; month <= throughMonth; month++) {
    totals.monthlyTon[month] += getMonth(employee, "monthlyTon", month);

    totals.monthlyBag[month] += getMonth(employee, "monthlyBag", month);
    totals.monthlyTargetTon[month] += getMonth(
      employee,
      "monthlyTargetTon",
      month,
    );
  }

  totals.employeeCount += 1;

  return totals;
};

const finalizeTotals = (totals, fromMonth, throughMonth) => {
  totals.firstHalfTon = totals.monthlyTon
    .slice(Math.min(fromMonth, 7), Math.min(6, throughMonth) + 1)
    .reduce((sum, value) => sum + value, 0);

  totals.secondHalfTon = totals.monthlyTon
    .slice(Math.max(7, fromMonth), throughMonth + 1)
    .reduce((sum, value) => sum + value, 0);

  totals.yearlyTon = totals.monthlyTon
    .slice(fromMonth, throughMonth + 1)
    .reduce((sum, value) => sum + value, 0);

  totals.monthlyAverageTon = totals.yearlyTon / (throughMonth - fromMonth + 1);

  totals.ytdBag = totals.monthlyBag
    .slice(fromMonth, throughMonth + 1)
    .reduce((sum, value) => sum + value, 0);

  totals.ytdTargetTon = totals.monthlyTargetTon
    .slice(fromMonth, throughMonth + 1)
    .reduce((sum, value) => sum + value, 0);
  totals.achievementPercent =
    totals.ytdTargetTon > 0
      ? (totals.yearlyTon / totals.ytdTargetTon) * 100
      : null;
  return totals;
};

const aggregateRows = (rows, fromMonth, throughMonth) => {
  const totals = createTotals();

  rows.forEach((employee) => {
    addEmployeeToTotals(totals, employee, fromMonth, throughMonth);
  });

  return finalizeTotals(totals, fromMonth, throughMonth);
};

const columns = [
  { key: "sn", label: "SN" },
  { key: "zone", label: "Zone" },
  { key: "employee", label: "Employee Name" },
  { key: "designation", label: "Designation" },
  ...MONTHS.map((month, index) => ({
    key: `month${index + 1}`,
    label: month,
  })),
  { key: "sixMonth", label: "6 Months" },
  { key: "yearly", label: "Yearly" },
  { key: "monthly", label: "Monthly Avg" },
  { key: "achievement", label: "Achievement" },
  { key: "position", label: "Position" },
];

const HeadCell = ({ children, className = "" }) => (
  <th
    className={`whitespace-nowrap border border-slate-300 bg-slate-100 px-2 py-3 text-center text-[11px] font-semibold text-slate-800 dark:border-slate-600/60 dark:bg-slate-800 dark:text-slate-100 ${className}`}
  >
    {children}
  </th>
);

const DataCell = ({ children, className = "" }) => (
  <td
    className={`whitespace-nowrap border border-slate-200 px-2 py-2 text-right text-[11px] dark:border-slate-700/50 ${className}`}
  >
    {children}
  </td>
);

function SummaryCard({ title, value, subtitle }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60 dark:shadow-none px-3 py-2">
      <div className="text-xs text-slate-500 dark:text-slate-400">{title}</div>

      <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
        {value}
      </div>

      {subtitle && (
        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          {subtitle}
        </div>
      )}
    </div>
  );
}

// Ranking is based on actual net sales ton, across ALL zones in the filtered report.
// Rank ties follow competition ranking: 1, 1, 3. Non-positive sales are unranked.
const rankMonthlyOfficers = (officers, month) => {
  const sorted = officers
    .map((officer) => ({
      ...officer,
      ton: getMonth(officer, "monthlyTon", month),
    }))
    .sort(
      (a, b) =>
        b.ton - a.ton ||
        String(a.employeeName).localeCompare(String(b.employeeName)) ||
        String(a.employeeId).localeCompare(String(b.employeeId)),
    );
  let lastTon = null;
  let rank = null;
  return sorted.map((officer, index) => {
    if (officer.ton <= 0) return { ...officer, rank: null };
    if (lastTon === null || Math.abs(officer.ton - lastTon) > 0.000001) {
      rank = index + 1;
      lastTon = officer.ton;
    }
    return { ...officer, rank };
  });
};

// Compact sparkline-style global ranking chart. Uses existing monthly ranks unchanged.
function PositionTrendChart({ months, series, maxRank }) {
  const width = 1000;
  const height = 146;
  const left = 31;
  const right = 17;
  const top = 13;
  const bottom = 26;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const palette = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185"];
  const x = (i) =>
    left +
    (months.length === 1
      ? plotWidth / 2
      : (i * plotWidth) / (months.length - 1));
  const y = (rank) =>
    top + ((rank - 1) * plotHeight) / Math.max(maxRank - 1, 1);
  const ticks = [...new Set([1, Math.ceil(maxRank / 2), maxRank])];

  return (
    <div className="min-w-0 px-3 pt-1.5 pb-2">
      <div className="relative overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50/70 px-1 dark:border-slate-700/70 dark:bg-slate-950/30">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="block h-[145px] w-full sm:h-[155px]"
          role="img"
          aria-label="Monthly all-zone employee ranking trend; rank 1 is highest. Gaps indicate no positive sales."
        >
          {ticks.map((rank) => (
            <g key={rank}>
              <line
                x1={left}
                x2={width - right}
                y1={y(rank)}
                y2={y(rank)}
                stroke="currentColor"
                strokeOpacity={rank === 1 ? "0.2" : "0.1"}
                strokeDasharray={rank === 1 ? "0" : "3 7"}
              />
              <text
                x={left - 7}
                y={y(rank) + 3.5}
                textAnchor="end"
                fill="currentColor"
                opacity="0.58"
                fontSize="10"
              >
                {rank === 1 ? "1st" : rank}
              </text>
            </g>
          ))}
          {months.map((month, i) => (
            <text
              key={month}
              x={x(i)}
              y={height - 7}
              textAnchor="middle"
              fill="currentColor"
              opacity="0.65"
              fontSize="10"
            >
              {MONTHS[month - 1].slice(0, 3)}
            </text>
          ))}
          {series.map((officer, i) => {
            const color = palette[i % palette.length];
            const segments = [];
            let segment = [];
            officer.ranks.forEach((rank, j) => {
              if (rank === null) {
                if (segment.length) segments.push(segment);
                segment = [];
              } else {
                segment.push([x(j), y(rank)]);
              }
            });
            if (segment.length) segments.push(segment);
            return (
              <g key={`${officer.zoneId}-${officer.employeeId}`}>
                {segments
                  .filter((part) => part.length > 1)
                  .map((part, k) => (
                    <polyline
                      key={k}
                      fill="none"
                      stroke={color}
                      strokeWidth="2.7"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      points={part.map(([px, py]) => `${px},${py}`).join(" ")}
                    />
                  ))}
                {officer.ranks.map((rank, j) =>
                  rank === null ? null : (
                    <circle
                      key={j}
                      cx={x(j)}
                      cy={y(rank)}
                      r="3.4"
                      fill={color}
                      stroke="#0f172a"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                    >
                      <title>{`${officer.employeeName} (${officer.zoneName}) · ${MONTHS[months[j] - 1]} · ${positionText(rank)}`}</title>
                    </circle>
                  ),
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {series.map((officer, i) => (
          <div
            key={`${officer.zoneId}-${officer.employeeId}`}
            title={`${officer.employeeName} — ${officer.zoneName}`}
            className="flex min-w-0 max-w-[225px] items-center gap-1.5 rounded-md border border-slate-200/70 bg-slate-50 px-2 py-1 text-[10px] dark:border-slate-700 dark:bg-slate-800/60"
          >
            <span
              className="h-1.5 w-4 shrink-0 rounded-full"
              style={{ backgroundColor: palette[i % palette.length] }}
            />
            <span className="truncate text-slate-700 dark:text-slate-200">
              {officer.employeeName}
            </span>
            <span className="shrink-0 text-slate-400">{officer.zoneName}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OfficerWiseFeedSalesReport() {
  const navigate = useNavigate();
  const service = useMemo(() => new OfficerWiseFeedSalesService(), []);

  const [filters, setFilters] = useState({
    year: currentYear,
    companyId: 2,
    fromMonth: 1,
    throughMonth: currentMonth,
    zoneIds: [],
    employeeIds: [],
  });

  const [applied, setApplied] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedZones, setExpandedZones] = useState({});
  const [leaderMonth, setLeaderMonth] = useState(currentMonth);
  const [summaryTab, setSummaryTab] = useState("zones");

  const setField = (name, value) => {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Full roster keeps dropdown choices and ranking unchanged when filters apply.
  const zoneOptions = useMemo(
    () =>
      (report?.zones ?? [])
        .map((zone) => ({ value: String(zone.zoneId), label: zone.zoneName }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [report],
  );

  const employeeOptions = useMemo(() => {
    const unique = new Map();
    (report?.zones ?? []).forEach((zone) => {
      if (
        filters.zoneIds.length &&
        !filters.zoneIds.includes(String(zone.zoneId))
      )
        return;
      (zone.employees ?? []).forEach((emp) => {
        unique.set(String(emp.employeeId), {
          value: String(emp.employeeId),
          label: emp.employeeName,
        });
      });
    });
    return Array.from(unique.values()).sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }, [report, filters.zoneIds]);

  const fetchReport = async (params) => {
    try {
      setLoading(true);
      setError("");
      // API supports single IDs, so load full annual roster and filter multiple IDs locally.
      // This also prevents selected employees from incorrectly becoming rank 1.
      const data = await service.getReport({
        year: params.year,
        companyId: params.companyId,
        throughMonth: params.throughMonth,
        fromMonth: params.fromMonth,
      });
      setReport(data);
      setApplied({
        ...params,
        zoneIds: [...params.zoneIds],
        employeeIds: [...params.employeeIds],
      });
      const expanded = {};
      (data?.zones ?? []).forEach((zone) => {
        expanded[String(zone.zoneId)] = true;
      });
      setExpandedZones(expanded);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load report.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport({
      year: currentYear,
      companyId: 2,
      fromMonth: 1,
      throughMonth: currentMonth,
      zoneIds: [],
      employeeIds: [],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchReport(filters);
  };
  const handleReset = () => {
    const defaults = {
      year: currentYear,
      companyId: 2,
      fromMonth: 1,
      throughMonth: currentMonth,
      zoneIds: [],
      employeeIds: [],
    };
    setFilters(defaults);
    fetchReport(defaults);
  };

  const fromMonth = Number(applied?.fromMonth ?? 1);
  const throughMonth = Number(applied?.throughMonth ?? 12);
  const periodMonths = throughMonth - fromMonth + 1;
  const zones = useMemo(() => {
    const selectedZones = applied?.zoneIds ?? [];
    const selectedEmployees = applied?.employeeIds ?? [];
    return (report?.zones ?? [])
      .filter(
        (zone) =>
          !selectedZones.length || selectedZones.includes(String(zone.zoneId)),
      )
      .map((zone) => ({
        ...zone,
        employees: (zone.employees ?? []).filter(
          (emp) =>
            !selectedEmployees.length ||
            selectedEmployees.includes(String(emp.employeeId)),
        ),
      }))
      .filter((zone) => zone.employees.length > 0);
  }, [report, applied]);

  // Independent zone-wise positions, calculated from the unfiltered roster.
  // Rank 1 belongs to the highest positive YTD seller in each zone.
  // Equal tonnage shares a rank; zero/negative net sales display a dash.
  const zoneRanks = useMemo(() => {
    const ranks = new Map();

    (report?.zones ?? []).forEach((zone) => {
      const zoneKey = String(zone.zoneId);
      const employees = (zone.employees ?? [])
        .map((employee) => ({
          employeeId: String(employee.employeeId),
          salesTon: sumRange(employee, "monthlyTon", fromMonth, throughMonth),
        }))
        .sort(
          (a, b) =>
            b.salesTon - a.salesTon || a.employeeId.localeCompare(b.employeeId),
        );

      let previousSales = null;
      let currentRank = 0;
      employees.forEach((employee, index) => {
        const key = `${zoneKey}:${employee.employeeId}`;
        if (employee.salesTon <= 0) {
          ranks.set(key, null);
          return;
        }
        if (
          previousSales === null ||
          Math.abs(employee.salesTon - previousSales) > 0.000001
        ) {
          currentRank = index + 1;
          previousSales = employee.salesTon;
        }
        ranks.set(key, currentRank);
      });
    });

    return ranks;
  }, [report, fromMonth, throughMonth]);

  const preparedZones = useMemo(() => {
    return zones
      .map((zone) => {
        const employees = zone.employees
          .map((employee) => ({
            ...employee,
            reportSalesTon: sumRange(
              employee,
              "monthlyTon",
              fromMonth,
              throughMonth,
            ),
            reportFirstHalfTon: sumRange(
              employee,
              "monthlyTon",
              fromMonth,
              Math.min(6, throughMonth),
            ),
            reportSecondHalfTon: sumRange(
              employee,
              "monthlyTon",
              Math.max(7, fromMonth),
              throughMonth,
            ),
            reportAverageTon:
              sumRange(employee, "monthlyTon", fromMonth, throughMonth) /
              periodMonths,
            reportTargetTon: sumRange(
              employee,
              "monthlyTargetTon",
              fromMonth,
              throughMonth,
            ),
            overallPosition:
              zoneRanks.get(`${zone.zoneId}:${employee.employeeId}`) ?? null,
          }))
          .sort(
            (a, b) =>
              b.reportSalesTon - a.reportSalesTon ||
              a.employeeName.localeCompare(b.employeeName),
          );

        return {
          ...zone,
          employees,
          calculatedTotals: aggregateRows(employees, fromMonth, throughMonth),
        };
      })
      .sort(
        (a, b) => b.calculatedTotals.yearlyTon - a.calculatedTotals.yearlyTon,
      );
  }, [zones, fromMonth, throughMonth, periodMonths, zoneRanks]);

  const allRows = useMemo(
    () => preparedZones.flatMap((zone) => zone.employees),
    [preparedZones],
  );

  const grandTotals = useMemo(
    () => aggregateRows(allRows, fromMonth, throughMonth),
    [allRows, fromMonth, throughMonth],
  );

  const uniqueEmployeeCount = useMemo(
    () => new Set(allRows.map((e) => String(e.employeeId))).size,
    [allRows],
  );

  const targetTotal = grandTotals.ytdTargetTon;
  const targetAchievement = grandTotals.achievementPercent;

  const monthSummaries = useMemo(
    () =>
      MONTHS.map((name, index) => {
        const month = index + 1;
        if (month < fromMonth || month > throughMonth) return null;
        const ton = grandTotals.monthlyTon[month] || 0;
        const bags = grandTotals.monthlyBag[month] || 0;
        const target = grandTotals.monthlyTargetTon[month] || 0;
        return {
          month,
          name,
          ton,
          bags,
          average: ton,
          target,
          achievement: target > 0 ? (ton / target) * 100 : null,
        };
      }).filter(Boolean),
    [grandTotals, fromMonth, throughMonth],
  );

  // Use the complete zone roster for positions, even when a single employee
  // is selected in the UI. Zone filtering can narrow the ranking universe.
  const rankingRoster = useMemo(() => {
    const selectedZoneIds = applied?.zoneIds ?? [];
    const seen = new Set();
    return (report?.zones ?? [])
      .filter(
        (zone) =>
          !selectedZoneIds.length ||
          selectedZoneIds.includes(String(zone.zoneId)),
      )
      .flatMap((zone) =>
        (zone.employees ?? []).map((employee) => ({
          ...employee,
          zoneName: zone.zoneName,
          zoneId: zone.zoneId,
        })),
      )
      .filter((employee) => {
        const key = `${employee.zoneId}:${employee.employeeId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [report, applied]);

  const monthsInRange = useMemo(
    () =>
      Array.from(
        { length: Math.max(0, periodMonths) },
        (_, i) => fromMonth + i,
      ),
    [fromMonth, periodMonths],
  );

  const monthRankings = useMemo(() => {
    const map = {};
    monthsInRange.forEach((month) => {
      map[month] = rankMonthlyOfficers(rankingRoster, month);
    });
    return map;
  }, [rankingRoster, monthsInRange]);

  const selectedLeaderMonth = Math.min(
    Math.max(leaderMonth, fromMonth),
    throughMonth,
  );
  const selectedMonthPositions = monthRankings[selectedLeaderMonth] ?? [];

  const trendSeries = useMemo(() => {
    // Pick top 5 employees by total selected-period sales, not by monthly peak.
    const top = [...rankingRoster]
      .sort(
        (a, b) =>
          sumRange(b, "monthlyTon", fromMonth, throughMonth) -
          sumRange(a, "monthlyTon", fromMonth, throughMonth),
      )
      .filter((emp) => sumRange(emp, "monthlyTon", fromMonth, throughMonth) > 0)
      .slice(0, 5);
    return top.map((emp) => ({
      ...emp,
      ranks: monthsInRange.map(
        (month) =>
          (monthRankings[month] ?? []).find(
            (row) =>
              String(row.employeeId) === String(emp.employeeId) &&
              String(row.zoneId) === String(emp.zoneId),
          )?.rank ?? null,
      ),
    }));
  }, [rankingRoster, monthRankings, monthsInRange, fromMonth, throughMonth]);

  const maxChartRank = Math.max(
    3,
    ...trendSeries.flatMap((emp) => emp.ranks.filter((rank) => rank !== null)),
  );

  const zoneLeaders = preparedZones.map((zone) => ({
    ...zone,
    leader: zone.employees.find((emp) => emp.reportSalesTon > 0) ?? null,
  }));

  const toggleZone = (zoneId) => {
    setExpandedZones((old) => ({
      ...old,
      [String(zoneId)]: !old[String(zoneId)],
    }));
  };

  const toggleAll = (expanded) => {
    const state = {};

    preparedZones.forEach((zone) => {
      state[String(zone.zoneId)] = expanded;
    });

    setExpandedZones(state);
  };

  const renderMonths = (record, isTotal = false) =>
    MONTHS.map((month, index) => {
      const monthNumber = index + 1;

      const value = isTotal
        ? record.monthlyTon[monthNumber]
        : getMonth(record, "monthlyTon", monthNumber);

      return (
        <DataCell
          key={month}
          className={
            monthNumber < fromMonth || monthNumber > throughMonth
              ? "text-slate-400 bg-slate-100/70 dark:text-slate-500 dark:bg-slate-800/20"
              : value > 0
                ? "font-medium"
                : "text-slate-400 dark:text-slate-500"
          }
        >
          {monthNumber < fromMonth || monthNumber > throughMonth
            ? "—"
            : number(value, 3)}
        </DataCell>
      );
    });

  const renderTotalCells = (totals) => (
    <>
      {renderMonths(totals, true)}

      <DataCell className="font-bold">
        {number(totals.firstHalfTon, 3)}
      </DataCell>

      <DataCell className="font-bold text-emerald-700 dark:text-emerald-400">
        {number(totals.yearlyTon, 3)}
      </DataCell>

      <DataCell className="font-bold">
        {number(totals.monthlyAverageTon, 3)}
      </DataCell>

      <DataCell className="font-bold">
        {totals.achievementPercent == null
          ? "—"
          : `${number(totals.achievementPercent)}%`}
      </DataCell>
      <DataCell>—</DataCell>
    </>
  );

  const handlePrint = () => {
    if (!applied || !report) return;
    const query = new URLSearchParams({
      year: String(applied.year),
      companyId: String(applied.companyId ?? 2),
      fromMonth: String(applied.fromMonth ?? 1),
      throughMonth: String(applied.throughMonth),
      zoneIds: (applied.zoneIds ?? []).join(","),
      employeeIds: (applied.employeeIds ?? []).join(","),
    });
    navigate(`/_print/officer-wise-feed-sales?${query.toString()}`);
  };

  return (
    <div className="officer-sales-root w-full min-w-0 space-y-4 p-4 text-slate-900 dark:text-slate-100">
      <style>{`
        .officer-report-table {
          border-collapse: separate;
          border-spacing: 0;
          width: 100%;
          min-width: 2150px;
        }

        .officer-report-table thead th {
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .officer-report-table .zone-row td {
          background: #e2e8f0;
          font-weight: 700;
        }

        .officer-report-table .grand-row td {
          background: #dbeafe;
          font-weight: 700;
        }

        .officer-report-table .employee-row:hover td {
          background: #f1f5f9;
        }

        .dark .officer-report-table .zone-row td { background: #1e293b; }
        .dark .officer-report-table .grand-row td { background: #172554; }
        .dark .officer-report-table .employee-row:hover td { background: rgba(51,65,85,.55); }
        .officer-multi .officer-select__control {
          background: #fff; border: 1px solid #cbd5e1; min-height: 38px;
          color: #0f172a; box-shadow: none; border-radius: 6px;
        }
        .officer-multi .officer-select__menu { background:#fff; color:#0f172a; z-index: 100; }
        .officer-multi .officer-select__option--is-focused { background:#e2e8f0; }
        .officer-multi .officer-select__option--is-selected { background:#2563eb; color:#fff; }
        .officer-multi .officer-select__multi-value { background:#dbeafe; }
        .officer-multi .officer-select__multi-value__label { color:#1e3a8a; }
        .officer-multi .officer-select__input-container,
        .officer-multi .officer-select__single-value { color:#0f172a; }
        .dark .officer-multi .officer-select__control { background:#1e293b; border-color:#475569; color:#f1f5f9; }
        .dark .officer-multi .officer-select__menu { background:#1e293b; color:#f1f5f9; }
        .dark .officer-multi .officer-select__option--is-focused { background:#334155; }
        .dark .officer-multi .officer-select__multi-value { background:#334155; }
        .dark .officer-multi .officer-select__multi-value__label { color:#f1f5f9; }
        .dark .officer-multi .officer-select__input-container,
        .dark .officer-multi .officer-select__single-value { color:#f1f5f9; }
        .officer-multi .officer-select__placeholder { color:#64748b; }
        .dark .officer-multi .officer-select__placeholder { color:#cbd5e1; }
        .officer-multi .officer-select__menu-portal { z-index: 100; }

        @media print {
          @page {
            size: A3 landscape;
            margin: 7mm;
          }

          body {
            background: white !important;
          }

          body * {
            visibility: hidden !important;
          }

          #officer-print-area,
          #officer-print-area * {
            visibility: visible !important;
          }

          #officer-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            color: black !important;
            background: white !important;
          }

          .officer-no-print {
            display: none !important;
          }

          .officer-report-scroll {
            max-height: none !important;
            overflow: visible !important;
            border: none !important;
          }

          .officer-report-table {
            min-width: 0 !important;
            width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            font-family: Arial, sans-serif !important;
            font-size: 7px !important;
            color: black !important;
          }

          .officer-report-table th,
          .officer-report-table td {
            border: 1px solid #9ca3af !important;
            padding: 3px 2px !important;
            font-size: 7px !important;
            color: black !important;
            white-space: normal !important;
            overflow-wrap: anywhere !important;
          }

          .officer-report-table thead th {
            position: static !important;
            background: #e2e8f0 !important;
          }

          .officer-report-table thead {
            display: table-header-group !important;
          }

          .officer-report-table tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .officer-report-table .zone-row td {
            background: #e2e8f0 !important;
          }

          .officer-report-table .grand-row td {
            background: #cbd5e1 !important;
          }

          .officer-report-table th:nth-child(2),
          .officer-report-table td:nth-child(2) {
            width: 5% !important;
          }

          .officer-report-table th:nth-child(3),
          .officer-report-table td:nth-child(3) {
            width: 12% !important;
            text-align: left !important;
          }

          .officer-report-table th:nth-child(4),
          .officer-report-table td:nth-child(4) {
            width: 8% !important;
            text-align: left !important;
          }

          .officer-report-table th:nth-child(n+5),
          .officer-report-table td:nth-child(n+5) {
            font-variant-numeric: tabular-nums;
          }

          .officer-print-heading {
            display: block !important;
            color: black !important;
            text-align: center;
            margin-bottom: 10px;
          }

          .officer-print-heading h1 {
            font-size: 16px !important;
            font-weight: bold;
          }

          .officer-print-heading p {
            font-size: 10px !important;
          }

          .officer-report-table button {
            display: none !important;
          }
        }
      `}</style>

      <div className="officer-no-print rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 p-5">
        <p className="text-xs font-bold">Officer Wise Demo Feed Sales</p>

        <p className="mt-1 text-xs text-blue-100">
          Zone → Officer → Monthly Sales → Yearly Performance → Position
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="officer-no-print rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/70 dark:shadow-none"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs">Year</label>

            <select
              value={filters.year}
              onChange={(e) => setField("year", Number(e.target.value))}
              className="w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {Array.from({ length: 8 }, (_, i) => currentYear + 1 - i).map(
                (year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ),
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs">From Month</label>
            <select
              value={filters.fromMonth}
              onChange={(e) =>
                setFilters((old) => ({
                  ...old,
                  fromMonth: Number(e.target.value),
                  throughMonth: Math.max(
                    old.throughMonth,
                    Number(e.target.value),
                  ),
                }))
              }
              className="w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {MONTHS.map((month, index) => (
                <option key={month} value={index + 1}>
                  {month}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs">To Month</label>
            <select
              value={filters.throughMonth}
              onChange={(e) =>
                setFilters((old) => ({
                  ...old,
                  throughMonth: Number(e.target.value),
                  fromMonth: Math.min(old.fromMonth, Number(e.target.value)),
                }))
              }
              className="w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {MONTHS.map((month, index) => (
                <option key={month} value={index + 1}>
                  {month}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Zone</label>
            <Select2
              className="officer-multi"
              classNamePrefix="officer-select"
              options={zoneOptions}
              isMulti
              isSearchable
              closeMenuOnSelect={false}
              placeholder="All Zones"
              noOptionsMessage={() => "No zones found"}
              value={zoneOptions.filter((option) =>
                filters.zoneIds.includes(option.value),
              )}
              onChange={(options) =>
                setFilters((old) => ({
                  ...old,
                  zoneIds: (options ?? []).map((option) => option.value),
                  employeeIds: [],
                }))
              }
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Employee</label>
            <Select2
              className="officer-multi"
              classNamePrefix="officer-select"
              options={employeeOptions}
              isMulti
              isSearchable
              closeMenuOnSelect={false}
              placeholder="All Employees"
              noOptionsMessage={() => "No employees found"}
              value={employeeOptions.filter((option) =>
                filters.employeeIds.includes(option.value),
              )}
              onChange={(options) =>
                setField(
                  "employeeIds",
                  (options ?? []).map((option) => option.value),
                )
              }
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Search"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg bg-slate-200 px-4 py-2 text-sm text-slate-800 dark:bg-slate-700 dark:text-white"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="officer-no-print rounded-lg border border-red-700 bg-red-900/30 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {report && (
        <>
          <div className="officer-no-print grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
            <SummaryCard title="Zones" value={preparedZones.length} />

            <SummaryCard
              title="Unique Officers"
              value={uniqueEmployeeCount}
              subtitle={`${allRows.length} zone-officer rows`}
            />

            <SummaryCard
              title="Total Sales (Ton)"
              value={number(grandTotals.yearlyTon, 3)}
              subtitle={`${MONTHS[fromMonth - 1]}–${MONTHS[throughMonth - 1]}`}
            />

            <SummaryCard
              title="Sales (Bag)"
              value={number(grandTotals.ytdBag, 0)}
            />

            <SummaryCard
              title="Monthly Average"
              value={number(grandTotals.monthlyAverageTon, 3)}
              subtitle={`Ton / ${periodMonths} selected months`}
            />

            <SummaryCard
              title="Target Achievement"
              value={
                targetAchievement === null
                  ? "—"
                  : `${number(targetAchievement)}%`
              }
              subtitle={`Approved Period Target: ${number(targetTotal)} Ton`}
            />
          </div>

          {/* Compact performance insight toolbar: one table at a time saves vertical space. */}
          <section className="officer-no-print overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-700">
              <div>
                <h3 className="text-sm font-semibold">
                  Sales Performance Insights
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Selected period · actual net sales · rankings across selected
                  zones
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {[
                  { id: "zones", label: "Zone Leaders" },
                  { id: "months", label: "Monthly Top 3" },
                  { id: "ranking", label: "Full Monthly Ranking" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSummaryTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition ${
                      summaryTab === tab.id
                        ? "bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-sky-300"
                        : "text-slate-500 hover:text-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {summaryTab === "zones" && (
              <div className="max-h-[224px] overflow-auto">
                <table className="w-full min-w-[800px] text-[11px]">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-200">
                    <tr>
                      {[
                        "Zone",
                        "Sales Ton",
                        "Bags",
                        "Avg Ton/Month",
                        "Achievement",
                        "Zone #1 Officer",
                        "Officer Sales",
                        "Position",
                      ].map((h) => (
                        <th
                          key={h}
                          className="whitespace-nowrap px-3 py-2 text-right first:text-left"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {zoneLeaders.map((zone) => (
                      <tr
                        key={zone.zoneId}
                        className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-700/60 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3 py-1.5 font-semibold">
                          {zone.zoneName}
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {number(zone.calculatedTotals.yearlyTon, 3)}
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {number(zone.calculatedTotals.ytdBag, 0)}
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {number(zone.calculatedTotals.monthlyAverageTon, 3)}
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          {zone.calculatedTotals.achievementPercent == null
                            ? "—"
                            : `${number(zone.calculatedTotals.achievementPercent)}%`}
                        </td>
                        <td className="px-3 py-1.5 text-right font-medium">
                          {zone.leader?.employeeName ?? "—"}
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {zone.leader
                            ? number(zone.leader.reportSalesTon, 3)
                            : "—"}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold text-amber-500">
                          {zone.leader
                            ? positionText(zone.leader.overallPosition)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="sticky bottom-0 border-t-2 border-slate-300 bg-slate-100 font-bold dark:border-slate-600 dark:bg-slate-800">
                      <td className="px-3 py-2">GRAND TOTAL</td>
                      <td className="px-3 py-2 text-right">
                        {number(grandTotals.yearlyTon, 3)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {number(grandTotals.ytdBag, 0)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {number(grandTotals.monthlyAverageTon, 3)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {targetAchievement == null
                          ? "—"
                          : `${number(targetAchievement)}%`}
                      </td>
                      <td
                        colSpan={3}
                        className="px-3 py-2 text-right text-slate-500"
                      >
                        {preparedZones.length} zones
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {summaryTab === "months" && (
              <div className="max-h-[224px] overflow-auto">
                <table className="w-full min-w-[860px] text-[11px]">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-200">
                    <tr>
                      {[
                        "Month",
                        "Sales Ton",
                        "Bags",
                        "Achievement",
                        "1st Officer",
                        "2nd Officer",
                        "3rd Officer",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-3 py-2 text-left first:text-left"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {monthSummaries.map((summary) => {
                      const ranked = (
                        monthRankings[summary.month] ?? []
                      ).filter((emp) => emp.rank !== null);
                      return (
                        <tr
                          key={summary.month}
                          className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-700/60 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-3 py-1.5 font-semibold">
                            {summary.name}
                          </td>
                          <td className="px-3 py-1.5 tabular-nums">
                            {number(summary.ton, 3)}
                          </td>
                          <td className="px-3 py-1.5 tabular-nums">
                            {number(summary.bags, 0)}
                          </td>
                          <td className="px-3 py-1.5">
                            {summary.achievement == null
                              ? "—"
                              : `${number(summary.achievement)}%`}
                          </td>
                          {[1, 2, 3].map((rank) => {
                            const emp = ranked.find(
                              (item) => item.rank === rank,
                            );
                            return (
                              <td key={rank} className="px-3 py-1.5">
                                {emp ? (
                                  <>
                                    <span className="font-semibold">
                                      {emp.employeeName}
                                    </span>
                                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                                      {emp.zoneName} · {number(emp.ton, 3)} Ton
                                    </span>
                                  </>
                                ) : (
                                  "—"
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {summaryTab === "ranking" && (
              <div className="p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="officer-rank-month"
                    className="text-xs font-medium"
                  >
                    Choose month
                  </label>
                  <select
                    id="officer-rank-month"
                    value={selectedLeaderMonth}
                    onChange={(e) => setLeaderMonth(Number(e.target.value))}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800"
                  >
                    {monthsInRange.map((month) => (
                      <option key={month} value={month}>
                        {MONTHS[month - 1]}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-500">
                    All officers in the selected zone(s); 0 sales = unranked
                  </span>
                </div>
                <div className="max-h-[172px] overflow-auto rounded-md border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-[11px]">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
                      <tr>
                        <th className="px-3 py-1.5 text-left">Position</th>
                        <th className="px-3 py-1.5 text-left">Employee</th>
                        <th className="px-3 py-1.5 text-left">Zone</th>
                        <th className="px-3 py-1.5 text-right">
                          Monthly Sales (Ton)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedMonthPositions.map((officer) => (
                        <tr
                          key={`${officer.zoneId}-${officer.employeeId}`}
                          className="border-t border-slate-100 dark:border-slate-700/60"
                        >
                          <td className="px-3 py-1.5 font-bold text-amber-500">
                            {positionText(officer.rank)}
                          </td>
                          <td className="px-3 py-1.5">
                            {officer.employeeName}
                          </td>
                          <td className="px-3 py-1.5">{officer.zoneName}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {number(officer.ton, 3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          <section className="officer-no-print overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900/50 dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                  ↗
                </span>
                <div>
                  <h3 className="text-xs font-bold">
                    Monthly Position Movement
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Top 5 officers · selected-period sales
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-slate-200 px-2 py-1 text-[10px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
                All-zone rank · 1st at top
              </span>
            </div>
            {trendSeries.length ? (
              <PositionTrendChart
                months={monthsInRange}
                series={trendSeries}
                maxRank={maxChartRank}
              />
            ) : (
              <div className="px-4 py-5 text-center text-xs text-slate-500">
                No positive sales to chart for this period.
              </div>
            )}
          </section>

          <div
            id="officer-print-area"
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900/40 dark:shadow-none"
          >
            <div className="officer-print-heading mb-3 text-center">
              <h1 className="text-lg font-bold">
                Demo Trading Ltd.
              </h1>

              <p className="font-semibold">Officer Wise Demo Feed Sales</p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {MONTHS[fromMonth - 1]} – {MONTHS[throughMonth - 1]}{" "}
                {applied?.year}
                {" | "}Company: Demo Feed
                {" | "}Unit: Ton
              </p>
            </div>

            <div className="officer-no-print mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">
                  Zone Wise Officer Performance
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by actual sales (highest to lowest)
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleAll(true)}
                  className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-transparent"
                >
                  Expand All
                </button>

                <button
                  type="button"
                  onClick={() => toggleAll(false)}
                  className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-transparent"
                >
                  Collapse All
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold"
                >
                  Print / Save PDF
                </button>
              </div>
            </div>

            <div className="officer-report-scroll max-h-[70vh] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="officer-report-table">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <HeadCell key={column.key}>{column.label}</HeadCell>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {preparedZones.map((zone, zoneIndex) => (
                    <React.Fragment key={zone.zoneId}>
                      <tr className="zone-row">
                        <DataCell>{zoneIndex + 1}</DataCell>

                        <td
                          colSpan={3}
                          className="border border-slate-200 px-2 py-2 text-left text-xs font-bold dark:border-slate-700"
                        >
                          <button
                            type="button"
                            onClick={() => toggleZone(zone.zoneId)}
                            className="officer-no-print mr-2 rounded border border-slate-500 px-2"
                          >
                            {expandedZones[String(zone.zoneId)] ? "−" : "+"}
                          </button>

                          {zone.zoneName}

                          <span className="ml-2 text-[10px] font-normal text-slate-400">
                            ({zone.employees.length} officer rows)
                          </span>
                        </td>

                        {renderTotalCells(zone.calculatedTotals)}
                      </tr>

                      {expandedZones[String(zone.zoneId)] &&
                        zone.employees.map((employee, index) => (
                          <tr
                            key={`${zone.zoneId}-${employee.employeeId}`}
                            className="employee-row"
                          >
                            <DataCell>{index + 1}</DataCell>

                            <DataCell className="text-left">
                              {zone.zoneName}
                            </DataCell>

                            <DataCell className="text-left font-semibold">
                              {employee.employeeName}
                            </DataCell>

                            <DataCell className="text-left">
                              {employee.designation}
                            </DataCell>

                            {renderMonths(employee)}

                            <DataCell>
                              {number(employee.reportFirstHalfTon, 3)}
                            </DataCell>

                            <DataCell className="font-bold text-emerald-700 dark:text-emerald-400">
                              {number(employee.reportSalesTon, 3)}
                            </DataCell>

                            <DataCell>
                              {number(employee.reportAverageTon, 3)}
                            </DataCell>

                            <DataCell className="font-semibold">
                              {employee.reportTargetTon > 0
                                ? `${number((employee.reportSalesTon / employee.reportTargetTon) * 100)}%`
                                : "—"}
                            </DataCell>

                            <DataCell className="font-bold text-amber-700 dark:text-amber-400">
                              {positionText(employee.overallPosition)}
                            </DataCell>
                          </tr>
                        ))}
                    </React.Fragment>
                  ))}
                </tbody>

                <tfoot>
                  <tr className="grand-row">
                    <DataCell>—</DataCell>

                    <td
                      colSpan={3}
                      className="border border-slate-200 px-2 py-3 text-left text-xs font-bold dark:border-slate-700"
                    >
                      GRAND TOTAL
                    </td>

                    {renderTotalCells(grandTotals)}
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="mt-3 text-[10px] text-slate-400">
              6 Months = selected period sales within January–June. Yearly =
              selected From Month through To Month. Monthly Average = selected
              period sales / selected calendar months. Achievement = selected
              period sales / selected period approved target × 100. Position =
              rank within each zone using the complete officer roster, even when
              filtering one employee. Approved returns are deducted by the
              backend.
            </div>
          </div>
        </>
      )}

      {!loading && report && preparedZones.length === 0 && (
        <div className="rounded-xl border border-slate-200 p-12 text-center text-slate-400 dark:border-slate-700">
          No officer sales found for the selected filters.
        </div>
      )}
    </div>
  );
}
