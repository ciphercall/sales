// ─────────────────────────────────────────────────────────────────────────────
// chicks-dashboard/ChicksDistributionChart.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { Line } from "react-chartjs-2";
import { SectionCard, ChartLegend } from "./ui.jsx";
import { C, baseOpts, fmt, shortDate } from "./constants.js";

const LEGEND_ITEMS = [
  { label: "Scheduled (Pcs)", color: C.skyBlue.s },
  { label: "Delivered (Pcs)", color: C.emerald.s },
  { label: "Pending (Pcs)", color: C.amber.s },
];

export default function ChicksDistributionChart({ distCards, distChart }) {
  const labels = distChart.map((d) => shortDate(d.label));

  const data = {
    labels,
    datasets: [
      {
        label: "Scheduled",
        data: distChart.map((d) => d.scheduledQty),
        borderColor: C.skyBlue.s,
        backgroundColor: C.skyBlue.f,
        tension: 0.4,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2,
        borderDash: [6, 3],
      },
      {
        label: "Delivered",
        data: distChart.map((d) => d.deliveredQty),
        borderColor: C.emerald.s,
        backgroundColor: C.emerald.f,
        tension: 0.4,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2,
      },
      {
        label: "Pending",
        data: distChart.map((d) => d.pendingQty),
        borderColor: C.amber.s,
        backgroundColor: C.amber.f,
        tension: 0.4,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2.5,
      },
    ],
  };

  const options = {
    ...baseOpts((v) => fmt(v)),
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: { label: (c) => ` ${c.dataset.label}: ${fmt(c.raw)}` },
      },
    },
  };

  return (
    <SectionCard>
      {/* Mini stat strip */}
      <div className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {distCards.map((c) => (
          <div
            key={c.key}
            className="rounded-lg bg-gray-50 px-1 py-2 text-center dark:bg-gray-800/60"
          >
            <p className="mb-0.5 truncate text-[10px] text-gray-400 dark:text-gray-500">
              {c.label}
            </p>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
              {fmt(c.value)}
              {c.unit ? (
                <span className="ml-0.5 text-[9px] text-gray-400">
                  {c.unit}
                </span>
              ) : null}
            </p>
          </div>
        ))}
      </div>

      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Delivery / distribution trend
      </h3>
      <ChartLegend items={LEGEND_ITEMS} />
      <div className="h-56">
        <Line data={data} options={options} />
      </div>
    </SectionCard>
  );
}
