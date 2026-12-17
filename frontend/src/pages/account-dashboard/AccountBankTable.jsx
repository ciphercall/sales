import { useEffect, useState } from "react";
import { SectionCard, TabBar, usePagination, Pagination } from "./ui.jsx";
import { cur } from "./constants.js";

const SORT_TABS = [
  { label: "By balance", value: "balance" },
  { label: "By name", value: "name" },
];

const HEADERS = [
  { label: "Bank", align: "left" },
  { label: "Account No", align: "left" },
  { label: "Company", align: "left" },
  { label: "Type", align: "left" },
  { label: "Opening", align: "right" },
  { label: "Current", align: "right" },
];

function sortBanks(banks, mode) {
  return [...banks].sort((a, b) => {
    if (mode === "name")
      return (a.bankName ?? "").localeCompare(b.bankName ?? "");
    return (b.currentBalance ?? 0) - (a.currentBalance ?? 0);
  });
}

export default function AccountBankTable({ banks, cards }) {
  const [sortMode, setSortMode] = useState("balance");
  const sorted = sortBanks(banks, sortMode);
  const paged = usePagination(sorted, 10);

  useEffect(() => {
    paged.reset();
  }, [sortMode]);

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Bank accounts
        </h3>
        <TabBar tabs={SORT_TABS} active={sortMode} onChange={setSortMode} />
      </div>

      {/* Mini stat strip */}
      <div className="mb-4 grid grid-cols-3 gap-2">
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
            {paged.slice.map((b) => (
              <tr
                key={b.bankListId}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td
                  className="max-w-[180px] truncate py-1.5 font-medium text-gray-700 dark:text-gray-200"
                  title={b.shortName || b.bankName}
                >
                  {b.shortName || b.bankName}
                </td>
                <td className="py-1.5 font-mono text-gray-500 dark:text-gray-400">
                  {b.accountNo}
                </td>
                <td
                  className="max-w-[140px] truncate py-1.5 text-gray-500 dark:text-gray-400"
                  title={b.companyName}
                >
                  {b.companyName}
                </td>
                <td className="py-1.5 text-gray-500 dark:text-gray-400">
                  {b.bankAccountType}
                </td>
                <td className="py-1.5 text-right text-gray-500 dark:text-gray-400">
                  {cur(b.openingBalance)}
                </td>
                <td
                  className={`py-1.5 text-right font-semibold ${b.currentBalance < 0 ? "text-rose-500" : "text-gray-700 dark:text-gray-200"}`}
                >
                  {cur(b.currentBalance)}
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
