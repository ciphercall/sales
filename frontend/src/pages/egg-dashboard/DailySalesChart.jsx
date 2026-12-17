import { useState } from "react";
import { Bar } from "react-chartjs-2";
import { SectionCard, TabBar, ChartLegend } from "./ui.jsx";
import { C, baseOpts, fmt, shortDate } from "./constants.js";

const TABS = [
  { label: "Qty", value: "qty" },
  { label: "Amount", value: "amount" },
  { label: "Payment", value: "payment" },
];

function buildDatasets(tab, dailyChart) {
  const labels = dailyChart.map((d) => shortDate(d.label));

  if (tab === "qty") {
    return {
      labels,
      datasets: [
        {
          label: "Net Sales Qty",
          data: dailyChart.map((d) => d.netSalesQty),
          backgroundColor: C.skyBlue.s,
          borderColor: C.skyBlue.s,
          borderWidth: 0,
          borderRadius: 4,
          borderSkipped: false,
        },
        {
          label: "Order Qty",
          data: dailyChart.map((d) => d.orderQty),
          backgroundColor: C.emerald.f,
          borderColor: C.emerald.s,
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
        },
      ],
    };
  }

  if (tab === "amount") {
    return {
      labels,
      datasets: [
        {
          label: "Net Amount (M৳)",
          data: dailyChart.map((d) => +(d.netSalesAmount / 1e6).toFixed(3)),
          backgroundColor: C.teal.s,
          borderColor: C.teal.s,
          borderWidth: 0,
          borderRadius: 4,
          borderSkipped: false,
        },
      ],
    };
  }

  // payment
  return {
    labels,
    datasets: [
      {
        label: "Payment Received (M৳)",
        data: dailyChart.map((d) => +(d.paymentReceiveAmount / 1e6).toFixed(3)),
        backgroundColor: C.amber.s,
        borderColor: C.amber.s,
        borderWidth: 0,
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  };
}

const LEGEND = {
  qty: [
    { label: "Net sales qty", color: C.skyBlue.s },
    { label: "Order qty", color: C.emerald.s },
  ],
  amount: [{ label: "Net amount (M৳)", color: C.teal.s }],
  payment: [{ label: "Payment received (M৳)", color: C.amber.s }],
};

export default function DailySalesChart({ dailyChart }) {
  const [tab, setTab] = useState("qty");

  const chartData = buildDatasets(tab, dailyChart);

  const options = {
    ...baseOpts((v) => fmt(v)),
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: {
          label: (c) =>
            tab === "qty"
              ? ` ${c.dataset.label}: ${fmt(c.raw)}`
              : ` ${c.dataset.label}: ৳${c.raw}M`,
        },
      },
    },
  };

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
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
