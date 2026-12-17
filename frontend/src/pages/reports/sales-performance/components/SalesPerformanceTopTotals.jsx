import React from "react";

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const fmt = (v, d = 2) =>
  toNum(v).toLocaleString("en-BD", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

const cardConfig = [
  { key: "sale_qty", label: "Sale Qty", isAmount: false },
  { key: "return_qty", label: "Return Qty", isAmount: false },
  { key: "net_qty", label: "Net Qty", isAmount: false, isNet: true },

  { key: "production_qty", label: "Production Qty", isAmount: false },

  { key: "sale_amount", label: "Sale Amount", isAmount: true },
  { key: "return_amount", label: "Return Amount", isAmount: true },
  { key: "net_amount", label: "Net Amount", isAmount: true, isNet: true },
];

const valueColorClass = (isNet, value) => {
  if (!isNet) return "text-slate-800 dark:text-slate-100";
  if (toNum(value) > 0) return "text-emerald-600 dark:text-emerald-400";
  if (toNum(value) < 0) return "text-red-600 dark:text-red-400";
  return "text-slate-800 dark:text-slate-100";
};

const metaTypeLabel = (types = []) => {
  if (!Array.isArray(types) || !types.length) return "All";
  return types.map((t) => String(t || "").toUpperCase()).join(", ");
};

const SalesPerformanceTopTotals = ({ totals, meta }) => {
  if (!totals) return null;

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/60">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h6 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Top Totals
          </h6>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Range:</span>{" "}
            {meta?.month_label || "-"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Types: {metaTypeLabel(meta?.types)}
          </span>

          {meta?.previous_start && meta?.previous_end ? (
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Prev: {meta.previous_start} → {meta.previous_end}
            </span>
          ) : null}
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-7">
        {cardConfig.map((c) => {
          const raw = totals?.[c.key] ?? 0;
          const val = fmt(raw, 2);
          const color = valueColorClass(c.isNet, raw);

          return (
            <div
              key={c.key}
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 shadow-sm transition-all hover:shadow-md dark:border-slate-700 dark:bg-slate-800/50"
            >
              <p className="mb-1 text-[11px] font-medium tracking-wide text-slate-600 dark:text-slate-400">
                {c.label}
              </p>

              <p className={`text-lg font-bold leading-tight ${color}`}>
                {val}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SalesPerformanceTopTotals;
