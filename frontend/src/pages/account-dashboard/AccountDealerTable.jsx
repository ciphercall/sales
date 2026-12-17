import { useEffect, useState } from "react";
import { SectionCard, TabBar, usePagination, Pagination } from "./ui.jsx";
import { cur, fmt } from "./constants.js";

const SORT_TABS = [
  { label: "By balance", value: "balance" },
  { label: "By chicks", value: "chicks" },
  { label: "By others", value: "others" },
];

const HEADERS = [
  { label: "Dealer", align: "left" },
  { label: "Code", align: "left" },
  { label: "Group", align: "left" },
  { label: "Current Balance", align: "right" },
  { label: "Chicks Bal.", align: "right" },
  { label: "Others Bal.", align: "right" },
];

function sortDealers(dealers, mode) {
  return [...dealers].sort((a, b) => {
    if (mode === "chicks")
      return (b.chicksCurrentBalance ?? 0) - (a.chicksCurrentBalance ?? 0);
    if (mode === "others")
      return (b.othersCurrentBalance ?? 0) - (a.othersCurrentBalance ?? 0);
    return (b.currentBalance ?? 0) - (a.currentBalance ?? 0);
  });
}

export default function AccountDealerTable({ dealers, cards }) {
  const [sortMode, setSortMode] = useState("balance");
  const sorted = sortDealers(dealers, sortMode);
  const paged = usePagination(sorted, 10);

  useEffect(() => {
    paged.reset();
  }, [sortMode]);

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Dealer accounts ({fmt(dealers.length)})
        </h3>
        <TabBar tabs={SORT_TABS} active={sortMode} onChange={setSortMode} />
      </div>

      {/* Mini stat strip */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.key}
            className="rounded-lg bg-gray-50 px-1 py-2 text-center dark:bg-gray-800/60"
          >
            <p className="mb-0.5 truncate text-[10px] text-gray-400 dark:text-gray-500">
              {c.label}
            </p>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
              {c.key.toLowerCase().includes("count")
                ? c.value.toLocaleString()
                : cur(c.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-xs">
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
            {paged.slice.map((d) => (
              <tr
                key={d.dealerId}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td
                  className="max-w-[220px] truncate py-1.5 font-medium text-gray-700 dark:text-gray-200"
                  title={d.tradeName}
                >
                  {d.tradeName}
                </td>
                <td className="py-1.5 font-mono text-gray-500 dark:text-gray-400">
                  {d.dealerCode}
                </td>
                <td className="py-1.5 text-gray-500 dark:text-gray-400">
                  {d.dealerGroup}
                </td>
                <td
                  className={`py-1.5 text-right font-semibold ${d.currentBalance < 0 ? "text-rose-500" : "text-gray-700 dark:text-gray-200"}`}
                >
                  {cur(d.currentBalance)}
                </td>
                <td
                  className={`py-1.5 text-right ${d.chicksCurrentBalance < 0 ? "text-rose-500" : "text-gray-500 dark:text-gray-400"}`}
                >
                  {d.chicksCurrentBalance ? cur(d.chicksCurrentBalance) : "—"}
                </td>
                <td
                  className={`py-1.5 text-right ${d.othersCurrentBalance < 0 ? "text-rose-500" : "text-gray-500 dark:text-gray-400"}`}
                >
                  {d.othersCurrentBalance ? cur(d.othersCurrentBalance) : "—"}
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
