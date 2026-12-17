import React from "react";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend, Title } from "chart.js";
import clsx from "clsx";

ChartJS.register(ArcElement, Tooltip, Legend, Title);

export default function PieChart({
  title = false,
  className,
  labels = [],
  keys = [],
  data = {},
}) {
  const datasetValues = keys.map((key) => data?.[key] ?? 0);

  const chartData = {
    labels,
    datasets: [
      {
        label: "Value",
        data: datasetValues,
        backgroundColor: [
          "#3b82f6",
          "#ef4444",
          "#a855f7",
          "#f59e0b",
          "#10b981",
          "#14b8a6",
          "#6366f1",
        ],
        borderColor: "#1f2937",
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "bottom",
        display: true,
        labels: {
          color: "#111827",
        },
      },
      title: {
        display: !!title,
        text: title,
        color: "#111827",
        font: {
          size: 18,
          weight: "600",
        },
      },
      tooltip: {
        backgroundColor: "#ffffff",
        titleColor: "#111827",
        bodyColor: "#111827",
        callbacks: {
          label: function (context) {
            const value = context.raw || 0;
            return `${context.label}: ${value.toLocaleString()}`;
          },
        },
      },
    },
  };

  if (!datasetValues.length) {
    return <div className="text-center text-gray-500">No Data Available</div>;
  }

  return (
    <div className={clsx("rounded bg-transparent", className)}>
      <Pie data={chartData} options={chartOptions} />
    </div>
  );
}
