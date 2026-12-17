// src/components/chicksBookingsComponents/GradeBar.jsx
import React from "react";

const GradeBar = ({ title, stock, booked, available }) => {
  return (
    <div className="relative w-full rounded bg-neutral-700 px-4 py-2 dark:bg-gray-700/50">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <span className="text-sm font-semibold text-emerald-400">
          {title || "—"}
        </span>

        <div className="flex flex-wrap items-center gap-2 md:absolute md:right-4 md:top-1/2 md:-translate-y-1/2 md:flex-nowrap">
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30 md:text-xs">
            Stock: {stock}
          </span>
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30 md:text-xs">
            BQty: {booked}
          </span>
          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-bold text-indigo-300 ring-1 ring-indigo-400/30 md:text-xs">
            Available: {available}
          </span>
        </div>
      </div>

      <div className="mt-2 h-[2px] w-full bg-yellow-600/50 md:w-[96%]" />
    </div>
  );
};

export default GradeBar;
