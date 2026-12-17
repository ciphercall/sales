import { useEffect, useMemo, useState } from "react";
import { SectionCard, TabBar, usePagination, Pagination } from "./ui.jsx";
import { cur, fmt } from "./constants.js";

const VOUCHER_COLOR = {
  ChicksSalesOrder:
    "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  JournalEntry: "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  CullBirdSalesDelivery:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  FeedSalesOrder:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  PaymentReceive:
    "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
};

function voucherBadge(type) {
  const cls =
    VOUCHER_COLOR[type] ??
    "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  const label = type?.replace(/([A-Z])/g, " $1").trim() ?? type;
  return (
    <span
      className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

export default function AccountTransactionTable({ cards, table }) {
  // collect unique voucher types for filter tabs
  const voucherTypes = useMemo(() => {
    const types = Array.from(
      new Set(table.map((r) => r.voucherType).filter(Boolean)),
    );
    return [
      { label: "All", value: "all" },
      ...types.map((t) => ({
        label: t.replace(/([A-Z])/g, " $1").trim(),
        value: t,
      })),
    ];
  }, [table]);

  const [activeType, setActiveType] = useState("all");

  const filtered =
    activeType === "all"
      ? table
      : table.filter((r) => r.voucherType === activeType);
  const paged = usePagination(filtered, 10);
  useEffect(() => {
    paged.reset();
  }, [activeType]);

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Transactions ({fmt(table.length)})
        </h3>
        <TabBar
          tabs={voucherTypes.slice(0, 5)}
          active={activeType}
          onChange={setActiveType}
        />
      </div>

      {/* Mini stat strip */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        {cards.map((c) => (
          <div
            key={c.key}
            className="rounded-lg bg-gray-50 px-1 py-2 text-center dark:bg-gray-800/60"
          >
            <p className="mb-0.5 truncate text-[10px] text-gray-400 dark:text-gray-500">
              {c.label}
            </p>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
              {c.key.toLowerCase().includes("amount")
                ? cur(c.value)
                : c.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-xs">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              {[
                "Date",
                "Voucher No",
                "Type",
                "Company",
                "Party",
                "Note",
                "Debit",
                "Credit",
              ].map((h) => (
                <th
                  key={h}
                  className={`py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 ${["Debit", "Credit"].includes(h) ? "text-right" : "text-left"}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.slice.map((r) => (
              <tr
                key={r.id}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td className="whitespace-nowrap py-1.5 text-gray-500 dark:text-gray-400">
                  {r.voucherDate}
                </td>
                <td className="py-1.5 font-mono text-[10px] text-gray-600 dark:text-gray-300">
                  {r.voucherNo}
                </td>
                <td className="py-1.5">{voucherBadge(r.voucherType)}</td>
                <td
                  className="max-w-[120px] truncate py-1.5 text-gray-500 dark:text-gray-400"
                  title={r.companyname}
                >
                  {r.companyname}
                </td>
                <td
                  className="max-w-[160px] truncate py-1.5 text-gray-600 dark:text-gray-300"
                  title={r.name}
                >
                  {r.name}
                </td>
                <td
                  className="max-w-[140px] truncate py-1.5 text-gray-400 dark:text-gray-500"
                  title={r.note}
                >
                  {r.note}
                </td>
                <td
                  className={`py-1.5 text-right font-semibold ${parseFloat(r.debit) > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400"}`}
                >
                  {parseFloat(r.debit) > 0 ? cur(parseFloat(r.debit)) : "—"}
                </td>
                <td
                  className={`py-1.5 text-right font-semibold ${parseFloat(r.credit) > 0 ? "text-rose-500" : "text-gray-400"}`}
                >
                  {parseFloat(r.credit) > 0 ? cur(parseFloat(r.credit)) : "—"}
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
