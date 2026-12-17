import { useState } from "react";
import { SectionCard, TabBar } from "./ui.jsx";
import { cur } from "./constants.js";

const TABS = [
  { label: "Recent Payments", value: "payments" },
  { label: "Recent Transactions", value: "transactions" },
];

const PAYMENT_MODE = { 1: "Cash", 2: "Bank", 3: "Cheque", 4: "Mobile" };

function PaymentsTab({ payments }) {
  if (!payments.length)
    return (
      <p className="py-8 text-center text-xs text-gray-400">
        No recent payments
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-xs">
        <thead>
          <tr className="border-b border-gray-100 dark:border-gray-800">
            {["Date", "Voucher", "Dealer", "For", "Bank", "Mode", "Amount"].map(
              (h) => (
                <th
                  key={h}
                  className={`py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 ${h === "Amount" ? "text-right" : "text-left"}`}
                >
                  {h}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr
              key={p.id}
              className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
            >
              <td className="whitespace-nowrap py-1.5 text-gray-500 dark:text-gray-400">
                {p.recDate}
              </td>
              <td className="py-1.5 font-mono text-[10px] text-gray-600 dark:text-gray-300">
                {p.voucherNo}
              </td>
              <td
                className="max-w-[160px] truncate py-1.5 text-gray-700 dark:text-gray-200"
                title={p.dealerName}
              >
                {p.dealerName}
              </td>
              <td className="py-1.5">
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                  {p.paymentForName}
                </span>
              </td>
              <td
                className="max-w-[120px] truncate py-1.5 text-gray-500 dark:text-gray-400"
                title={p.shortName}
              >
                {p.shortName}
              </td>
              <td className="py-1.5 text-gray-400 dark:text-gray-500">
                {PAYMENT_MODE[p.paymentMode] ?? p.paymentMode}
              </td>
              <td className="py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">
                {cur(p.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TransactionsTab({ transactions }) {
  if (!transactions.length)
    return (
      <p className="py-8 text-center text-xs text-gray-400">
        No recent transactions
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-xs">
        <thead>
          <tr className="border-b border-gray-100 dark:border-gray-800">
            {[
              "Date",
              "Voucher",
              "Type",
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
          {transactions.map((r) => (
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
              <td className="max-w-[120px] truncate py-1.5 text-[10px] text-gray-400 dark:text-gray-500">
                {r.voucherType}
              </td>
              <td
                className="max-w-[160px] truncate py-1.5 text-gray-700 dark:text-gray-200"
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
  );
}

export default function AccountRecentActivity({
  last10Payments,
  last10Transactions,
}) {
  const [tab, setTab] = useState("payments");
  const hasData = last10Payments.length > 0 || last10Transactions.length > 0;

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Recent activity
        </h3>
        <TabBar tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {!hasData ? (
        <p className="py-8 text-center text-xs text-gray-400">
          No recent activity for selected period
        </p>
      ) : tab === "payments" ? (
        <PaymentsTab payments={last10Payments} />
      ) : (
        <TransactionsTab transactions={last10Transactions} />
      )}
    </SectionCard>
  );
}
