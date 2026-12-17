import React, { useState } from "react";
import { ChevronRight, ChevronDown, Calendar, Printer } from "lucide-react";
import AccountTrialBalancePrint from "@/old/pages/account-trial-balance/AccountTrialBalancePrint.jsx";
import SimpleViewPrint from "@/old/components/printing/SimpleViewPrint.jsx";
import {
  InputField,
  LabelField,
  SelectField,
  TailwindDatePicker,
} from "@/old/components/ui/FromField.jsx";

/* ----------------------------------------------------------------
   DEMO DATA
------------------------------------------------------------------- */

const TRIAL_BALANCE_DATA = [
  {
    id: "current-assets",
    label: "Current Assets",
    children: [
      {
        id: "cash-in-hand",
        label: "Cash In Hand",
        children: [
          {
            id: "petty-cash",
            code: "200001",
            label: "Petty Cash",
            beginning: 500,
            debit: 200,
            credit: 50,
          },
          {
            id: "cash-bank",
            code: "200002",
            label: "Cash at Bank",
            beginning: 18500,
            debit: 4500,
            credit: 3200,
          },
        ],
      },
      {
        id: "inventory",
        label: "Inventory",
        children: [
          {
            id: "product-a",
            code: "ABA001P",
            label: "Product A - Widgets",
            beginning: 6200,
            debit: 1200,
            credit: 900,
          },
          {
            id: "product-b",
            code: "ABA002P",
            label: "Product B - Gadgets",
            beginning: 3400,
            debit: 600,
            credit: 750,
          },
        ],
      },
      {
        id: "accounts-receivable",
        label: "Accounts Receivable",
        beginning: 5100,
        debit: 2100,
        credit: 1600,
      },
    ],
  },
  {
    id: "current-liabilities",
    label: "Current Liabilities",
    children: [
      {
        id: "accounts-payable",
        label: "Accounts Payable",
        beginning: 3800,
        debit: 1400,
        credit: 1900,
      },
    ],
  },
  {
    id: "operating-revenue",
    label: "Operating Revenue",
    children: [
      {
        id: "sales-revenue",
        label: "Sales Revenue",
        beginning: 0,
        debit: 300,
        credit: 1950,
      },
      {
        id: "service-revenue",
        label: "Service Revenue",
        beginning: 0,
        debit: 150,
        credit: 100,
      },
    ],
  },
];

const REPORT_META = {
  companyName: "Axes Business",
  tagline:
    "A Comprehensive thought together, for better and individual growth.",
  breadcrumb: ["Dashboard", "Financials", "Trial Balance"],
  defaultFrom: "2026-06-17",
  defaultTo: "2026-07-16",
};

const DEALER_OPTIONS = [
  { value: "dealer-1", label: "Dealer One" },
  { value: "dealer-2", label: "Dealer Two" },
  { value: "dealer-3", label: "Dealer Three" },
];

/* ---------------------------- helpers ---------------------------- */

const CURRENCY = "৳";

