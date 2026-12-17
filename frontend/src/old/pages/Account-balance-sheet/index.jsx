import React, { useState } from "react";
import { ChevronRight, ChevronDown, Download, Calendar } from "lucide-react";
import SimpleViewPrint from "@/old/components/printing/SimpleViewPrint.jsx";
import BalanceSheetPrint from "@/old/pages/Account-balance-sheet/PrintIndex.jsx";
import {
  LabelField,
  SelectField,
  TailwindDatePicker,
} from "@/old/components/ui/FromField.jsx";

/* ----------------------------------------------------------------
   DEMO DATA
   Each node: { id, label, opening, change, closing, children? }
   "change" = net movement during the period (During Time column)
   closing = opening + change (rolled up from children for parents)
------------------------------------------------------------------- */

const ASSET_DATA = [
  {
    id: "current-assets",
    label: "Current Assets",
    children: [
      { id: "cash", label: "Cash on Hand", opening: 12500, change: 3200 },
      { id: "bank", label: "Bank Accounts", opening: 84200, change: 15600 },
      { id: "ar", label: "Accounts Receivable", opening: 46800, change: -5400 },
      { id: "inventory", label: "Inventory", opening: 62300, change: 8100 },
      { id: "prepaid", label: "Prepaid Expenses", opening: 4100, change: -900 },
    ],
  },
  {
    id: "fixed-assets",
    label: "Fixed Assets",
    children: [
      { id: "equipment", label: "Equipment", opening: 95000, change: -4750 },
      {
        id: "furniture",
        label: "Furniture & Fixtures",
        opening: 21000,
        change: -1050,
      },
      { id: "building", label: "Building", opening: 320000, change: 0 },
      { id: "land", label: "Land", opening: 150000, change: 0 },
    ],
  },
  {
    id: "other-assets",
    label: "Other Assets",
    children: [
      {
        id: "deposits",
        label: "Security Deposits",
        opening: 8000,
        change: 500,
      },
      {
        id: "investments",
        label: "Long-term Investments",
        opening: 35000,
        change: 2200,
      },
    ],
  },
];

const LIABILITY_DATA = [
  {
    id: "current-liab",
    label: "Current Liabilities",
    children: [
      { id: "ap", label: "Accounts Payable", opening: 38500, change: 4200 },
      {
        id: "st-loan",
        label: "Short-term Loan",
        opening: 15000,
        change: -3000,
      },
      { id: "taxes", label: "Taxes Payable", opening: 9200, change: 1100 },
      { id: "accrued", label: "Accrued Expenses", opening: 5600, change: 800 },
    ],
  },
  {
    id: "lt-liab",
    label: "Long-term Liabilities",
    children: [
      {
        id: "bank-loan",
        label: "Bank Loan Payable",
        opening: 180000,
        change: -12000,
      },
      {
        id: "mortgage",
        label: "Mortgage Payable",
        opening: 210000,
        change: -6500,
      },
    ],
  },
];

const EQUITY_DATA = [
  {
    id: "owners-equity",
    label: "Owner's Equity",
    children: [
      { id: "capital", label: "Owner's Capital", opening: 250000, change: 0 },
      { id: "retained", label: "Retained Earnings", opening: 98650, change: 0 },
      {
        id: "net-income",
        label: "Net Income (Current Period)",
        opening: 0,
        change: 47250,
      },
      { id: "drawings", label: "Owner's Drawings", opening: 0, change: -8500 },
    ],
  },
];

const REPORT_META = {
  companyName: "Nova Retail Trading Co.",
  fromDate: "01 Jan 2026",
  toDate: "30 Jun 2026",
  currency: "৳",
  defaultFrom: "2026-01-01",
  defaultTo: "2026-06-30",
};

const DEALER_OPTIONS = [
  { value: "dealer-1", label: "Dealer One" },
  { value: "dealer-2", label: "Dealer Two" },
  { value: "dealer-3", label: "Dealer Three" },
];

const DEFAULT_RANGE = {
  startDate: REPORT_META.defaultFrom,
  endDate: REPORT_META.defaultTo,
};

/* ---------------------------- helpers ---------------------------- */

