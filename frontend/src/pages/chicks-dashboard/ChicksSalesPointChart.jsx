// ─────────────────────────────────────────────────────────────────────────────
// chicks-dashboard/ChicksSalesPointChart.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { Bar } from "react-chartjs-2";
import { SectionCard, TabBar } from "./ui.jsx";
import { C, baseOpts, fmt, cur } from "./constants.js";

const SP_COLORS = [
  C.skyBlue.s,
  C.teal.s,
  C.amber.s,
  C.violet.s,
  C.emerald.s,
  C.orange.s,
  C.rose.s,
  C.indigo.s,
];

const TABS = [
  { label: "Qty (Pcs)", value: "qty" },
  { label: "Amount", value: "amount" },
];

export default function ChicksSalesPointChart({ salesPoints }) {
  const [tab, setTab] = useState("qty");

  const dataValues = salesPoints.map((s) =>
    tab === "qty" ? s.orderQty : s.orderAmount,
  );

  const chartData = {
    labels: salesPoints.map((s) => s.salesPointName),
    datasets: [
      {
        label: tab === "qty" ? "Order Qty (Pcs)" : "Order Amount",
        data: dataValues,
        backgroundColor: salesPoints.map(
          (_, i) => SP_COLORS[i % SP_COLORS.length],
        ),
        borderRadius: 6,
        borderSkipped: false,
        barThickness: 28,
      },
    ],
  };

  const options = {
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
        ticks: { color: "#94a3b8", font: { size: 11 } },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: {
          label: (c) =>
            tab === "amount"
              ? ` ${c.dataset.label}: ${cur(c.raw)}`
              : ` ${c.dataset.label}: ${fmt(c.raw)}`,
        },
      },
    },
  };

  return (
    <SectionCard title="Hatchery / sales point performance">
      <div className="mb-3 flex justify-end">
        <TabBar tabs={TABS} active={tab} onChange={setTab} />
      </div>

      <div className="mb-5 h-40">
        <Bar data={chartData} options={options} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[360px] text-xs">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              {["Hatchery", "Orders", "Qty (Pcs)", "Amount"].map((h, i) => (
                <th
                  key={h}
                  className={`py-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 ${
                    i === 0 ? "text-left" : "text-right"
                  }`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {salesPoints.map((sp, i) => (
              <tr
                key={sp.salesPointId}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
              >
                <td className="flex items-center gap-2 py-1.5 text-gray-700 dark:text-gray-300">
                  <span
                    className="h-2 w-2 flex-shrink-0 rounded-full"
                    style={{ background: SP_COLORS[i % SP_COLORS.length] }}
                  />
                  {sp.salesPointName}
                </td>
                <td className="py-1.5 text-right text-gray-500">
                  {sp.orderCount}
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
    </SectionCard>
  );
}
