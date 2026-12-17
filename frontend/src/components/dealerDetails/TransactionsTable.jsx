import { formatCurrency } from "./dealerHelpers.js";

// Flat (non-grouped) transactions table used by the Sales and
// Payment/Receipt tabs — a single list of order- or payment-type
// entries with Debit/Credit/Balance columns.
const TransactionsTable = ({ entries, totalEntries = entries }) => {
  const totals = totalEntries.reduce(
    (sum, entry) => {
      const amount = Number(entry.amount) || 0;
      if (entry.direction === "debit") sum.debit += amount;
      if (entry.direction === "credit") sum.credit += amount;
      return sum;
    },
    { debit: 0, credit: 0 },
  );

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-slate-700">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-100 dark:bg-slate-800">
            <tr>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-left">Time</th>
              <th className="px-4 py-3 text-left">Title</th>
              <th className="px-4 py-3 text-left">Voucher</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-right">Debit</th>
              <th className="px-4 py-3 text-right">Credit</th>
              <th className="px-4 py-3 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="print:hidden">
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t">
                <td className="whitespace-nowrap px-4 py-3">{entry.date}</td>
                <td className="whitespace-nowrap px-4 py-3">{entry.time}</td>
                <td className="px-4 py-3">{entry.title}</td>
                <td className="px-4 py-3">
                  <div>{entry.voucherType}</div>
                  <div className="text-xs text-gray-500">{entry.voucherNo}</div>
                </td>
                <td className="px-4 py-3">{entry.description || entry.note}</td>
                <td className="px-4 py-3 text-right text-red-600">
                  {entry.direction === "debit"
                    ? `৳ ${formatCurrency(entry.amount)}`
                    : "-"}
                </td>
                <td className="px-4 py-3 text-right text-green-600">
                  {entry.direction === "credit"
                    ? `৳ ${formatCurrency(entry.amount)}`
                    : "-"}
                </td>
                <td className="px-4 py-3 text-right">
                  ৳ {formatCurrency(entry.balance)}
                </td>
              </tr>
            ))}
          </tbody>
          <tbody className="hidden print:table-row-group">
            {totalEntries.map((entry) => (
              <tr key={entry.id} className="border-t">
                <td className="whitespace-nowrap px-4 py-3">{entry.date}</td>
                <td className="whitespace-nowrap px-4 py-3">{entry.time}</td>
                <td className="px-4 py-3">{entry.title}</td>
                <td className="px-4 py-3">
                  <div>{entry.voucherType}</div>
                  <div className="text-xs text-gray-500">{entry.voucherNo}</div>
                </td>
                <td className="px-4 py-3">{entry.description || entry.note}</td>
                <td className="px-4 py-3 text-right text-red-600">
                  {entry.direction === "debit"
                    ? `৳ ${formatCurrency(entry.amount)}`
                    : "-"}
                </td>
                <td className="px-4 py-3 text-right text-green-600">
                  {entry.direction === "credit"
                    ? `৳ ${formatCurrency(entry.amount)}`
                    : "-"}
                </td>
                <td className="px-4 py-3 text-right">
                  ৳ {formatCurrency(entry.balance)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-gray-400 bg-gray-100 font-semibold text-gray-900 dark:bg-slate-800 dark:text-white">
            <tr>
              <td colSpan={5} className="px-4 py-3 text-right">
                Total ({totalEntries.length} entries)
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                ৳ {formatCurrency(totals.debit)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                ৳ {formatCurrency(totals.credit)}
              </td>
              <td className="px-4 py-3 text-right">—</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default TransactionsTable;
