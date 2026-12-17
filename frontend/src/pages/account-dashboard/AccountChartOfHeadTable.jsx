import { useEffect, useMemo, useState } from "react";
import { SectionCard, TabBar, usePagination, Pagination } from "./ui.jsx";
import { cur, fmt } from "./constants.js";

const HEADERS = [
  { label: "Name", align: "left" },
  { label: "Code", align: "left" },
  { label: "Group", align: "left" },
  { label: "Class", align: "left" },
  { label: "Opening", align: "right" },
  { label: "Current", align: "right" },
];

const CLASS_COLORS = {
  Assets:
    "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30",
  Liabilities:
    "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30",
  Income: "text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/30",
  Expense:
    "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30",
  Equity:
    "text-violet-700 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30",
};

export default function AccountChartOfHeadTable({ accounts, cards }) {
  const classOptions = useMemo(() => {
    const classes = Array.from(
      new Set(accounts.map((a) => a.className).filter(Boolean)),
    );
    return [
      { label: "All classes", value: "all" },
      ...classes.map((c) => ({ label: c, value: c })),
    ];
  }, [accounts]);

  const [activeClass, setActiveClass] = useState("all");

  const filtered =
    activeClass === "all"
      ? accounts
      : accounts.filter((a) => a.className === activeClass);

  const sorted = [...filtered].sort(
    (a, b) => Math.abs(b.currentBalance ?? 0) - Math.abs(a.currentBalance ?? 0),
  );
  const paged = usePagination(sorted, 10);

  useEffect(() => {
    paged.reset();
  }, [activeClass]);

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Chart of accounts ({fmt(accounts.length)})
        </h3>
        <TabBar
          tabs={classOptions}
          active={activeClass}
          onChange={setActiveClass}
        />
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
            {paged.slice.map((a) => (
              <tr
                key={a.id}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td
                  className="max-w-[220px] truncate py-1.5 font-medium text-gray-700 dark:text-gray-200"
                  title={a.name}
                >
                  {a.name}
                </td>
                <td className="py-1.5 font-mono text-gray-500 dark:text-gray-400">
                  {a.code}
                </td>
                <td
                  className="max-w-[140px] truncate py-1.5 text-gray-500 dark:text-gray-400"
                  title={a.groupName}
                >
                  {a.subGroupName ?? a.groupName}
                </td>
                <td className="py-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${CLASS_COLORS[a.className] ?? "bg-gray-50 text-gray-500 dark:bg-gray-800"}`}
                  >
                    {a.className}
                  </span>
                </td>
                <td className="py-1.5 text-right text-gray-500 dark:text-gray-400">
                  {cur(a.openingBalance)}
                </td>
                <td
                  className={`py-1.5 text-right font-semibold ${a.currentBalance < 0 ? "text-rose-500" : "text-gray-700 dark:text-gray-200"}`}
                >
                  {cur(a.currentBalance)}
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