const fmt = (n, currency = "৳") => {
  const neg = n < 0;
  const abs = Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return neg ? `(${currency}${abs})` : `${currency}${abs}`;
};

const formatDisplayDate = (isoDate) => {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
};

// Recursively compute closing balances and section totals
function computeTotals(nodes) {
  let opening = 0;
  let change = 0;
  const withTotals = nodes.map((node) => {
    if (node.children) {
      const child = computeTotals(node.children);
      opening += child.opening;
      change += child.change;
      return {
        ...node,
        children: child.nodes,
        opening: child.opening,
        change: child.change,
        closing: child.opening + child.change,
      };
    } else {
      opening += node.opening;
      change += node.change;
      return { ...node, closing: node.opening + node.change };
    }
  });
  return { nodes: withTotals, opening, change };
}

// Flatten a tree into indented CSV rows: [label, opening, change, closing]
function flattenForExport(nodes, depth = 0, rows = []) {
  nodes.forEach((node) => {
    const indent = "  ".repeat(depth);
    rows.push([
      `${indent}${node.label}`,
      node.opening,
      node.change,
      node.closing,
    ]);
    if (node.children?.length) flattenForExport(node.children, depth + 1, rows);
  });
  return rows;
}

function csvEscape(value) {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildCsv({
  meta,
  assets,
  liabilities,
  equity,
  totalAssets,
  totalLiabilities,
  totalEquity,
}) {
  const lines = [];
  const push = (row) => lines.push(row.map(csvEscape).join(","));

  push([meta.companyName]);
  push(["Balance Sheet"]);
  push([`From ${meta.fromDate} to ${meta.toDate}`]);
  push([]);

  const header = ["Account", "Opening", "During Period", "Closing"];

  push(["ASSETS"]);
  push(header);
  flattenForExport(assets).forEach(push);
  push(["Total Assets", "", "", totalAssets]);
  push([]);

  push(["LIABILITIES"]);
  push(header);
  flattenForExport(liabilities).forEach(push);
  push(["Total Liabilities", "", "", totalLiabilities]);
  push([]);

  push(["OWNER'S EQUITY"]);
  push(header);
  flattenForExport(equity).forEach(push);
  push(["Total Owner's Equity", "", "", totalEquity]);
  push([]);

  push([
    "Total Liabilities & Owner's Equity",
    "",
    "",
    totalLiabilities + totalEquity,
  ]);

  return lines.join("\n");
}

function downloadCsv(csvString, filename) {
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ---------------------------- TreeRow ---------------------------- */

function TreeRow({ node, depth, expanded, toggle, currency }) {
  const hasChildren = !!node.children?.length;
  const isOpen = expanded.has(node.id);

  return (
    <>
      <tr
        className={`group border-b border-slate-100 dark:border-slate-800 ${
          hasChildren
            ? "bg-slate-50/60 font-medium dark:bg-slate-800/60"
            : "hover:bg-blue-50/40 dark:hover:bg-slate-800/40"
        }`}
      >
        <td
          className="py-1.5 pr-2 text-sm text-slate-700 dark:text-slate-300"
          style={{ paddingLeft: `${depth * 20 + 12}px` }}
        >
          <div className="flex items-center gap-1.5">
            {hasChildren ? (
              <button
                onClick={() => toggle(node.id)}
                className="flex h-4 w-4 items-center justify-center rounded-sm text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700"
                aria-label={isOpen ? "Collapse" : "Expand"}
              >
                {isOpen ? (
                  <ChevronDown size={13} />
                ) : (
                  <ChevronRight size={13} />
                )}
              </button>
            ) : (
              <span className="inline-block w-4" />
            )}
            <span
              className={
                hasChildren
                  ? "text-slate-800 dark:text-slate-100"
                  : "text-slate-600 dark:text-slate-300"
              }
            >
              {node.label}
            </span>
          </div>
        </td>
        <td className="px-2 py-1.5 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {fmt(node.opening, currency)}
        </td>
        <td className="px-2 py-1.5 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {fmt(node.change, currency)}
        </td>
        <td className="py-1.5 pl-2 pr-4 text-right text-sm font-medium tabular-nums text-slate-800 dark:text-slate-100">
          {fmt(node.closing, currency)}
        </td>
      </tr>
      {hasChildren &&
        isOpen &&
        node.children.map((child) => (
          <TreeRow
            key={child.id}
            node={child}
            depth={depth + 1}
            expanded={expanded}
            toggle={toggle}
            currency={currency}
          />
        ))}
    </>
  );
}

/* ---------------------------- SectionTable ---------------------------- */

function SectionTable({ title, data, total, expanded, toggle, currency }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="bg-[#1c4e80] px-4 py-2 dark:bg-[#123a5e]">
        <h3 className="text-sm font-semibold tracking-wide text-white">
          {title}
        </h3>
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-slate-300 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            <th className="py-1.5 pl-3 pr-2 text-left font-semibold">
              Account
            </th>
            <th className="px-2 py-1.5 text-right font-semibold">Opening</th>
            <th className="px-2 py-1.5 text-right font-semibold">
              During Period
            </th>
            <th className="py-1.5 pl-2 pr-4 text-right font-semibold">
              Closing
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((node) => (
            <TreeRow
              key={node.id}
              node={node}
              depth={0}
              expanded={expanded}
              toggle={toggle}
              currency={currency}
            />
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-4 border-double border-slate-400 bg-slate-100 font-semibold dark:border-slate-600 dark:bg-slate-800">
            <td className="py-2 pl-3 pr-2 text-sm text-slate-800 dark:text-slate-100">
              Total {title}
            </td>
            <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
              {fmt(total.opening, currency)}
            </td>
            <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
              {fmt(total.change, currency)}
            </td>
            <td className="py-2 pl-2 pr-4 text-right text-sm tabular-nums text-slate-900 dark:text-white">
              {fmt(total.opening + total.change, currency)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/* ---------------------------- Ratios ---------------------------- */

function RatioCard({ label, value, hint }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold tabular-nums text-[#1c4e80] dark:text-blue-300">
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
        {hint}
      </div>
    </div>
  );
}

/* ---------------------------- FilterBar ---------------------------- */

function FilterBar({
  dateRange,
  setDateRange,
  dealer,
  setDealer,
  dealerOptions,
  onSubmit,
  onReset,
}) {
  return (
    <div className="rounded-lg border border-slate-200 shadow-sm dark:border-slate-700 print:hidden">
      <div className="rounded-t-lg bg-gradient-to-r from-[#1c4e80] via-[#215e99] to-[#2d7cc9] px-5 py-2.5 dark:from-[#0f2f4d] dark:via-[#123a5e] dark:to-[#1c4e80]">
        <h3 className="text-sm font-semibold tracking-wide text-white">
          FILTER
        </h3>
      </div>
      <div className="flex flex-col gap-3 bg-gradient-to-br from-blue-50 via-white to-slate-50 p-4 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex-1">
          <LabelField htmlFor="date">Date</LabelField>
          <TailwindDatePicker
            className="z-50"
            value={dateRange}
            onChange={(range) =>
              setDateRange(range ?? { startDate: null, endDate: null })
            }
          />
        </div>

        <div className="flex-1">
          <LabelField htmlFor="dealer">Dealer</LabelField>
          <SelectField
            name="dealer"
            placeholder="Selected Dealer..."
            options={dealerOptions}
            value={dealer}
            onChange={setDealer}
          />
        </div>

        <div className="flex gap-2 sm:shrink-0">
          <button
            onClick={onReset}
            className="rounded-md bg-gradient-to-r from-rose-500 to-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:from-rose-600 hover:to-rose-700 dark:from-rose-600 dark:to-rose-700 dark:hover:from-rose-700 dark:hover:to-rose-800"
          >
            RESET
          </button>
          <button
            onClick={onSubmit}
            className="rounded-md bg-gradient-to-r from-[#1c4e80] to-[#2d7cc9] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:from-[#173f68] hover:to-[#2569ac] dark:from-[#123a5e] dark:to-[#1c4e80] dark:hover:from-[#0f2f4d] dark:hover:to-[#173f68]"
          >
            SUBMIT
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- Main Component ---------------------------- */

export default function BalanceSheet() {
  const assetsComputed = computeTotals(ASSET_DATA);
  const liabComputed = computeTotals(LIABILITY_DATA);
  const equityComputed = computeTotals(EQUITY_DATA);

  const [dateRange, setDateRange] = useState(DEFAULT_RANGE);
  const [appliedRange, setAppliedRange] = useState(DEFAULT_RANGE);
  const [dealer, setDealer] = useState(null);
  const [appliedDealer, setAppliedDealer] = useState(null);

  const allIds = [...ASSET_DATA, ...LIABILITY_DATA, ...EQUITY_DATA].map(
    (n) => n.id,
  );
  const [expanded, setExpanded] = useState(new Set(allIds));

  const toggle = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const totalAssets = assetsComputed.opening + assetsComputed.change;
  const totalLiabilities = liabComputed.opening + liabComputed.change;
  const totalEquity = equityComputed.opening + equityComputed.change;
  const totalLiabEquity = totalLiabilities + totalEquity;
  const balanced = Math.abs(totalAssets - totalLiabEquity) < 0.01;

  const handlePrint = () => {
    // Expand every row so nothing is hidden when the page is printed
    setExpanded(new Set(allIds));
    // give React a tick to render the expanded rows before the print dialog opens
    setTimeout(() => window.print(), 50);
  };

  const handleFilterSubmit = () => {
    setAppliedRange(dateRange);
    setAppliedDealer(dealer);
  };

  const handleFilterReset = () => {
    setDateRange(DEFAULT_RANGE);
    setAppliedRange(DEFAULT_RANGE);
    setDealer(null);
    setAppliedDealer(null);
  };

  const handleExport = () => {
    const csv = buildCsv({
      meta: REPORT_META,
      assets: assetsComputed.nodes,
      liabilities: liabComputed.nodes,
      equity: equityComputed.nodes,
      totalAssets,
      totalLiabilities,
      totalEquity,
    });
    const safeName = REPORT_META.companyName.replace(/[^\w\-]+/g, "_");
    downloadCsv(csv, `${safeName}_Balance_Sheet.csv`);
  };

  // Ratios (using illustrative current/quick asset & liability splits from demo data)
  const currentAssetsNode = assetsComputed.nodes.find(
    (n) => n.id === "current-assets",
  );
  const currentLiabNode = liabComputed.nodes.find(
    (n) => n.id === "current-liab",
  );
  const inventoryClosing =
    currentAssetsNode?.children.find((c) => c.id === "inventory")?.closing ?? 0;

  const currentAssets = currentAssetsNode?.closing ?? 0;
  const currentLiab = currentLiabNode?.closing ?? 0;
  const currentRatio = currentLiab ? currentAssets / currentLiab : 0;
  const quickRatio = currentLiab
    ? (currentAssets - inventoryClosing) / currentLiab
    : 0;
  const debtToEquity = totalEquity ? totalLiabilities / totalEquity : 0;
  const workingCapital = currentAssets - currentLiab;

  return (
    <div className="min-h-screen w-full bg-slate-100 dark:bg-slate-950 print:bg-white print:p-0 dark:print:bg-white">
      <div className="flex flex-col gap-4 print:gap-0 print:p-0">
        <FilterBar
          dateRange={dateRange}
          setDateRange={setDateRange}
          dealer={dealer}
          setDealer={setDealer}
          dealerOptions={DEALER_OPTIONS}
          onSubmit={handleFilterSubmit}
          onReset={handleFilterReset}
        />

        <div
          id="balance-sheet-printable"
          className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 print:max-w-none print:rounded-none print:border-none print:shadow-none"
        >
          <div className="flex flex-col gap-3 bg-[#1c4e80] px-5 py-4 dark:bg-[#123a5e] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-blue-200">
                Financial Statement
              </p>
              <h1 className="text-lg font-semibold text-white sm:text-xl">
                {REPORT_META.companyName}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-[#1c4e80] hover:bg-blue-50 dark:bg-slate-100 dark:hover:bg-white"
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
              <SimpleViewPrint>
                <BalanceSheetPrint
                  assets={assetsComputed.nodes}
                  liabilities={liabComputed.nodes}
                  equity={equityComputed.nodes}
                  totalAssets={{
                    opening: assetsComputed.opening,
                    change: assetsComputed.change,
                  }}
                  totalLiabilities={{
                    opening: liabComputed.opening,
                    change: liabComputed.change,
                  }}
                  totalEquity={{
                    opening: equityComputed.opening,
                    change: equityComputed.change,
                  }}
                  totalLiabEquity={
                    liabComputed.opening +
                    liabComputed.change +
                    equityComputed.opening +
                    equityComputed.change
                  }
                  fromDate={appliedRange.startDate}
                  toDate={appliedRange.endDate}
                />
              </SimpleViewPrint>
            </div>
          </div>
          {/* Title + date range */}
          <div className="border-b border-slate-200 bg-white px-5 py-4 text-center dark:border-slate-700 dark:bg-slate-900">
            <h2 className="text-base font-bold tracking-wide text-slate-800 dark:text-slate-100 sm:text-lg">
              BALANCE SHEET
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              From{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {formatDisplayDate(appliedRange.startDate)}
              </span>{" "}
              to{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {formatDisplayDate(appliedRange.endDate)}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
              All amounts in {REPORT_META.currency} unless otherwise noted
            </p>
          </div>
          {/* Assets | Liabilities & Equity */}
          <div className="flex flex-col divide-y divide-slate-200 dark:divide-slate-700 lg:flex-row lg:divide-x lg:divide-y-0">
            <SectionTable
              title="Assets"
              data={assetsComputed.nodes}
              total={assetsComputed}
              expanded={expanded}
              toggle={toggle}
              currency={REPORT_META.currency}
            />
            <div className="min-w-0 flex-1">
              <SectionTable
                title="Liabilities"
                data={liabComputed.nodes}
                total={liabComputed}
                expanded={expanded}
                toggle={toggle}
                currency={REPORT_META.currency}
              />
              <div className="mt-3">
                <SectionTable
                  title="Owner's Equity"
                  data={equityComputed.nodes}
                  total={equityComputed}
                  expanded={expanded}
                  toggle={toggle}
                  currency={REPORT_META.currency}
                />
              </div>
            </div>
          </div>
          {/* Grand totals / balance check */}
          <div className="grid grid-cols-1 gap-px bg-slate-200 dark:bg-slate-700 sm:grid-cols-2">
            <div className="flex items-center justify-between bg-slate-800 px-5 py-3 dark:bg-slate-900">
              <span className="text-sm font-semibold text-white">
                Total Assets
              </span>
              <span className="text-base font-bold tabular-nums text-white">
                {fmt(totalAssets, REPORT_META.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800 px-5 py-3 dark:bg-slate-900">
              <span className="text-sm font-semibold text-white">
                Total Liabilities &amp; Owner's Equity
              </span>
              <span className="text-base font-bold tabular-nums text-white">
                {fmt(totalLiabEquity, REPORT_META.currency)}
              </span>
            </div>
          </div>
          <div
            className={`px-5 py-2 text-center text-xs font-medium ${
              balanced
                ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
            }`}
          >
            {balanced
              ? "✓ Balance Sheet is balanced"
              : "⚠ Balance Sheet is out of balance — check entries"}
          </div>
          {/* Common Financial Ratios */}
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-5 dark:border-slate-700 dark:bg-slate-800/60">
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-slate-700 dark:text-slate-300">
              Common Financial Ratios
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <RatioCard
                label="Current Ratio"
                value={currentRatio.toFixed(2)}
                hint="Current Assets / Current Liab."
              />
              <RatioCard
                label="Quick Ratio"
                value={quickRatio.toFixed(2)}
                hint="(Curr. Assets - Inventory) / Curr. Liab."
              />
              <RatioCard
                label="Debt to Equity"
                value={debtToEquity.toFixed(2)}
                hint="Total Liabilities / Total Equity"
              />
              <RatioCard
                label="Working Capital"
                value={fmt(workingCapital, REPORT_META.currency)}
                hint="Current Assets - Current Liab."
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
