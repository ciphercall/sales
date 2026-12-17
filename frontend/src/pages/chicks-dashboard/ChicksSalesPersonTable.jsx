// ─────────────────────────────────────────────────────────────────────────────
// chicks-dashboard/ChicksSalesPersonTable.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { SectionCard, usePagination, Pagination } from "./ui.jsx";
import { fmt, cur } from "./constants.js";

const HEADERS = [
  { label: "#", align: "left" },
  { label: "Sales Person", align: "left" },
  { label: "Orders", align: "right" },
  { label: "Dealers", align: "right" },
  { label: "Qty (Pcs)", align: "right" },
  { label: "Order Amount", align: "right" },
];

export default function ChicksSalesPersonTable({ salesPersons }) {
  const sorted = [...salesPersons].sort(
    (a, b) => b.orderAmount - a.orderAmount,
  );
  const paged = usePagination(sorted, 10);

  return (
    <SectionCard title="Salesperson performance">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-xs">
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
            {paged.slice.map((sp, idx) => (
              <tr
                key={sp.salesPerson}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td className="w-8 py-1.5 text-gray-400">
                  {(paged.page - 1) * 10 + idx + 1}
                </td>
                <td className="py-1.5 font-medium text-gray-700 dark:text-gray-200">
                  {sp.salesPersonName}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {sp.orderCount}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {sp.dealerCount}
                </td>
                <td className="py-1.5 text-right text-gray-600 dark:text-gray-300">
                  {fmt(sp.orderQty)}
                </td>
                <td className="py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">
                  {cur(sp.orderAmount)}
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
