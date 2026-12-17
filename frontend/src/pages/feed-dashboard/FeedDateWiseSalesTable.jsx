import { SectionCard, usePagination, Pagination } from "./ui.jsx";
import { fmt, cur, shortDate } from "./constants.js";

const HEADERS = [
  { label: "Date", align: "left" },
  { label: "Order Bag", align: "right" },
  { label: "Order KG", align: "right" },
  { label: "Return Bag", align: "right" },
  { label: "Net Bag", align: "right" },
  { label: "Net KG", align: "right" },
  { label: "Net Amount", align: "right" },
  { label: "Payment", align: "right" },
  { label: "Orders", align: "right" },
];

export default function FeedDateWiseSalesTable({
  dailyChart,
  rawData,
  summary,
}) {
  const paged = usePagination(dailyChart, 10);

  return (
    <SectionCard title="Date-wise sales">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-xs">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              {HEADERS.map((h) => (
                <th
                  key={h.label}
                  className={`py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 text-${h.align}`}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.slice.map((row) => (
              <tr
                key={row.label}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td className="py-1.5 font-mono font-medium text-gray-600 dark:text-gray-400">
                  {shortDate(row.label)}
                </td>
                <td className="py-1.5 text-right text-gray-600 dark:text-gray-300">
                  {fmt(row.orderQty)}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {fmt(row.orderKg)}
                </td>
                <td
                  className={`py-1.5 text-right font-medium ${row.returnQty > 0 ? "text-rose-500" : "text-gray-300 dark:text-gray-600"}`}
                >
                  {row.returnQty > 0 ? fmt(row.returnQty) : "—"}
                </td>
                <td className="py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">
                  {fmt(row.netSalesQty)}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {fmt(row.netSalesKg)}
                </td>
                <td className="py-1.5 text-right text-gray-700 dark:text-gray-200">
                  {cur(row.netSalesAmount)}
                </td>
                <td className="py-1.5 text-right font-medium text-emerald-700 dark:text-emerald-400">
                  {row.paymentReceiveAmount > 0
                    ? cur(row.paymentReceiveAmount)
                    : "—"}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {rawData?.find((d) => d.date === row.label)?.order?.count ??
                    "—"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/60">
              <td className="py-2 text-[11px] font-bold text-gray-600 dark:text-gray-300">
                Total
              </td>
              <td className="py-2 text-right font-bold text-gray-700 dark:text-gray-200">
                {fmt(summary.orderQty)}
              </td>
              <td className="py-2 text-right font-bold text-gray-500">
                {fmt(summary.orderKg)}
              </td>
              <td className="py-2 text-right font-bold text-rose-500">
                {fmt(summary.returnQty)}
              </td>
              <td className="py-2 text-right font-bold text-gray-700 dark:text-gray-200">
                {fmt(summary.netSalesQty)}
              </td>
              <td className="py-2 text-right font-bold text-gray-500">
                {fmt(summary.netSalesKg)}
              </td>
              <td className="py-2 text-right font-bold text-gray-700 dark:text-gray-200">
                {cur(summary.netSalesAmount)}
              </td>
              <td className="py-2 text-right font-bold text-emerald-700 dark:text-emerald-400">
                {cur(summary.paymentReceiveAmount)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <Pagination
        page={paged.page}
        total={paged.total}
        setPage={paged.setPage}
      />
    </SectionCard>
  );
}
