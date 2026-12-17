import { SectionCard, DuePill } from "./ui.jsx";
import { C, fmt, cur } from "./constants.js";

const HEADERS = [
  { label: "#", align: "left" },
  { label: "Dealer", align: "left" },
  { label: "Order Amount", align: "right" },
  { label: "Return Amount", align: "right" },
  { label: "Net Amount", align: "right" },
  { label: "Payment Recv", align: "right" },
  { label: "Due", align: "right" },
];

export default function LiveBirdHighestDueDealersTable({ highestDueDealers }) {
  if (!highestDueDealers || highestDueDealers.length === 0) {
    return (
      <SectionCard title="Highest due dealers" className="lg:col-span-3">
        <p className="py-6 text-center text-xs text-gray-400">
          No outstanding dues for this period
        </p>
      </SectionCard>
    );
  }

  const sorted = [...highestDueDealers]
    .sort(
      (a, b) => (b.dueAgainstThisPeriod ?? 0) - (a.dueAgainstThisPeriod ?? 0),
    )
    .slice(0, 10);

  const maxDue = sorted[0]?.dueAgainstThisPeriod || 1;
  const totalDue = sorted.reduce(
    (sum, d) => sum + (d.dueAgainstThisPeriod || 0),
    0,
  );

  return (
    <SectionCard title="Highest due dealers" className="lg:col-span-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-xs">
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
              <th className="w-28 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                Due Share
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((d, idx) => {
              const pct =
                maxDue > 0
                  ? Math.round((d.dueAgainstThisPeriod / maxDue) * 100)
                  : 0;
              return (
                <tr
                  key={d.dealerId}
                  className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
                >
                  <td className="py-1.5">
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ background: idx < 3 ? C.rose.s : C.slate.s }}
                    >
                      {d.rank ?? idx + 1}
                    </span>
                  </td>
                  <td
                    className="max-w-xs truncate py-1.5 pr-2 font-medium text-gray-700 dark:text-gray-200"
                    title={d.dealerName}
                  >
                    {d.dealerName}
                  </td>
                  <td className="py-1.5 text-right text-gray-600 dark:text-gray-300">
                    {cur(d.orderAmount)}
                  </td>
                  <td
                    className={`py-1.5 text-right font-medium ${d.returnAmount > 0 ? "text-rose-500" : "text-gray-300 dark:text-gray-600"}`}
                  >
                    {d.returnAmount > 0 ? cur(d.returnAmount) : "—"}
                  </td>
                  <td className="py-1.5 text-right text-gray-700 dark:text-gray-200">
                    {cur(d.netAmount)}
                  </td>
                  <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">
                    {d.paymentReceiveAmount > 0
                      ? cur(d.paymentReceiveAmount)
                      : "—"}
                  </td>
                  <td className="py-1.5 text-right">
                    <DuePill due={d.dueAgainstThisPeriod} />
                  </td>
                  <td className="py-1.5">
                    <div className="flex items-center justify-end gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: C.rose.s }}
                        />
                      </div>
                      <span className="w-9 text-right text-gray-400 dark:text-gray-500">
                        {pct}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/60">
              <td className="py-2" colSpan={6}>
                <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300">
                  Total outstanding (top {sorted.length})
                </span>
              </td>
              <td
                className="py-2 text-right font-bold text-rose-600 dark:text-rose-400"
                colSpan={2}
              >
                {cur(totalDue)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </SectionCard>
  );
}
