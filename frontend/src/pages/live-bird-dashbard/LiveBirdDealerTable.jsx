// ─────────────────────────────────────────────────────────────────────────────
// live-bird-dashboard/LiveBirdDealerTable.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import {
  SectionCard,
  TabBar,
  DuePill,
  usePagination,
  Pagination,
} from "./ui.jsx";
import { fmt, cur } from "./constants.js";

const SORT_TABS = [
  { label: "By amount", value: "amount" },
  { label: "By qty", value: "qty" },
  { label: "By due", value: "due" },
];

const HEADERS = [
  { label: "Dealer", align: "left" },
  { label: "Orders", align: "right" },
  { label: "Qty (Pcs)", align: "right" },
  { label: "Weight (Kg)", align: "right" },
  { label: "Order Amount", align: "right" },
  { label: "Payment", align: "right" },
  { label: "Due Status", align: "right" },
];

function sortDealers(dealers, mode) {
  return [...dealers].sort((a, b) => {
    if (mode === "qty") return b.orderQty - a.orderQty;
    if (mode === "due") return b.dueAgainstThisPeriod - a.dueAgainstThisPeriod;
    return b.orderAmount - a.orderAmount;
  });
}

export default function LiveBirdDealerTable({ dealers }) {
  const [sortMode, setSortMode] = useState("amount");
  const sorted = sortDealers(dealers, sortMode);
  const paged = usePagination(sorted, 10);

  useEffect(() => {
    paged.reset();
  }, [sortMode]);

  return (
    <SectionCard>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Dealer performance
        </h3>
        <TabBar tabs={SORT_TABS} active={sortMode} onChange={setSortMode} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-xs">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              {HEADERS.map((h) => (
                <th
                  key={h.label}
                  className={`py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 text-${h.align} ${h.align === "left" ? "w-1/3" : ""}`}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.slice.map((d) => (
              <tr
                key={d.dealerId}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td
                  className="max-w-xs truncate py-1.5 pr-2 text-gray-700 dark:text-gray-300"
                  title={d.dealerName}
                >
                  {d.dealerName}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {d.orderCount}
                </td>
                <td className="py-1.5 text-right text-gray-600 dark:text-gray-300">
                  {fmt(d.orderQty)}
                </td>
                <td className="py-1.5 text-right text-gray-500 dark:text-gray-400">
                  {fmt(d.orderKg)}
                </td>
                <td className="py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">
                  {cur(d.orderAmount)}
                </td>
                <td className="py-1.5 text-right font-medium text-emerald-700 dark:text-emerald-400">
                  {cur(d.paymentReceiveAmount)}
                </td>
                <td className="py-1.5 text-right">
                  <DuePill due={d.dueAgainstThisPeriod} />
                </td>
              </tr>
            ))}
          </tbody>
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
