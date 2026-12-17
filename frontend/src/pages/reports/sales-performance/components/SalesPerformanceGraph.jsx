import React, { useMemo } from "react";

const PALETTE = {
  green: "#16a34a",
  red: "#dc2626",
  gray: "#64748b",
};

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const colorByDirection = (direction, fallbackColor) => {
  if (direction === "increase") return PALETTE.green;
  if (direction === "decrease") return PALETTE.red;
  if (fallbackColor === "green") return PALETTE.green;
  if (fallbackColor === "red") return PALETTE.red;
  return PALETTE.gray;
};

const DirectionBadge = ({ direction = "flat" }) => {
  const map = {
    increase: {
      text: "Increase",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    },
    decrease: {
      text: "Decrease",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300",
    },
    flat: {
      text: "Flat",
      cls: "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-500/30 dark:bg-slate-500/15 dark:text-slate-300",
    },
  };

  const m = map[direction] || map.flat;

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${m.cls}`}
    >
      {m.text}
    </span>
  );
};

/**
 * Center-axis trend bar
 * - negative -> left side
 * - positive -> right side
 */
const CenterTrendBar = ({ value = 0, color = PALETTE.gray, maxAbs = 100 }) => {
  const abs = Math.abs(toNum(value));
  const widthHalfPct = Math.min((abs / Math.max(maxAbs, 1)) * 50, 50); // max 50% each side
  const isPositive = toNum(value) >= 0;

  const barStyle = isPositive
    ? { left: "50%", width: `${widthHalfPct}%`, backgroundColor: color }
    : {
        left: `${50 - widthHalfPct}%`,
        width: `${widthHalfPct}%`,
        backgroundColor: color,
      };

  return (
    <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700/80">
      {/* center axis */}
      <div
        className="absolute top-0 h-full w-[2px] bg-slate-400/80 dark:bg-slate-400"
        style={{ left: "50%" }}
      />
      {/* trend fill */}
      <div
        className="absolute top-0 h-full rounded-full transition-all duration-500"
        style={barStyle}
      />
    </div>
  );
};

const MetricRow = ({ label, value, direction, colorKey, maxAbs }) => {
  const val = toNum(value);
  const color = colorByDirection(direction, colorKey);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {val.toFixed(2)}%
          </span>
          <DirectionBadge direction={direction || "flat"} />
        </div>
      </div>

      <CenterTrendBar value={val} color={color} maxAbs={maxAbs} />

      <div className="flex items-center justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400">
        <span>-{Number(maxAbs).toFixed(0)}%</span>
        <span>0%</span>
        <span>+{Number(maxAbs).toFixed(0)}%</span>
      </div>
    </div>
  );
};

const SalesPerformanceGraph = ({ graph = [] }) => {
  const safeGraph = Array.isArray(graph) ? graph : [];
  if (!safeGraph.length) return null;

  // Global scale so all cards are comparable
  const maxAbs = useMemo(() => {
    const vals = safeGraph.flatMap((g) => [
      Math.abs(toNum(g?.qty_change_pct)),
      Math.abs(toNum(g?.amount_change_pct)),
    ]);
    const max = Math.max(0, ...vals);
    return Math.max(max, 10); // minimum scale
  }, [safeGraph]);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/60">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h6 className="text-base font-semibold text-slate-800 dark:text-slate-100">
          Trend Analysis (%)
        </h6>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: PALETTE.red }}
            />
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Decrease
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: PALETTE.green }}
            />
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Increase
            </span>
          </div>

          <div className="font-medium text-slate-500 dark:text-slate-400">
            Scale: ±{Number(maxAbs).toFixed(0)}%
          </div>
        </div>
      </div>

      {/* side-by-side cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {safeGraph.map((g, idx) => (
          <div
            key={`${g?.type || "type"}-${idx}`}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/50"
          >
            <div className="mb-3 flex items-center justify-between">
              <h6 className="text-2xl font-semibold leading-none text-slate-800 dark:text-slate-100">
                {g?.type || "N/A"}
              </h6>

              {/* overall indicator */}
              <DirectionBadge
                direction={g?.amount_change_direction || "flat"}
              />
            </div>

            <div className="space-y-4">
              <MetricRow
                label="Qty Trend"
                value={g?.qty_change_pct}
                direction={g?.qty_change_direction}
                colorKey={g?.qty_change_color}
                maxAbs={maxAbs}
              />

              <MetricRow
                label="Amount Trend"
                value={g?.amount_change_pct}
                direction={g?.amount_change_direction}
                colorKey={g?.amount_change_color}
                maxAbs={maxAbs}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SalesPerformanceGraph;
