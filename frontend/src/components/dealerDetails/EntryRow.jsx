import { IoChevronDownOutline, IoChevronForwardOutline } from "react-icons/io5";
import { formatCurrency } from "./dealerHelpers.js";
import EntryTypeBadge from "./EntryTypeBadge.jsx";

// One statement row plus its expandable detail panel: product breakdown
// for order entries, before/after balance, and any free-text note. Used
// by the Statement and Detail Transactions tabs.
const EntryRow = ({ entry, expanded, onToggle }) => {
  const hasProducts = (entry.products || []).length > 0;
  const hasDetail = hasProducts || entry.note || entry.companyName;

  return (
    <>
      <tr
        className={`border-t ${hasDetail ? "cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700/50" : ""}`}
        onClick={hasDetail ? onToggle : undefined}
      >
        <td className="whitespace-nowrap px-2 py-3 text-gray-400">
          {hasDetail ? (
            expanded ? (
              <IoChevronDownOutline />
            ) : (
              <IoChevronForwardOutline />
            )
          ) : null}
        </td>
        <td className="whitespace-nowrap px-4 py-3">{entry.time}</td>
        <td className="px-4 py-3">
          <div className="font-medium">{entry.title}</div>
          <EntryTypeBadge type={entry.type} />
        </td>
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

      {expanded && hasDetail && (
        <tr className="border-t bg-gray-50 dark:bg-slate-800/60">
          <td colSpan={8} className="px-4 py-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
                {entry.companyName && (
                  <div>
                    <span className="text-gray-400">Company: </span>
                    {entry.companyName}
                  </div>
                )}
                <div>
                  <span className="text-gray-400">Before balance: </span>৳{" "}
                  {formatCurrency(entry.beforeBalance)}
                </div>
                <div>
                  <span className="text-gray-400">After balance: </span>৳{" "}
                  {formatCurrency(entry.balance)}
                </div>
                {entry.note && (
                  <div>
                    <span className="text-gray-400">Note: </span>
                    {entry.note}
                  </div>
                )}
              </div>

              {hasProducts && (
                <div className="overflow-x-auto rounded border border-gray-200 dark:border-slate-700">
                  <table className="min-w-full text-xs">
                    <thead className="bg-gray-100 dark:bg-slate-700">
                      <tr>
                        <th className="px-2 py-1.5 text-left">Product</th>
                        <th className="px-2 py-1.5 text-right">Qty</th>
                        <th className="px-2 py-1.5 text-right">Price</th>
                        <th className="px-2 py-1.5 text-right">Amount</th>
                        <th className="px-2 py-1.5 text-left">Batch</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entry.products.map((p) => (
                        <tr
                          key={p.productId}
                          className="border-t border-gray-200 dark:border-slate-700"
                        >
                          <td className="px-2 py-1.5">{p.productName}</td>
                          <td className="px-2 py-1.5 text-right">
                            {p.quantity} {p.quantityLabel}
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            ৳ {formatCurrency(p.salePrice)}
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            ৳ {formatCurrency(p.lineAmount)}
                          </td>
                          <td className="px-2 py-1.5">{p.batchNo || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default EntryRow;
