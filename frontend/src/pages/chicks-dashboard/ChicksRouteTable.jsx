// ─────────────────────────────────────────────────────────────────────────────
// chicks-dashboard/ChicksRouteTable.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { SectionCard, Pagination, usePagination } from "./ui.jsx";
import { fmt } from "./constants.js";

export default function ChicksRouteTable({ routes }) {
  const sorted = [...routes].sort((a, b) => b.scheduledQty - a.scheduledQty);
  const { slice, page, total, setPage } = usePagination(sorted, 10);

  const pct = (delivered, scheduled) =>
    scheduled ? Math.round((delivered / scheduled) * 100) : 0;

  return (
    <SectionCard title="Route-wise delivery" className="lg:col-span-3">
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-400 dark:border-gray-800 dark:text-gray-500">
              <th className="px-2 py-2 font-medium">Route</th>
              <th className="px-2 py-2 text-right font-medium">Dealers</th>
              <th className="px-2 py-2 text-right font-medium">Scheduled</th>
              <th className="px-2 py-2 text-right font-medium">Delivered</th>
              <th className="px-2 py-2 text-right font-medium">Pending</th>
              <th className="px-2 py-2 text-right font-medium">Progress</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => {
              const p = pct(r.deliveredQty, r.scheduledQty);
              return (
                <tr
                  key={r.routeId}
                  className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
                >
                  <td className="px-2 py-2 font-medium text-gray-700 dark:text-gray-200">
                    {r.routeName}
                  </td>
                  <td className="px-2 py-2 text-right text-gray-500 dark:text-gray-400">
                    {r.dealerCount}
                  </td>
                  <td className="px-2 py-2 text-right text-gray-500 dark:text-gray-400">
                    {fmt(r.scheduledQty)}
                  </td>
                  <td className="px-2 py-2 text-right font-medium text-emerald-600 dark:text-emerald-400">
                    {fmt(r.deliveredQty)}
                  </td>
                  <td className="px-2 py-2 text-right font-medium text-amber-600 dark:text-amber-400">
                    {fmt(r.pendingQty)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.min(p, 100)}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-gray-400 dark:text-gray-500">
                        {p}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={total} setPage={setPage} />
    </SectionCard>
  );
}
