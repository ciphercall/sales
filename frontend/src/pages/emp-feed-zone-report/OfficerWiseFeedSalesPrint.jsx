import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import OfficerWiseFeedSalesService from "@/services/OfficerWiseFeedSalesService";
import LetterHead from "@/components/encaps/print/LetterHead";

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
const COLUMNS = [
  { key: "sn", label: "SN" },
  { key: "zone", label: "Zone" },
  { key: "employee", label: "Employee Name" },
  { key: "designation", label: "Designation" },
  ...MONTHS.map((label, i) => ({ key: `month${i + 1}`, label })),
  { key: "sixMonths", label: "6 Months" },
  { key: "yearly", label: "Yearly" },
  { key: "monthlyAvg", label: "Monthly Avg" },
  { key: "achievement", label: "Achievement" },
  { key: "position", label: "Position" },
];
const fmt = (value, decimals = 3) =>
  Number(value ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
const monthTon = (row, month) => Number(row?.monthlyTon?.[month] ?? 0);
const sumTon = (row, start, end) => {
  let sum = 0;
  for (let m = start; m <= end; m += 1) sum += monthTon(row, m);
  return sum;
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
const parseIds = (value) => [
  ...new Set(
    (value || "")
      .split(",")
      .map((v) => v.trim())
      .filter((v) => /^\d+$/.test(v) && Number(v) > 0),
  ),
];
const emptyTotals = () => ({
  monthlyTon: Array(13).fill(0),
  firstHalfTon: 0,
  yearlyTon: 0,
  monthlyAverageTon: 0,
  rowCount: 0,
  totalBag: 0,
  totalTargetTon: 0,
  achievementPercent: null,
});
const aggregate = (employees, fromMonth, throughMonth) => {
  const totals = emptyTotals();
  for (const emp of employees) {
    totals.rowCount += 1;
    for (let m = fromMonth; m <= throughMonth; m += 1) {
      totals.monthlyTon[m] += monthTon(emp, m);
      totals.totalBag += Number(emp?.monthlyBag?.[m] ?? 0);
      totals.totalTargetTon += Number(emp?.monthlyTargetTon?.[m] ?? 0);
    }
  }
  totals.firstHalfTon = totals.monthlyTon
    .slice(fromMonth, Math.min(6, throughMonth) + 1)
    .reduce((a, b) => a + b, 0);
  totals.yearlyTon = totals.monthlyTon
    .slice(fromMonth, throughMonth + 1)
    .reduce((a, b) => a + b, 0);
  totals.monthlyAverageTon = totals.yearlyTon / (throughMonth - fromMonth + 1);
  totals.achievementPercent =
    totals.totalTargetTon > 0
      ? (totals.yearlyTon / totals.totalTargetTon) * 100
      : null;
  return totals;
};

export default function OfficerWiseFeedSalesPrint() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const year = Number(searchParams.get("year"));
  const throughMonth = Number(searchParams.get("throughMonth"));
  const fromMonth = Number(searchParams.get("fromMonth") || 1);
  const companyId = Number(searchParams.get("companyId") || 2);
  const zoneIds = searchParams.get("zoneIds") || "";
  const employeeIds = searchParams.get("employeeIds") || "";
  const validParams =
    Number.isInteger(year) &&
    year >= 2020 &&
    year <= 2100 &&
    Number.isInteger(throughMonth) &&
    throughMonth >= 1 &&
    throughMonth <= 12 &&
    Number.isInteger(fromMonth) &&
    fromMonth >= 1 &&
    fromMonth <= throughMonth &&
    Number.isInteger(companyId) &&
    companyId > 0;

  const selectedZoneIds = useMemo(() => parseIds(zoneIds), [zoneIds]);
  const selectedEmployeeIds = useMemo(
    () => parseIds(employeeIds),
    [employeeIds],
  );
  const service = useMemo(() => new OfficerWiseFeedSalesService(), []);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Print-only customization. The original API and report filters stay unchanged.
  const [hiddenColumns, setHiddenColumns] = useState([]);
  const [excludedRows, setExcludedRows] = useState([]);
  const [showZoneTotals, setShowZoneTotals] = useState(true);
  const [showGrandTotal, setShowGrandTotal] = useState(true);
  const [editPanel, setEditPanel] = useState(null); // "columns" | "rows" | null
  const [rowSearch, setRowSearch] = useState("");
  const [rankingMonth, setRankingMonth] = useState(throughMonth);
  const [showMonthlyRanking, setShowMonthlyRanking] = useState(true);

  useEffect(() => {
    if (!validParams) {
      setLoading(false);
      setError(
        "Invalid print parameters. Please open Print Preview from the report page.",
      );
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    service
      .getReport({ year, fromMonth, throughMonth, companyId })
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active)
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Unable to load print report.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [service, year, fromMonth, throughMonth, companyId, validParams]);

  // Rankings use the complete roster; hiding a row must not change its position.
  const fullRanks = useMemo(() => {
    const ranks = new Map();
    (report?.zones ?? []).forEach((zone) => {
      const sorted = (zone.employees ?? [])
        .map((emp) => ({
          id: String(emp.employeeId),
          sales: sumTon(emp, fromMonth, throughMonth),
        }))
        .sort((a, b) => b.sales - a.sales || a.id.localeCompare(b.id));
      let previous = null;
      let rank = 0;
      sorted.forEach((emp, index) => {
        if (emp.sales <= 0) {
          ranks.set(`${zone.zoneId}:${emp.id}`, null);
          return;
        }
        if (previous === null || Math.abs(emp.sales - previous) > 0.000001) {
          rank = index + 1;
          previous = emp.sales;
        }
        ranks.set(`${zone.zoneId}:${emp.id}`, rank);
      });
    });
    return ranks;
  }, [report, fromMonth, throughMonth]);

  // All rows matching the report page's URL filters.
  const baseZones = useMemo(
    () =>
      (report?.zones ?? [])
        .filter(
          (zone) =>
            !selectedZoneIds.length ||
            selectedZoneIds.includes(String(zone.zoneId)),
        )
        .map((zone) => {
          const employees = (zone.employees ?? [])
            .filter(
              (emp) =>
                !selectedEmployeeIds.length ||
                selectedEmployeeIds.includes(String(emp.employeeId)),
            )
            .map((emp) => ({
              ...emp,
              yearly: sumTon(emp, fromMonth, throughMonth),
              half: sumTon(emp, fromMonth, Math.min(6, throughMonth)),
              average:
                sumTon(emp, fromMonth, throughMonth) /
                (throughMonth - fromMonth + 1),
              rank: fullRanks.get(`${zone.zoneId}:${emp.employeeId}`) ?? null,
            }))
            .sort(
              (a, b) =>
                b.yearly - a.yearly ||
                String(a.employeeName).localeCompare(String(b.employeeName)),
            );
          return {
            ...zone,
            employees,
            totals: aggregate(employees, fromMonth, throughMonth),
          };
        })
        .filter((zone) => zone.employees.length)
        .sort((a, b) => b.totals.yearlyTon - a.totals.yearlyTon),
    [
      report,
      selectedZoneIds,
      selectedEmployeeIds,
      fromMonth,
      throughMonth,
      fullRanks,
    ],
  );

  const rowKey = (zoneId, employeeId) => `${zoneId}:${employeeId}`;
  const allRowKeys = useMemo(
    () =>
      baseZones.flatMap((z) =>
        z.employees.map((e) => rowKey(z.zoneId, e.employeeId)),
      ),
    [baseZones],
  );
  const excluded = useMemo(() => new Set(excludedRows), [excludedRows]);
  const visibleColumns = useMemo(
    () => COLUMNS.filter((c) => !hiddenColumns.includes(c.key)),
    [hiddenColumns],
  );
  const hasColumn = (key) => !hiddenColumns.includes(key);

  // Selected rows are the ONLY rows used in preview and its printed totals.
  const zones = useMemo(
    () =>
      baseZones
        .map((zone) => {
          const employees = zone.employees.filter(
            (emp) => !excluded.has(rowKey(zone.zoneId, emp.employeeId)),
          );
          return {
            ...zone,
            employees,
            totals: aggregate(employees, fromMonth, throughMonth),
          };
        })
        .filter((z) => z.employees.length > 0),
    [baseZones, excluded, fromMonth, throughMonth],
  );

  const grand = useMemo(
    () =>
      aggregate(
        zones.flatMap((z) => z.employees),
        fromMonth,
        throughMonth,
      ),
    [zones, fromMonth, throughMonth],
  );
  const uniqueOfficers = useMemo(
    () =>
      new Set(
        zones.flatMap((z) => z.employees.map((e) => String(e.employeeId))),
      ).size,
    [zones],
  );
  const allNames = (items, chosen, idKey, nameKey, emptyLabel) => {
    if (!chosen.length) return emptyLabel;
    const labels = items
      .filter((item) => chosen.includes(String(item[idKey])))
      .map((item) => item[nameKey]);
    return labels.length
      ? labels.join(", ")
      : `Selected IDs: ${chosen.join(", ")}`;
  };
  const zoneLabel = allNames(
    report?.zones ?? [],
    selectedZoneIds,
    "zoneId",
    "zoneName",
    "All Zones",
  );
  const allEmployees = useMemo(() => {
    const map = new Map();
    (report?.zones ?? []).forEach((z) =>
      (z.employees ?? []).forEach((e) => map.set(String(e.employeeId), e)),
    );
    return [...map.values()];
  }, [report]);
  const employeeLabel = allNames(
    allEmployees,
    selectedEmployeeIds,
    "employeeId",
    "employeeName",
    "All Employees",
  );

  const toggleColumn = (key) =>
    setHiddenColumns((old) =>
      old.includes(key)
        ? old.filter((item) => item !== key)
        : old.length < COLUMNS.length - 1
          ? [...old, key]
          : old,
    );
  const setRowIncluded = (key, included) =>
    setExcludedRows((old) =>
      included
        ? old.filter((item) => item !== key)
        : [...new Set([...old, key])],
    );
  const setZoneIncluded = (zone, included) => {
    const keys = zone.employees.map((emp) =>
      rowKey(zone.zoneId, emp.employeeId),
    );
    setExcludedRows((old) =>
      included
        ? old.filter((item) => !keys.includes(item))
        : [...new Set([...old, ...keys])],
    );
  };
  const resetPrintSelection = () => {
    setHiddenColumns([]);
    setExcludedRows([]);
    setShowZoneTotals(true);
    setShowGrandTotal(true);
    setRowSearch("");
    setShowMonthlyRanking(true);
    setRankingMonth(throughMonth);
  };

  // Every row uses the same visible columns. The zone heading is repeated inside
  // the first available text column so colspan remains valid for any column set.
  const renderCells = (record, { type, sn, zoneName, label, count = 0 }) => {
    const isTotal = type !== "employee";
    const summaryLabel =
      type === "grand" ? "GRAND TOTAL" : `${label} (${count} officer rows)`;
    const firstTextKey = visibleColumns.find((c) =>
      ["employee", "zone", "designation"].includes(c.key),
    )?.key;
    return visibleColumns.map((col) => {
      const key = col.key;
      let content = "—";
      let className = "";
      if (key === "sn") content = type === "grand" ? "—" : sn;
      else if (type !== "employee" && key === firstTextKey) {
        content = <strong>{summaryLabel}</strong>;
      } else if (key === "zone") content = type === "employee" ? zoneName : "";
      else if (key === "employee")
        content = type === "employee" ? <b>{record.employeeName}</b> : "";
      else if (key === "designation")
        content = type === "employee" ? record.designation || "—" : "";
      else if (key.startsWith("month")) {
        const m = Number(key.slice(5));
        content =
          m < fromMonth || m > throughMonth
            ? "—"
            : fmt(isTotal ? record.monthlyTon[m] : monthTon(record, m));
        className = m < fromMonth || m > throughMonth ? "future" : "num";
      } else if (key === "sixMonths") {
        content = fmt(isTotal ? record.firstHalfTon : record.half);
        className = "num strong";
      } else if (key === "yearly") {
        content = fmt(isTotal ? record.yearlyTon : record.yearly);
        className = "num strong";
      } else if (key === "monthlyAvg") {
        content = fmt(isTotal ? record.monthlyAverageTon : record.average);
        className = "num";
      } else if (key === "achievement") {
        const sales = isTotal ? record.yearlyTon : record.yearly;
        const target = isTotal
          ? record.totalTargetTon
          : Array.from(
              { length: throughMonth - fromMonth + 1 },
              (_, i) => fromMonth + i,
            ).reduce(
              (total, m) => total + Number(record?.monthlyTargetTon?.[m] ?? 0),
              0,
            );
        content = target > 0 ? `${fmt((sales / target) * 100, 2)}%` : "—";
        className = "num strong";
      } else if (key === "position") {
        content = isTotal ? "—" : positionText(record.rank);
        className = "rank";
      }
      return (
        <td key={key} className={className}>
          {content}
        </td>
      );
    });
  };

  // Global monthly ranking across the selected zones. It is calculated from
  // the complete roster; hiding rows cannot promote another officer's rank.
  const monthlyRanking = useMemo(() => {
    const available = (report?.zones ?? [])
      .filter(
        (z) =>
          !selectedZoneIds.length || selectedZoneIds.includes(String(z.zoneId)),
      )
      .flatMap((z) =>
        (z.employees ?? []).map((emp) => ({
          ...emp,
          zoneId: z.zoneId,
          zoneName: z.zoneName,
          salesTon: monthTon(emp, rankingMonth),
        })),
      );
    const seen = new Set();
    const sorted = available
      .filter((emp) => {
        const key = `${emp.zoneId}:${emp.employeeId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort(
        (a, b) =>
          b.salesTon - a.salesTon ||
          String(a.employeeName).localeCompare(String(b.employeeName)) ||
          String(a.employeeId).localeCompare(String(b.employeeId)),
      );
    let lastSales = null;
    let rank = null;
    return sorted.map((emp, index) => {
      if (emp.salesTon <= 0) return { ...emp, globalRank: null };
      if (lastSales === null || Math.abs(emp.salesTon - lastSales) > 0.000001) {
        rank = index + 1;
        lastSales = emp.salesTon;
      }
      return { ...emp, globalRank: rank };
    });
  }, [report, selectedZoneIds, rankingMonth]);

  // Show the rows actually included in the print selection, retaining original
  // global monthly ranks from the complete selected-zone roster.
  const printMonthlyRanking = useMemo(() => {
    const included = new Set(
      zones.flatMap((zone) =>
        zone.employees.map((emp) => `${zone.zoneId}:${emp.employeeId}`),
      ),
    );
    return monthlyRanking.filter((emp) =>
      included.has(`${emp.zoneId}:${emp.employeeId}`),
    );
  }, [monthlyRanking, zones]);
  // Four-column compact print matrix; all officers remain visible with their original rank.
  const rankingRows = Math.ceil(printMonthlyRanking.length / 4);
  const rankingGroups = Array.from({ length: rankingRows }, (_, i) =>
    Array.from(
      { length: 4 },
      (_, group) => printMonthlyRanking[i + group * rankingRows] ?? null,
    ),
  );

  const normalizedSearch = rowSearch.trim().toLowerCase();
  const rowGroups = useMemo(
    () =>
      baseZones
        .map((zone) => ({
          ...zone,
          listedEmployees: zone.employees.filter(
            (emp) =>
              !normalizedSearch ||
              `${emp.employeeName} ${emp.employeeId} ${zone.zoneName}`
                .toLowerCase()
                .includes(normalizedSearch),
          ),
        }))
        .filter((zone) => zone.listedEmployees.length),
    [baseZones, normalizedSearch],
  );

  return (
    <div className="officer-preview-page">
      <style>{`
      .officer-preview-page { min-height:100vh; background:#e9edf3; padding:14px; color:#101827; }
      .officer-preview-toolbar { max-width:1700px; margin:0 auto 12px; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:11px 14px; background:white; border:1px solid #cbd5e1; border-radius:7px; font-size:13px; flex-wrap:wrap; }
      .officer-preview-toolbar .actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
      .officer-preview-toolbar button, .officer-print-settings button { border:1px solid #cbd5e1; border-radius:5px; padding:9px 12px; background:white; color:#0f172a; cursor:pointer; font-weight:600; }
      .officer-preview-toolbar button.primary { background:#2563eb; border-color:#2563eb; color:white; }
      .officer-preview-toolbar button.active { background:#dbeafe; border-color:#3b82f6; }
      .officer-preview-toolbar button:disabled { opacity:.5; cursor:not-allowed; }
      .officer-print-settings { max-width:1700px; margin:0 auto 12px; padding:12px 16px; border:1px solid #cbd5e1; border-radius:7px; background:#fff; font-size:12px; }
      .officer-print-settings .setting-heading { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; align-items:center; margin-bottom:12px; }
      .officer-print-settings .setting-heading button { padding:5px 9px; font-size:12px; }
      .officer-print-settings .column-picker { display:grid; grid-template-columns:repeat(auto-fit,minmax(145px,1fr)); gap:9px 16px; }
      .officer-print-settings label { display:flex; align-items:center; gap:7px; cursor:pointer; }
      .officer-print-settings input[type=checkbox] { accent-color:#2563eb; width:15px; height:15px; }
      .officer-print-settings .row-picker { max-height:300px; overflow:auto; border:1px solid #e2e8f0; border-radius:5px; padding:10px; }
      .officer-print-settings .zone-picker { padding:8px 0; border-bottom:1px solid #e2e8f0; }
      .officer-print-settings .officer-picker { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:8px; padding:8px 0 4px 18px; }
      .officer-print-settings .search { border:1px solid #cbd5e1; border-radius:5px; padding:7px 9px; width:min(350px,100%); }
      .officer-preview-paper { max-width:1700px; margin:auto; background:white; padding:26px 22px; min-height:70vh; box-shadow:0 5px 18px rgba(15,23,42,.14); }
      .officer-print-head { text-align:center; padding-bottom:8px; border-bottom:2px solid #334155; margin-bottom:8px; }
      .officer-print-head h1 { margin:0; font-size:19px; font-weight:800; }
      .officer-print-head h2 { margin:4px 0; font-size:15px; font-weight:700; }
      .officer-print-head p { margin:2px 0; font-size:10px; }
      .officer-print-meta { display:grid; grid-template-columns:1fr 1fr; gap:5px 16px; margin-bottom:9px; font-size:10px; }
      .officer-print-summary { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:5px; margin:0 0 9px; }
      .officer-print-summary-item { border:1px solid #cbd5e1; border-left:3px solid #2563eb; border-radius:4px; padding:6px 7px; background:#f8fafc; min-width:0; break-inside:avoid; }
      .officer-print-summary-label { display:block; font-size:9px; color:#475569; font-weight:600; line-height:1.3; }
      .officer-print-summary-value { display:block; margin-top:2px; font-size:13px; font-weight:800; font-variant-numeric:tabular-nums; white-space:nowrap; }
      .officer-print-summary-note { font-size:8px; color:#64748b; margin:-5px 0 7px; }
      @media (max-width:900px) { .officer-print-summary { grid-template-columns:repeat(4,minmax(0,1fr)); } }
      .officer-print-ranking { margin:5px 0 7px; border:1px solid #cbd5e1; border-radius:4px; overflow:hidden; }
      .officer-print-ranking-head { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:5px; padding:5px 8px; background:#edf2f9; }
      .officer-print-ranking-head strong { font-size:10px; color:#172554; }
      .officer-print-ranking-head small { font-size:8px; color:#64748b; }
      .officer-ranking-control { display:flex; gap:5px; align-items:center; font-size:9px; }
      .officer-ranking-control select { padding:2px 5px; border:1px solid #94a3b8; border-radius:3px; background:white; font-size:9px; }
      .officer-rank-matrix { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); background:#fff; }
      .officer-rank-group { min-width:0; border-right:1px solid #d8e0ea; }
      .officer-rank-group:last-child { border-right:0; }
      .officer-rank-entry { display:grid; grid-template-columns:27px minmax(0,1fr) 48px; align-items:center; column-gap:4px; min-width:0; min-height:19px; padding:2px 5px; border-bottom:1px solid #e5eaf0; font:8px Arial,sans-serif; }
      .officer-rank-entry:nth-child(even) { background:#f8fafc; }
      .officer-rank-index { font-weight:800; color:#475569; white-space:nowrap; }
      .officer-rank-entry.is-top .officer-rank-index { color:#b45309; }
      .officer-rank-name { min-width:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; font-weight:600; color:#172033; }
      .officer-rank-name small { color:#64748b; font-weight:400; margin-left:4px; font-size:7px; }
      .officer-rank-ton { text-align:right; white-space:nowrap; color:#334155; font-variant-numeric:tabular-nums; }
      .officer-rank-entry.is-unranked { opacity:.65; }
      @media (max-width:900px) { .officer-rank-matrix { grid-template-columns:repeat(2,minmax(0,1fr)); } .officer-rank-group:nth-child(2){border-right:0;} }
      .officer-preview-table { border-collapse:collapse; width:100%; table-layout:auto; font:9px Arial,sans-serif; }
      .officer-preview-table th,.officer-preview-table td { border:1px solid #9ca3af; padding:5px 3px; vertical-align:middle; overflow-wrap:anywhere; }
      .officer-preview-table th { background:#e2e8f0; text-align:center; font-weight:700; }
      .officer-preview-table .num { text-align:right; font-variant-numeric:tabular-nums; }
      .officer-preview-table .strong { font-weight:700; }
      .officer-preview-table .future { text-align:center; color:#64748b; }
      .officer-preview-table .rank { text-align:center; font-weight:700; }
      .officer-preview-table .zone-row { background:#e8effa; font-weight:700; }
      .officer-preview-table .grand-row { background:#dbeafe; font-weight:700; }
      .officer-print-note { font-size:9px; color:#475569; margin-top:10px; }
      .officer-error { padding:30px; text-align:center; color:#b91c1c; }
      @page { size:A3 landscape; margin:9mm 7mm; }
      @media print {
        html,body,#root { margin:0 !important; padding:0 !important; background:white !important; }
        body * { visibility:hidden !important; }
        .officer-preview-page { padding:0 !important; margin:0 !important; min-height:0 !important; background:white !important; }
        .officer-preview-toolbar,.officer-print-settings { display:none !important; }
        .officer-preview-paper,.officer-preview-paper * { visibility:visible !important; }
        .officer-preview-paper { position:absolute !important; left:0 !important; top:0 !important; max-width:none !important; width:100% !important; margin:0 !important; padding:0 !important; min-height:0 !important; box-shadow:none !important; }
        .officer-print-head { margin-bottom:5px; }
        .officer-print-head h1 { font-size:15px; }
        .officer-print-head h2 { font-size:12px; }
        .officer-print-meta { font-size:8px; margin-bottom:5px; }
        .officer-print-summary { grid-template-columns:repeat(7,minmax(0,1fr)) !important; gap:3px; margin-bottom:5px; }
        .officer-print-summary-item { padding:3px 5px; border-color:#9ca3af; background:white !important; }
        .officer-print-summary-label { font-size:7px; }
        .officer-print-summary-value { font-size:9px; }
        .officer-print-summary-note { font-size:7px; margin-bottom:5px; }
        .officer-print-ranking { break-inside:avoid-page; margin:3px 0 5px; }
        .officer-print-ranking-head { padding:3px 6px; background:#edf2f9 !important; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
        .officer-print-ranking-head strong { font-size:8px; }
        .officer-print-ranking-head small { font-size:7px; }
        .officer-ranking-control { display:none !important; }
        .officer-rank-matrix { grid-template-columns:repeat(4,minmax(0,1fr)) !important; }
        .officer-rank-entry { min-height:0; padding:1px 4px; grid-template-columns:23px minmax(0,1fr) 43px; gap:2px; font-size:7px; break-inside:avoid; }
        .officer-rank-name small { font-size:6px; }
        .officer-preview-table { font-size:7px; }
        .officer-preview-table th,.officer-preview-table td { padding:3px 2px; }
        .officer-preview-table thead { display:table-header-group; }
        .officer-preview-table tr { break-inside:avoid; page-break-inside:avoid; }
        .officer-preview-table .zone-row,.officer-preview-table .grand-row { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
        .officer-print-note { font-size:7px; }
      }
    `}</style>

      <div className="officer-preview-toolbar">
        <div>
          <button type="button" onClick={() => navigate(-1)}>
            ← Back to Report
          </button>
          <strong style={{ marginLeft: 12 }}>
            Officer Wise Feed Sales — Print Preview
          </strong>
        </div>
        <div className="actions">
          <button
            type="button"
            className={editPanel === "columns" ? "active" : ""}
            onClick={() =>
              setEditPanel((p) => (p === "columns" ? null : "columns"))
            }
          >
            ☷ Columns ({visibleColumns.length}/{COLUMNS.length})
          </button>
          <button
            type="button"
            className={editPanel === "rows" ? "active" : ""}
            onClick={() => setEditPanel((p) => (p === "rows" ? null : "rows"))}
          >
            ☷ Rows (
            {allRowKeys.length -
              excludedRows.filter((k) => allRowKeys.includes(k)).length}
            /{allRowKeys.length})
          </button>
          <label className="officer-ranking-control" style={{ gap: 5 }}>
            <input
              type="checkbox"
              checked={showMonthlyRanking}
              onChange={(e) => setShowMonthlyRanking(e.target.checked)}
            />{" "}
            Monthly Ranking
          </label>
          <button type="button" onClick={resetPrintSelection}>
            Reset Print Layout
          </button>
          <button
            className="primary"
            type="button"
            disabled={
              loading || !!error || !zones.length || !visibleColumns.length
            }
            onClick={() => window.print()}
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {editPanel === "columns" && (
        <section className="officer-print-settings">
          <div className="setting-heading">
            <strong>Select the columns to include in print</strong>
            <div>
              <button type="button" onClick={() => setHiddenColumns([])}>
                Select All
              </button>{" "}
              <button type="button" onClick={() => setEditPanel(null)}>
                Done
              </button>
            </div>
          </div>
          <div className="column-picker">
            {COLUMNS.map((col) => (
              <label key={col.key}>
                <input
                  type="checkbox"
                  checked={hasColumn(col.key)}
                  onChange={() => toggleColumn(col.key)}
                />
                {col.label}
              </label>
            ))}
          </div>
        </section>
      )}

      {editPanel === "rows" && (
        <section className="officer-print-settings">
          <div className="setting-heading">
            <strong>Select zones and individual officer rows to print</strong>
            <div>
              <button type="button" onClick={() => setExcludedRows([])}>
                Select All Rows
              </button>{" "}
              <button type="button" onClick={() => setExcludedRows(allRowKeys)}>
                Clear All Rows
              </button>{" "}
              <button type="button" onClick={() => setEditPanel(null)}>
                Done
              </button>
            </div>
          </div>
          <div className="setting-heading">
            <input
              className="search"
              placeholder="Search officer / zone..."
              value={rowSearch}
              onChange={(e) => setRowSearch(e.target.value)}
            />
            <div style={{ display: "flex", gap: 16 }}>
              <label>
                <input
                  type="checkbox"
                  checked={showZoneTotals}
                  onChange={(e) => setShowZoneTotals(e.target.checked)}
                />
                Zone subtotal rows
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showGrandTotal}
                  onChange={(e) => setShowGrandTotal(e.target.checked)}
                />
                Grand Total row
              </label>
            </div>
          </div>
          <div className="row-picker">
            {rowGroups.length === 0 && <p>No matching officers found.</p>}
            {rowGroups.map((zone) => {
              const keys = zone.employees.map((emp) =>
                rowKey(zone.zoneId, emp.employeeId),
              );
              const checked = keys.every((key) => !excluded.has(key));
              return (
                <div className="zone-picker" key={zone.zoneId}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setZoneIncluded(zone, e.target.checked)}
                    />
                    <strong>{zone.zoneName}</strong> (
                    {keys.filter((key) => !excluded.has(key)).length}/
                    {keys.length})
                  </label>
                  <div className="officer-picker">
                    {zone.listedEmployees.map((emp) => {
                      const key = rowKey(zone.zoneId, emp.employeeId);
                      return (
                        <label key={key}>
                          <input
                            type="checkbox"
                            checked={!excluded.has(key)}
                            onChange={(e) =>
                              setRowIncluded(key, e.target.checked)
                            }
                          />
                          {emp.employeeName}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <p style={{ marginTop: 8, color: "#475569" }}>
            Position keeps the original zone ranking. Totals reflect only the
            selected rows.
          </p>
        </section>
      )}

      <main className="officer-preview-paper">
        {loading ? (
          <p>Loading print report...</p>
        ) : error ? (
          <div className="officer-error">{error}</div>
        ) : (
          <>
            <header className="officer-print-head">
              {/* <h1>Demo Trading Ltd.</h1> */}
              <LetterHead />
              <h2>Officer Wise Demo Feed Sales</h2>
              <p>
                {MONTHS[fromMonth - 1]} – {MONTHS[throughMonth - 1]} {year} |
                Company: Demo Feed | Unit: Ton
              </p>
            </header>
            <section className="officer-print-meta">
              <span>
                <b>Period:</b> {MONTHS[fromMonth - 1]}–
                {MONTHS[throughMonth - 1]} {year}
              </span>
              <span>
                <b>Zone:</b> {zoneLabel}
              </span>
              <span>
                <b>Employee:</b> {employeeLabel}
              </span>
              <span>
                <b>Zones:</b> {zones.length} | <b>Unique Officers:</b>{" "}
                {uniqueOfficers} | <b>Sales:</b> {fmt(grand.yearlyTon)} Ton
              </span>
            </section>
            {zones.length > 0 && (
              <>
                <section
                  className="officer-print-summary"
                  aria-label="Print report summary"
                >
                  {[
                    ["Zones", String(zones.length)],
                    ["Officers", String(uniqueOfficers)],
                    ["Sales Ton", fmt(grand.yearlyTon)],
                    ["Sales Bags", fmt(grand.totalBag, 0)],
                    ["Monthly Avg Ton", fmt(grand.monthlyAverageTon)],
                    ["Approved Target Ton", fmt(grand.totalTargetTon)],
                    [
                      "Achievement",
                      grand.achievementPercent == null
                        ? "—"
                        : `${fmt(grand.achievementPercent, 2)}%`,
                    ],
                  ].map(([label, value]) => (
                    <div className="officer-print-summary-item" key={label}>
                      <span className="officer-print-summary-label">
                        {label}
                      </span>
                      <strong className="officer-print-summary-value">
                        {value}
                      </strong>
                    </div>
                  ))}
                </section>
                <p className="officer-print-summary-note">
                  Summary follows the included print rows. Achievement =
                  selected-period sales / approved target × 100 (when target
                  exists).
                </p>
              </>
            )}
            {zones.length > 0 && showMonthlyRanking && (
              <section
                className="officer-print-ranking"
                aria-label="Full monthly ranking"
              >
                <div className="officer-print-ranking-head">
                  <strong>
                    Full Monthly Ranking — {MONTHS[rankingMonth - 1]} {year}
                  </strong>
                  <small>All selected zones · Rank / Officer / Net Ton</small>
                  <div className="officer-ranking-control">
                    <label htmlFor="officer-print-rank-month">Month</label>
                    <select
                      id="officer-print-rank-month"
                      value={rankingMonth}
                      onChange={(e) => setRankingMonth(Number(e.target.value))}
                    >
                      {Array.from(
                        { length: throughMonth - fromMonth + 1 },
                        (_, i) => fromMonth + i,
                      ).map((m) => (
                        <option key={m} value={m}>
                          {MONTHS[m - 1]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div
                  className="officer-rank-matrix"
                  role="table"
                  aria-label="All officer monthly positions"
                >
                  {Array.from({ length: 4 }, (_, group) => (
                    <div
                      className="officer-rank-group"
                      key={group}
                      role="rowgroup"
                    >
                      {rankingGroups.map((row, index) => {
                        const emp = row[group];
                        if (!emp) return null;
                        return (
                          <div
                            key={`${emp.zoneId}:${emp.employeeId}`}
                            role="row"
                            className={`officer-rank-entry ${emp.globalRank && emp.globalRank <= 3 ? "is-top" : ""} ${emp.globalRank === null ? "is-unranked" : ""}`}
                            title={`${emp.employeeName} · ${emp.zoneName} · ${fmt(emp.salesTon)} Ton`}
                          >
                            <span role="cell" className="officer-rank-index">
                              {positionText(emp.globalRank)}
                            </span>
                            <span role="cell" className="officer-rank-name">
                              {emp.employeeName}
                              <small>({emp.zoneName})</small>
                            </span>
                            <span role="cell" className="officer-rank-ton">
                              {fmt(emp.salesTon)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {!zones.length ? (
              <p>No officer rows selected for printing.</p>
            ) : (
              <table className="officer-preview-table">
                <thead>
                  <tr>
                    {visibleColumns.map((col) => (
                      <th key={col.key}>{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {zones.map((zone, zIndex) => (
                    <React.Fragment key={zone.zoneId}>
                      {showZoneTotals && (
                        <tr className="zone-row">
                          {renderCells(zone.totals, {
                            type: "zone",
                            sn: zIndex + 1,
                            label: zone.zoneName,
                            count: zone.employees.length,
                          })}
                        </tr>
                      )}
                      {zone.employees.map((emp, eIndex) => (
                        <tr key={rowKey(zone.zoneId, emp.employeeId)}>
                          {renderCells(emp, {
                            type: "employee",
                            sn: eIndex + 1,
                            zoneName: zone.zoneName,
                          })}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
                {showGrandTotal && (
                  <tfoot>
                    <tr className="grand-row">
                      {renderCells(grand, { type: "grand" })}
                    </tr>
                  </tfoot>
                )}
              </table>
            )}
            {/* <p className="officer-print-note">6 Months = selected period within January–June. Yearly = selected From Month through To Month. Monthly Average = period sales ÷ selected calendar months. Achievement = period sales ÷ approved period target × 100. Position = rank within each zone, based on the complete officer roster. Approved returns are deducted by the report API.</p> */}
          </>
        )}
      </main>
    </div>
  );
}
