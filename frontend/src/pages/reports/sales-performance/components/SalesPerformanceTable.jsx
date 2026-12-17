import { TableCard, TablePagination } from "@/components/table";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import PerformanceView from "./PerformanceView";
import React, { useMemo, useState } from "react";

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
  onReload,
}) => {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / limit) - 1),
  );
  const ordered = useMemo(() => {
    if (groupBy !== "monthly") return rows;
    const grouped = groupByType(rows);
    return grouped.order.flatMap((type) => grouped.map.get(type));
  }, [rows, groupBy]);
  const visible = ordered.slice(current * limit, (current + 1) * limit);
  const isMonthly = groupBy === "monthly";

  const grouped = useMemo(() => {
    return isMonthly ? groupByType(visible) : null;
  }, [isMonthly, visible]);

  return (
    <TableCard
      title="Sales Performance Details"
      compactHeaderActions
      onReload={onReload}
      loading={loading}
      headerActions={<ExportCSV data={rows} />}
    >
      <div className="px-3 pb-2 text-right text-sm">{rows.length} records</div>
      <div className="max-h-[82.5vh] overflow-auto">
        <table className="w-full min-w-[1800px] border-collapse text-sm [&_td]:border-amber-500 dark:[&_td]:border-yellow-900 [&_th]:border-amber-500 dark:[&_th]:border-yellow-900 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-amber-500 dark:[&_thead_th]:bg-yellow-900">
          <thead>
            <tr className="bg-amber-500 text-white dark:bg-yellow-900">
              <th className="w-px whitespace-nowrap border p-2 text-left">
                Actions
              </th>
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
                <td colSpan={14} className="border p-4 text-center">
                  Filter দিয়ে Search চাপুন
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={14} className="border p-4 text-center">
                  No data found
                </td>
              </tr>
            ) : isMonthly ? (
              //  MONTHLY: group by Type, SN & Type show once using rowSpan
              grouped.order.map((type, gIdx) => {
                const groupRows = grouped.map.get(type) || [];
                const span = groupRows.length || 1;

                return groupRows.map((r, i) => (
                  <tr
                    key={`${type}-${r?.month}-${i}`}
                    className="odd:bg-slate-50 dark:odd:bg-slate-800/50"
                  >
                    <td className="w-px whitespace-nowrap border p-2">
                      <PerformanceView row={r} />
                    </td>
                    {i === 0 && (
                      <td
                        rowSpan={span}
                        className="border p-2 text-center align-middle"
                      >
                        {groupByType(rows).order.indexOf(type) + 1}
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
              visible.map((r, i) => (
                <tr
                  key={`${r.type}-${i}`}
                  className="odd:bg-slate-50 dark:odd:bg-slate-800/50"
                >
                  <td className="w-px whitespace-nowrap border p-2">
                    <PerformanceView row={r} />
                  </td>
                  <td className="border p-2 text-center">
                    {current * limit + i + 1}
                  </td>
                  <td className="border p-2 font-semibold">{r.type}</td>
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
              ))
            )}
          </tbody>
          {searched && footerTotals && (
            <tfoot className="sticky bottom-0 z-10 bg-amber-100 font-semibold dark:bg-yellow-950">
              <tr>
                <td colSpan={4} className="border p-2">
                  Total
                </td>
                {[
                  "sale_qty",
                  "return_qty",
                  "net_qty",
                  "production_qty",
                  "sale_amount",
                  "return_amount",
                  "net_amount",
                  "payment_amount",
                  "qty_change_pct",
                  "amount_change_pct",
                ].map((key) => (
                  <td key={key} className="border p-2 text-right">
                    {footerTotals[key] == null
                      ? "—"
                      : key.endsWith("_pct")
                        ? `${Number(footerTotals[key]).toFixed(2)}%`
                        : key.endsWith("_amount")
                          ? amt(footerTotals[key])
                          : qty(footerTotals[key])}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <TablePagination
        pagination={{
          first: current * limit,
          rows: limit,
          page: current,
          totalRecords: rows.length,
        }}
        rowsPerPageOptions={[25, 50, 75, 100]}
        loadDeliveries={(page, rows) => {
          setLimit(rows);
          setPage(page - 1);
        }}
      />
    </TableCard>
  );
};

export default SalesPerformanceTable;
