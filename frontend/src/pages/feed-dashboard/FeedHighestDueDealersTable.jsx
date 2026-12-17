// ─────────────────────────────────────────────────────────────────────────────
// feed-dashboard/FeedHighestDueDealersTable.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { SectionCard } from "../live-bird-dashbard/ui.jsx";
import { C, baseOpts, fmt, cur } from "../live-bird-dashbard/constants.js";
import { Bar } from "react-chartjs-2";

const HEADERS = [
  { label: "#", align: "left" },
  { label: "Dealer", align: "left" },
  { label: "Net Amount", align: "right" },
  { label: "Payment Recv", align: "right" },
  { label: "Due (This Period)", align: "right" },
];

export default function FeedHighestDueDealersTable({ highestDueDealers }) {
  const top = [...highestDueDealers]
    .sort(
      (a, b) => (b.dueAgainstThisPeriod ?? 0) - (a.dueAgainstThisPeriod ?? 0),
    )
    .slice(0, 10);

  const chartData = {
    labels: top.map((d) => d.dealerName),
    datasets: [
      {
        label: "Due Amount",
        data: top.map((d) => d.dueAgainstThisPeriod ?? 0),
        backgroundColor: C.rose.s,
        borderRadius: 5,
        borderSkipped: false,
        barThickness: 14,
      },
    ],
  };

  const chartOptions = {
    ...baseOpts((v) => fmt(v)),
    indexAxis: "y",
    scales: {
      x: {
        grid: { color: "rgba(148,163,184,0.10)" },
        ticks: {
          color: "#94a3b8",
          font: { size: 10 },
          callback: (v) => fmt(v),
        },
      },
      y: {
        grid: { display: false },
        ticks: { color: "#94a3b8", font: { size: 10 } },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: { label: (c) => ` ${cur(c.raw)}` },
      },
    },
  };

  const height = Math.max(180, top.length * 28);

  return (
    <SectionCard title="Highest due dealers" className="lg:col-span-3">
      {top.length > 0 ? (
        <>
          <div style={{ height: `${height}px` }} className="mb-5">
            <Bar data={chartData} options={chartOptions} />
          </div>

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
                {top.map((d, idx) => (
                  <tr
                    key={d.dealerId}
                    className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
                  >
                    <td className="w-8 py-1.5 text-gray-400">{idx + 1}</td>
                    <td
                      className="max-w-xs truncate py-1.5 font-medium text-gray-700 dark:text-gray-200"
                      title={d.dealerName}
                    >
                      {d.dealerName}
                    </td>
                    <td className="py-1.5 text-right text-gray-600 dark:text-gray-300">
                      {cur(d.netAmount)}
                    </td>
                    <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">
                      {cur(d.paymentReceiveAmount)}
                    </td>
                    <td className="py-1.5 text-right font-bold text-rose-600 dark:text-rose-400">
                      {cur(d.dueAgainstThisPeriod)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="py-8 text-center text-xs text-gray-400">No data</p>
      )}
    </SectionCard>
  );
}
