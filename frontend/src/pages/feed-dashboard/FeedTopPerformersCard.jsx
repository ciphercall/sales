// ─────────────────────────────────────────────────────────────────────────────
// feed-dashboard/FeedTopPerformersCard.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { Line } from "react-chartjs-2";
import { SectionCard } from "../live-bird-dashbard/ui.jsx";
import { C, baseOpts, fmt, cur } from "../live-bird-dashbard/constants.js";

function buildChartData(items, nameKey, valueKey, color) {
  const top = [...items]
    .sort((a, b) => (b[valueKey] ?? 0) - (a[valueKey] ?? 0))
    .slice(0, 10);

  return {
    labels: top.map((item) => item[nameKey]),
    datasets: [
      {
        label: "Order Amount",
        data: top.map((item) => item[valueKey] ?? 0),
        borderColor: color.s,
        backgroundColor: color.f,
        pointBackgroundColor: color.s,
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2,
        tension: 0.35,
        fill: true,
      },
    ],
  };
}

const chartOptions = {
  ...baseOpts((v) => fmt(v)),
  scales: {
    x: {
      grid: { display: false },
      ticks: {
        color: "#94a3b8",
        font: { size: 10 },
        maxRotation: 45,
        minRotation: 30,
        autoSkip: false,
      },
    },
    y: {
      grid: { color: "rgba(148,163,184,0.10)" },
      ticks: { color: "#94a3b8", font: { size: 10 }, callback: (v) => fmt(v) },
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

function TopChart({ title, items, nameKey, valueKey, color }) {
  const data = buildChartData(items, nameKey, valueKey, color);

  return (
    <div>
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {title}
      </h4>
      {data.labels.length > 0 ? (
        <div className="h-56">
          <Line data={data} options={chartOptions} />
        </div>
      ) : (
        <p className="py-8 text-center text-xs text-gray-400">No data</p>
      )}
    </div>
  );
}

export default function FeedTopPerformersCard({ topSalesPersons, topDealers }) {
  return (
    <SectionCard title="Top performers" className="lg:col-span-3">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <TopChart
          title="Top salespersons (by amount)"
          items={topSalesPersons}
          nameKey="salesPersonName"
          valueKey="orderAmount"
          color={C.skyBlue}
        />
        <TopChart
          title="Top dealers (by amount)"
          items={topDealers}
          nameKey="dealerName"
          valueKey="orderAmount"
          color={C.emerald}
        />
      </div>
    </SectionCard>
  );
}