const fmt = (n) => {
  const neg = n < 0;
  const abs = Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return neg ? `(${CURRENCY}${abs})` : `${CURRENCY}${abs}`;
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

function computeTotals(nodes) {
  let beginning = 0;
  let debit = 0;
  let credit = 0;
  const withTotals = nodes.map((node) => {
    if (node.children) {
      const child = computeTotals(node.children);
      beginning += child.beginning;
      debit += child.debit;
      credit += child.credit;
      return {
        ...node,
        children: child.nodes,
        beginning: child.beginning,
        debit: child.debit,
        credit: child.credit,
        net: child.debit - child.credit,
        ending: child.beginning + (child.debit - child.credit),
      };
    } else {
      beginning += node.beginning;
      debit += node.debit;
      credit += node.credit;
      return {
        ...node,
        net: node.debit - node.credit,
        ending: node.beginning + (node.debit - node.credit),
      };
    }
  });
  return { nodes: withTotals, beginning, debit, credit };
}

/* ---------------------------- TreeRow ---------------------------- */

const SECTION_TINTS = {
  "current-assets": "bg-sky-50 dark:bg-sky-950/50",
  "current-liabilities": "bg-emerald-50 dark:bg-emerald-950/40",
  "operating-revenue": "bg-emerald-50 dark:bg-emerald-950/40",
};

function TreeRow({ node, depth, expanded, toggle, sectionTint }) {
  const hasChildren = !!node.children?.length;
  const isOpen = expanded.has(node.id);
  const isTopLevel = depth === 0;

  return (
    <>
      <tr
        className={`border-b border-slate-200 dark:border-slate-800 ${
          isTopLevel
            ? `${sectionTint} font-semibold`
            : hasChildren
              ? "bg-slate-50/70 font-medium dark:bg-slate-800/60"
              : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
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
                isTopLevel
                  ? "text-slate-800 dark:text-slate-100"
                  : "text-slate-600 dark:text-slate-300"
              }
            >
              {node.code ? `${node.code}: ` : ""}
              {node.label}
            </span>
          </div>
        </td>
        <td className="px-2 py-1.5 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {fmt(node.beginning)}
        </td>
        <td className="px-2 py-1.5 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {fmt(node.debit)}
        </td>
        <td className="px-2 py-1.5 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {fmt(node.credit)}
        </td>
        <td className="px-2 py-1.5 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {fmt(node.net)}
        </td>
        <td className="py-1.5 pl-2 pr-4 text-right text-sm font-medium tabular-nums text-slate-800 dark:text-slate-100">
          {fmt(node.ending)}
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
            sectionTint={sectionTint}
          />
        ))}
    </>
  );
}

/* ---------------------------- Filter panel ---------------------------- */

function FilterPanel({
  dateRange,
  setDateRange,
  dealer,
  setDealer,
  dealerOptions,
  onSubmit,
  onReset,
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 print:hidden">
      <div className="flex items-center justify-between rounded-t-md bg-slate-700 px-4 py-2.5 dark:bg-slate-800">
        <h3 className="text-sm font-semibold tracking-wide text-white">
          FILTER
        </h3>
      </div>
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:gap-4">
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
          <LabelField htmlFor="dealer">Company</LabelField>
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
            className="rounded-md bg-rose-500 px-4 py-[9px] text-base font-medium text-white hover:bg-rose-600 dark:bg-rose-600 dark:hover:bg-rose-700"
          >
            RESET
          </button>
          <button
            onClick={onSubmit}
            className="rounded-md bg-indigo-600 px-4 py-[9px] text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            SUBMIT
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- Main Component ---------------------------- */

const DEFAULT_RANGE = {
  startDate: REPORT_META.defaultFrom,
  endDate: REPORT_META.defaultTo,
};

export default function TrialBalance() {
  const [dateRange, setDateRange] = useState(DEFAULT_RANGE);
  const [appliedRange, setAppliedRange] = useState(DEFAULT_RANGE);
  const [dealer, setDealer] = useState(null);
  const [appliedDealer, setAppliedDealer] = useState(null);

  const computed = computeTotals(TRIAL_BALANCE_DATA);
  const allIds = [];
  (function collect(nodes) {
    nodes.forEach((n) => {
      if (n.children?.length) {
        allIds.push(n.id);
        collect(n.children);
      }
    });
  })(TRIAL_BALANCE_DATA);
  const [expanded, setExpanded] = useState(new Set(allIds));

  const toggle = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const totalDebit = computed.debit;
  const totalCredit = computed.credit;
  const totalBeginning = computed.beginning;
  const totalNet = totalDebit - totalCredit;
  const totalEnding = totalBeginning + totalNet;
  const mismatch = totalDebit - totalCredit;
  const balanced = Math.abs(mismatch) < 0.005;

  const handleSubmit = () => {
    setAppliedRange(dateRange);
    setAppliedDealer(dealer);
  };

  const handleReset = () => {
    setDateRange(DEFAULT_RANGE);
    setAppliedRange(DEFAULT_RANGE);
    setDealer(null);
    setAppliedDealer(null);
  };

  return (
    <div className="min-h-screen w-full">
      <div>
        <div className="flex flex-col gap-4">
          <FilterPanel
            dateRange={dateRange}
            setDateRange={setDateRange}
            dealer={dealer}
            setDealer={setDealer}
            dealerOptions={DEALER_OPTIONS}
            onSubmit={handleSubmit}
            onReset={handleReset}
          />

          <div
            id="trial-balance-printable"
            className="min-w-0 flex-1 overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between bg-[#1c7bb0] px-4 py-2 dark:bg-[#123f57]">
              <h2 className="text-sm font-semibold tracking-wide text-white">
                TRIAL BALANCE
              </h2>
              <SimpleViewPrint>
                <AccountTrialBalancePrint
                  data={computed.nodes}
                  companyName={REPORT_META.companyName}
                  currency={CURRENCY}
                  fromDate={appliedRange.startDate}
                  toDate={appliedRange.endDate}
                  totalBeginning={totalBeginning}
                  totalDebit={totalDebit}
                  totalCredit={totalCredit}
                  totalNet={totalNet}
                  totalEnding={totalEnding}
                  mismatch={mismatch}
                />
              </SimpleViewPrint>
            </div>
            <h3 className="pt-3 text-center text-base font-bold tracking-wide text-slate-800 dark:text-slate-100">
              TRIAL BALANCE
            </h3>
            <p className="pb-3 text-center text-xs text-slate-400 dark:text-slate-500">
              All amounts in {CURRENCY} unless otherwise noted
            </p>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-300 bg-slate-200 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                    <th
                      rowSpan={3}
                      className="w-1/3 py-2 pl-3 pr-2 text-left align-bottom font-semibold"
                    >
                      Head of Accounts
                    </th>
                    <th
                      rowSpan={3}
                      className="px-2 text-right align-bottom font-semibold"
                    >
                      Beginning Balance
                      <div className="mt-0.5 text-[10px] font-medium normal-case text-slate-400 dark:text-slate-500">
                        {formatDisplayDate(appliedRange.startDate)}
                      </div>
                    </th>
                    <th
                      colSpan={3}
                      className="border-b border-slate-300 px-2 py-1.5 text-center font-semibold dark:border-slate-700"
                    >
                      During the Period
                    </th>
                    <th
                      rowSpan={3}
                      className="px-2 pr-4 text-right align-bottom font-semibold"
                    >
                      Ending Balance
                      <div className="mt-0.5 text-[10px] font-medium normal-case text-slate-400 dark:text-slate-500">
                        {formatDisplayDate(appliedRange.endDate)}
                      </div>
                    </th>
                  </tr>
                  <tr className="border-b border-slate-300 dark:border-slate-700">
                    <th
                      colSpan={3}
                      className="px-2 py-1 text-center text-[10px] font-medium normal-case text-slate-400 dark:text-slate-500"
                    >
                      From: {formatDisplayDate(appliedRange.startDate)} To:{" "}
                      {formatDisplayDate(appliedRange.endDate)}
                    </th>
                  </tr>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700">
                    <th className="px-2 py-1.5 text-right font-semibold">
                      Debit
                    </th>
                    <th className="px-2 py-1.5 text-right font-semibold">
                      Credit
                    </th>
                    <th className="px-2 py-1.5 text-right font-semibold">
                      Net Activity
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {computed.nodes.map((node) => (
                    <TreeRow
                      key={node.id}
                      node={node}
                      depth={0}
                      expanded={expanded}
                      toggle={toggle}
                      sectionTint={
                        SECTION_TINTS[node.id] ||
                        "bg-slate-50 dark:bg-slate-800/50"
                      }
                    />
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-rose-200 bg-rose-50 font-semibold dark:border-rose-900/50 dark:bg-rose-950/30">
                    <td className="py-2 pl-3 pr-2 text-sm text-slate-800 dark:text-slate-100">
                      Total Debit
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalBeginning)}
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalDebit)}
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-400 dark:text-slate-600">
                      —
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalNet)}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalEnding)}
                    </td>
                  </tr>
                  <tr className="border-b border-rose-200 bg-rose-50 font-semibold dark:border-rose-900/50 dark:bg-rose-950/30">
                    <td className="py-2 pl-3 pr-2 text-sm text-slate-800 dark:text-slate-100">
                      Total Credit
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalBeginning)}
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-400 dark:text-slate-600">
                      —
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalCredit)}
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalNet)}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(totalEnding)}
                    </td>
                  </tr>
                  <tr className="border-t-4 border-double border-slate-400 bg-rose-100 font-bold dark:border-slate-600 dark:bg-rose-950/50">
                    <td className="py-2 pl-3 pr-2 text-sm text-slate-800 dark:text-slate-100">
                      Mismatch
                    </td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(0)}
                    </td>
                    <td colSpan={2}></td>
                    <td className="px-2 py-2 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(mismatch)}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right text-sm tabular-nums text-slate-800 dark:text-slate-100">
                      {fmt(0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div
              className={`px-4 py-2 text-center text-xs font-medium ${
                balanced
                  ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
              }`}
            >
              {balanced
                ? "✓ Books are balanced — Total Debit equals Total Credit"
                : "⚠ Mismatch detected — Total Debit ≠ Total Credit"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
