import React, { useMemo } from "react";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

const metricColors = {
  blue: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
  cyan: "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300",
  violet:
    "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300",
  amber:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  rose: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  emerald:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
};
const MetricCard = ({ label, value, color = "blue" }) => {
  return (
    <div className={`rounded-lg border p-2.5 shadow-sm ${metricColors[color]}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-medium uppercase tracking-wide">
            {label}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-semibold leading-5">
            {nf(value)}
          </div>
        </div>
        <div className="mt-0.5 h-2 w-2 flex-none rounded-full bg-current opacity-70" />
      </div>
    </div>
  );
};

export default function DealerSaleCommissionSummary({
  totals = {},
  rows = [],
  dateRangeLabel = "",
  loading = false,
}) {
  const dueLimitTotal = useMemo(() => {
    const fromApi = Number(totals?.dueLimitTotal || 0);
    if (fromApi) return fromApi;

    return rows.reduce(
      (s, r) => s + Number(r?.dueLimit ?? r?.due_limit ?? 0),
      0,
    );
  }, [totals, rows]);

  const saleAmount = Number(totals?.totalSaleAmount || 0);
  const dueAmount = Number(totals?.dueAmount || 0);
  const received = Number(totals?.companyWiseReceivedTotal || 0);

  return (
    <div className="mb-3 rounded-xl border border-slate-700/60 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          {/* <div className="text-sm font-semibold text-slate-100">
            Summary Snapshot
          </div> */}
          <div className="truncate text-[11px]">
            Date Range: <span className="font-bold">{dateRangeLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          {/* <span>
            Rows:{" "}
            <span className="font-medium text-slate-200">{rows.length}</span>
          </span> */}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-8">
        {/* <MetricCard label="Dealers" value={totals?.dealers} color="blue" /> */}
        <MetricCard
          label="Balance"
          value={totals?.currentBalance}
          color="blue"
        />
        <MetricCard
          label="M Target"
          value={totals?.monthlyTargetQuantity}
          color="cyan"
        />
        <MetricCard
          label="Y Target"
          value={totals?.yearlyTargetQuantity}
          color="violet"
        />
        <MetricCard
          label="I CashBack"
          value={totals?.incentiveCashBack}
          color="emerald"
        />
        <MetricCard
          label="Sale Qty (Bag)"
          value={totals?.totalSaleQtyBag}
          color="cyan"
        />
        <MetricCard label="Sale Amount" value={saleAmount} color="violet" />
        {/* <MetricCard label="Due Amount" value={dueAmount} color="blue" /> */}
        <MetricCard label="Due Limit" value={dueLimitTotal} color="amber" />
        <MetricCard label="Received Total" value={received} color="emerald" />
      </div>
    </div>
  );
}
