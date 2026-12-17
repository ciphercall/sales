import React, { useMemo } from "react";

const fmt = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

const DealerProductBagSummary = ({ data = [] }) => {
  const rows = useMemo(
    () =>
      [...data].sort(
        (a, b) => Number(b.totalBag || 0) - Number(a.totalBag || 0),
      ),
    [data],
  );

  if (!rows.length) return null;

  return (
    <div className="my-1 rounded-md px-2 py-1">
      <div className="mb-1">
        <h6 className="text-xs font-semibold uppercase tracking-wide">
          Sale Wise Total Bag
        </h6>
      </div>

      {/* Compact badge list */}
      <div className="flex flex-wrap gap-1.5">
        {rows.map((row, i) => (
          <div
            key={`${row.shortName}-${i}`}
            className="inline-flex max-w-full items-center rounded-md border border-slate-700 px-2 py-1 text-[11px] font-semibold"
          >
            <span className="truncate">{row.shortName}</span>
            <span className="mx-2 opacity-70">|</span>
            <span className="text-cyan-400">Bag: {fmt(row.totalBag)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DealerProductBagSummary;
