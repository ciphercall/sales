import React, { useMemo } from "react";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

const MetricCard = ({ label, value }) => {
  return (
    <div className="group rounded-lg border border-slate-700/50 p-2.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-medium uppercase tracking-wide">
            {label}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-semibold leading-5">
            {nf(value)}
          </div>
        </div>
        {/* tiny accent dot */}
        <div className="mt-0.5 h-2 w-2 flex-none rounded-full bg-slate-600/60 group-hover:bg-slate-400/70" />{" "}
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
          {loading ? (
            <span className="rounded-full border border-slate-700/60 px-2 py-0.5 text-[10px]">
              Loading...
            </span>
          ) : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-8">
        {/* <MetricCard label="Dealers" value={totals?.dealers} /> */}
        <MetricCard label="Balance" value={totals?.currentBalance} />
        <MetricCard label="M Target" value={totals?.monthlyTargetQuantity} />
        <MetricCard label="Y Target" value={totals?.yearlyTargetQuantity} />
        <MetricCard label="I CashBack" value={totals?.incentiveCashBack} />
        <MetricCard label="Sale Qty (Bag)" value={totals?.totalSaleQtyBag} />
        <MetricCard label="Sale Amount" value={saleAmount} />
        {/* <MetricCard label="Due Amount" value={dueAmount} /> */}
        <MetricCard label="Due Limit" value={dueLimitTotal} />
        <MetricCard label="Received Total" value={received} />
      </div>
    </div>
  );
}
