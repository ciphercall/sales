import React, { useMemo } from "react";

const qty = (v) =>
  Number(v || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const amt = (v) =>
  Number(v || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const colorClass = (c) => {
  if (c === "green") return "text-green-600";
  if (c === "red") return "text-red-600";
  return "text-gray-600";
};

const groupByType = (rows = []) => {
  const map = new Map();
  const order = [];

  (rows || []).forEach((r) => {
    const t = r?.type || "N/A";
    if (!map.has(t)) {
      map.set(t, []);
      order.push(t);
    }
    map.get(t).push(r);
  });

  return { map, order };
};

const SalesPerformanceTable = ({
  rows = [],
  footerTotals = null,
  searched = false,
  loading = false,
  groupBy = "total",
}) => {
  const isMonthly = groupBy === "monthly";

  const grouped = useMemo(() => {
    return isMonthly ? groupByType(rows) : null;
  }, [isMonthly, rows]);

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[1200px] border-collapse">
        <thead>
          <tr className="bg-gray-100 dark:bg-slate-700">
            <th className="border p-2">SN</th>
            <th className="border p-2">Type</th>
            <th className="border p-2">Month</th>
            <th className="border p-2 text-right">Sale Qty</th>
            <th className="border p-2 text-right">Return Qty</th>
            <th className="border p-2 text-right">Net Qty</th>
            <th className="border p-2 text-right">Production Qty</th>
            <th className="border p-2 text-right">Sale Amount</th>
            <th className="border p-2 text-right">Return Amount</th>
            <th className="border p-2 text-right">Net Amount</th>
            <th className="border p-2 text-right">Payment Amount</th>
            <th className="border p-2 text-right">Qty Trend %</th>
            <th className="border p-2 text-right">Amount Trend %</th>
          </tr>
        </thead>

        <tbody>
          {!searched ? (
            <tr>
              <td colSpan={12} className="border p-4 text-center">
                Filter দিয়ে Search চাপুন
              </td>
            </tr>
          ) : loading ? (
            <tr>
              <td colSpan={12} className="border p-4 text-center">
                Loading...
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={12} className="border p-4 text-center">
                No data found
              </td>
            </tr>
          ) : isMonthly ? (
            //  MONTHLY: group by Type, SN & Type show once using rowSpan
            grouped.order.map((type, gIdx) => {
              const groupRows = grouped.map.get(type) || [];
              const span = groupRows.length || 1;

              return groupRows.map((r, i) => (
                <tr key={`${type}-${r?.month}-${i}`}>
                  {i === 0 && (
                    <td
                      rowSpan={span}
                      className="border p-2 text-center align-middle"
                    >
                      {gIdx + 1}
                    </td>
                  )}

                  {i === 0 && (
                    <td
                      rowSpan={span}
                      className="border p-2 align-middle font-semibold"
                    >
                      {type}
                    </td>
                  )}

                  <td className="border p-2">{r.month}</td>

                  <td className="border p-2 text-right">
                    {qty(r.sale_qty)}{" "}
                    <span className="text-xs text-gray-500">
                      ({r.qty_unit})
                    </span>
                  </td>
                  <td className="border p-2 text-right">
                    {qty(r.return_qty)}{" "}
                    <span className="text-xs text-gray-500">
                      ({r.qty_unit})
                    </span>
                  </td>
                  <td className="border p-2 text-right">
                    {qty(r.net_qty)}{" "}
                    <span className="text-xs text-gray-500">
                      ({r.qty_unit})
                    </span>
                  </td>
                  <td className="border p-2 text-right">
                    {qty(r.production_qty)}{" "}
                    <span className="text-xs text-gray-500">
                      ({r.qty_unit})
                    </span>
                  </td>

                  <td className="border p-2 text-right">
                    {amt(r.sale_amount)}
                  </td>
                  <td className="border p-2 text-right">
                    {amt(r.return_amount)}
                  </td>
                  <td className="border p-2 text-right font-semibold">
                    {amt(r.net_amount)}
                  </td>

                  <td className="border p-2 text-right font-semibold">
                    {amt(r.payment_amount)}
                  </td>

                  <td
                    className={`border p-2 text-right font-semibold ${colorClass(
                      r.qty_change_color,
                    )}`}
                  >
                    {Number(r.qty_change_pct || 0).toFixed(2)}%
                  </td>
                  <td
                    className={`border p-2 text-right font-semibold ${colorClass(
                      r.amount_change_color,
                    )}`}
                  >
                    {Number(r.amount_change_pct || 0).toFixed(2)}%
                  </td>
                </tr>
              ));
            })
          ) : (
            //  TOTAL rows
            rows.map((r, i) => (
              <tr key={`${r.type}-${i}`}>
                <td className="border p-2 text-center">{i + 1}</td>
                <td className="border p-2 font-semibold">{r.type}</td>
                <td className="border p-2">{r.month}</td>

                <td className="border p-2 text-right">
                  {qty(r.sale_qty)}{" "}
                  <span className="text-xs text-gray-500">({r.qty_unit})</span>
                </td>
                <td className="border p-2 text-right">
                  {qty(r.return_qty)}{" "}
                  <span className="text-xs text-gray-500">({r.qty_unit})</span>
                </td>
                <td className="border p-2 text-right">
                  {qty(r.net_qty)}{" "}
                  <span className="text-xs text-gray-500">({r.qty_unit})</span>
                </td>
                <td className="border p-2 text-right">
                  {qty(r.production_qty)}{" "}
                  <span className="text-xs text-gray-500">({r.qty_unit})</span>
                </td>

                <td className="border p-2 text-right">{amt(r.sale_amount)}</td>
                <td className="border p-2 text-right">
                  {amt(r.return_amount)}
                </td>
                <td className="border p-2 text-right font-semibold">
                  {amt(r.net_amount)}
                </td>
                <td className="border p-2 text-right font-semibold">
                  {amt(r.payment_amount)}
                </td>

                <td
                  className={`border p-2 text-right font-semibold ${colorClass(
                    r.qty_change_color,
                  )}`}
                >
                  {Number(r.qty_change_pct || 0).toFixed(2)}%
                </td>
                <td
                  className={`border p-2 text-right font-semibold ${colorClass(
                    r.amount_change_color,
                  )}`}
                >
                  {Number(r.amount_change_pct || 0).toFixed(2)}%
                </td>
              </tr>
            ))
          )}

          {searched && !loading && footerTotals && (
            <tr className="bg-gray-100 font-bold dark:bg-slate-700">
              <td className="border p-2 text-center" colSpan={3}>
                TOTAL
              </td>
              <td className="border p-2 text-right">
                {qty(footerTotals.sale_qty)}
              </td>
              <td className="border p-2 text-right">
                {qty(footerTotals.return_qty)}
              </td>
              <td className="border p-2 text-right">
                {qty(footerTotals.net_qty)}
              </td>
              <td className="border p-2 text-right">
                {qty(footerTotals.production_qty)}
              </td>
              <td className="border p-2 text-right">
                {amt(footerTotals.sale_amount)}
              </td>
              <td className="border p-2 text-right">
                {amt(footerTotals.return_amount)}
              </td>
              <td className="border p-2 text-right">
                {amt(footerTotals.net_amount)}
              </td>
              <td className="border p-2 text-right">-</td>
              <td className="border p-2 text-right">-</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default SalesPerformanceTable;
