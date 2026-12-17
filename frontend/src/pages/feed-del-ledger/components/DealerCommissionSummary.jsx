import React from "react";

const DealerCommissionSummary = ({ data = [] }) => {
  if (!data.length) return null;

  return (
    <div className="my-2 rounded-md px-3 py-2">
      {/* Header */}
      <div className="mb-2">
        <h6 className="text-sm font-semibold uppercase tracking-wide">
          Product Wise Commission
        </h6>
      </div>

      {/* Badge Grid */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {data.map((row, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-md border border-slate-700 px-3 py-1.5 text-xs font-semibold"
          >
            <span className="truncate">{row.shortName}</span>

            <span className="ml-2 text-emerald-400">
              {Number(row.totalPrice || 0).toLocaleString()}
            </span>

            <span className="mx-1">|</span>

            {/* MT color */}
            <span className="text-sky-400">
              MT: {Number(row?.monthlyTargetQuantity || 0).toLocaleString()}
            </span>

            <span className="mx-1">|</span>

            {/* YT color */}
            <span className="text-amber-400">
              YT: {Number(row?.yearlyTargetQuantity || 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DealerCommissionSummary;
