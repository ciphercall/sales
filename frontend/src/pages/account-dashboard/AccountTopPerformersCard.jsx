import { Line } from "react-chartjs-2";
import { SectionCard } from "./ui.jsx";
import { C, baseOpts, fmt, cur } from "./constants.js";

function buildLine(items, nameKey, valueKey, color) {
  const top = [...items]
    .sort((a, b) => (b[valueKey] ?? 0) - (a[valueKey] ?? 0))
    .slice(0, 10);
  return {
    labels: top.map((i) => i[nameKey]),
    datasets: [
      {
        label: "Value",
        data: top.map((i) => i[valueKey] ?? 0),
        borderColor: color.s,
        backgroundColor: color.f,
        pointBackgroundColor: color.s,
        pointBorderColor: "#fff",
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

const lineOpts = (valFmt) => ({
  ...baseOpts((v) => fmt(v)),
  scales: {
    x: {
      grid: { display: false },
      ticks: {
        color: "#94a3b8",
        font: { size: 9 },
        maxRotation: 40,
        minRotation: 20,
        autoSkip: false,
      },
    },
    y: {
      grid: { color: "rgba(148,163,184,0.10)" },
      ticks: { color: "#94a3b8", font: { size: 9 }, callback: (v) => fmt(v) },
    },
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      ...baseOpts().plugins.tooltip,
      callbacks: { label: (c) => ` ${valFmt(c.raw)}` },
    },
  },
});

function TopChart({ title, items, nameKey, valueKey, color, valFmt = cur }) {
  if (!items.length)
    return (
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          {title}
        </p>
        <p className="py-8 text-center text-xs text-gray-400">No data</p>
      </div>
    );
  const data = buildLine(items, nameKey, valueKey, color);
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {title}
      </p>
      <div className="h-52">
        <Line data={data} options={lineOpts(valFmt)} />
      </div>
    </div>
  );
}

export default function AccountTopPerformersCard({
  topDealerPayments,
  highestBalanceDealers,
  topBankBalances,
}) {
  return (
    <SectionCard title="Top performers" className="lg:col-span-3">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <TopChart
          title="Top dealer payments"
          items={topDealerPayments}
          nameKey="dealerName"
          valueKey="paymentAmount"
          color={C.emerald}
        />
        <TopChart
          title="Highest balance dealers"
          items={highestBalanceDealers}
          nameKey="dealerName"
          valueKey="currentBalance"
          color={C.rose}
        />
        <TopChart
          title="Top bank balances"
          items={topBankBalances}
          nameKey="shortName"
          valueKey="currentBalance"
          color={C.skyBlue}
        />
      </div>
    </SectionCard>
  );
}
