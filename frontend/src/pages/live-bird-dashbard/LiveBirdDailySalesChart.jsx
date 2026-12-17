import { useState } from "react";
import { Bar } from "react-chartjs-2";
import { SectionCard, TabBar, ChartLegend } from "./ui.jsx";
import { C, baseOpts, fmt, shortDate } from "./constants.js";

const TABS = [
  { label: "Qty (Pcs)", value: "qty" },
  { label: "Weight (Kg)", value: "kg" },
  { label: "Amount", value: "amount" },
  { label: "Payment", value: "payment" },
];

function buildDatasets(tab, dailyChart) {
  const labels = dailyChart.map((d) => shortDate(d.label));

  if (tab === "qty")
    return {
      labels,
      datasets: [
        {
          label: "Net Sales (Pcs)",
          data: dailyChart.map((d) => d.netSalesQty),
          backgroundColor: C.skyBlue.s,
          borderRadius: 4,
          borderSkipped: false,
        },
        {
          label: "Order (Pcs)",
          data: dailyChart.map((d) => d.orderQty),
          backgroundColor: C.emerald.f,
          borderColor: C.emerald.s,
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
        },
      ],
    };

  if (tab === "kg")
    return {
      labels,
      datasets: [
        {
          label: "Net Sales (Kg)",
          data: dailyChart.map((d) => d.netSalesKg),
          backgroundColor: C.cyan.s,
          borderRadius: 4,
          borderSkipped: false,
        },
      ],
    };

  if (tab === "amount")
    return {
      labels,
      datasets: [
        {
          label: "Net Amount (M৳)",
          data: dailyChart.map((d) => +(d.netSalesAmount / 1e6).toFixed(3)),
          backgroundColor: C.violet.s,
          borderRadius: 4,
          borderSkipped: false,
        },
      ],
    };

  return {
    labels,
    datasets: [
      {
        label: "Payment (M৳)",
        data: dailyChart.map((d) => +(d.paymentReceiveAmount / 1e6).toFixed(3)),
        backgroundColor: C.amber.s,
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  };
}

const LEGEND = {
  qty: [
    { label: "Net sales (Pcs)", color: C.skyBlue.s },
    { label: "Order (Pcs)", color: C.emerald.s },
  ],
  kg: [{ label: "Net sales (Kg)", color: C.cyan.s }],
  amount: [{ label: "Net amount (M৳)", color: C.violet.s }],
  payment: [{ label: "Payment (M৳)", color: C.amber.s }],
};

export default function LiveBirdDailySalesChart({ dailyChart }) {
  const [tab, setTab] = useState("qty");
  const chartData = buildDatasets(tab, dailyChart);

  const options = {
    ...baseOpts((v) => fmt(v)),
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: {
          label: (c) => {
            if (tab === "amount" || tab === "payment")
              return ` ${c.dataset.label}: ৳${c.raw}M`;
            if (tab === "kg") return ` ${c.dataset.label}: ${fmt(c.raw)} kg`;
            return ` ${c.dataset.label}: ${fmt(c.raw)}`;
          },
        },
      },
    },
  };

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Daily sales
        </h3>
        <TabBar tabs={TABS} active={tab} onChange={setTab} />
      </div>
      <ChartLegend items={LEGEND[tab]} />
      <div className="h-48">
        <Bar data={chartData} options={options} />
      </div>
    </SectionCard>
  );
}
