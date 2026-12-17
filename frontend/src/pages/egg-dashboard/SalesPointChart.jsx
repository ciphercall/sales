import { Bar } from "react-chartjs-2";
import { SectionCard } from "./ui.jsx";
import { C, baseOpts, fmt, cur } from "./constants.js";

// One distinct colour per sales point
const SP_COLORS = [C.skyBlue.s, C.teal.s, C.amber.s, C.violet.s, C.emerald.s];
const SP_FILLS = [C.skyBlue.f, C.teal.f, C.amber.f, C.violet.f, C.emerald.f];

export default function SalesPointChart({ salesPoints }) {
  const data = {
    labels: salesPoints.map((s) => s.salesPointName),
    datasets: [
      {
        label: "Order Qty",
        data: salesPoints.map((s) => s.orderQty),
        backgroundColor: salesPoints.map(
          (_, i) => SP_COLORS[i % SP_COLORS.length],
        ),
        borderColor: salesPoints.map((_, i) => SP_FILLS[i % SP_FILLS.length]),
        borderWidth: 1,
        borderRadius: 5,
        borderSkipped: false,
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
        ticks: { color: "#94a3b8", font: { size: 10 } },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: { label: (c) => ` Order qty: ${fmt(c.raw)}` },
      },
    },
  };

  return (
    <SectionCard title="Sales point performance">
      <div className="mb-5 h-44">
        <Bar data={data} options={options} />
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-gray-100 dark:border-gray-800">
            {["Point", "Orders", "Qty", "Amount"].map((h, i) => (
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
    </SectionCard>
  );
}
