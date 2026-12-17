// ─────────────────────────────────────────────────────────────────────────────
// chicks-dashboard/ChicksProductBreakdownChart.jsx
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useRef, useState } from "react";
import { Doughnut } from "react-chartjs-2";
import { SectionCard, DoughnutLegend } from "./ui.jsx";
import { C, PROD_COLOR_KEYS, cur, fmt, shortLabel } from "./constants.js";

export default function ChicksProductBreakdownChart({ productSales }) {
  const doughnutRef = useRef(null);
  const [hiddenSegments, setHiddenSegments] = useState(new Set());

  const topProducts = [...productSales]
    .filter((p) => p.netAmount > 0)
    .sort((a, b) => b.netAmount - a.netAmount);

  const solidColors = topProducts.map(
    (_, i) => C[PROD_COLOR_KEYS[i % PROD_COLOR_KEYS.length]].s,
  );
  const fillColors = topProducts.map(
    (_, i) => C[PROD_COLOR_KEYS[i % PROD_COLOR_KEYS.length]].f,
  );

  const data = {
    labels: topProducts.map((p) => shortLabel(p.productName)),
    datasets: [
      {
        data: topProducts.map((p) => p.netAmount),
        backgroundColor: solidColors,
        hoverBackgroundColor: solidColors.map((c) => c + "dd"),
        borderColor: "#ffffff",
        hoverBorderColor: fillColors,
        borderWidth: 2,
        hoverBorderWidth: 3,
        hoverOffset: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "62%",
    animation: { animateRotate: true, animateScale: true, duration: 500 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(15,23,42,0.92)",
        titleColor: "#e2e8f0",
        bodyColor: "#cbd5e1",
        borderColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (c) => ` ${c.label}: ${cur(c.raw)}`,
          afterLabel: (c) => {
            const p = topProducts[c.dataIndex];
            return p ? ` ${fmt(p.netQty)} pcs` : "";
          },
        },
      },
    },
  };

  const handleToggle = useCallback((index) => {
    const chart = doughnutRef.current;
    if (!chart) return;
    const meta = chart.getDatasetMeta(0);
    meta.data[index].hidden = !meta.data[index].hidden;
    chart.update();
    setHiddenSegments((prev) => {
      const next = new Set(prev);
      next.has(index) ? next.delete(index) : next.add(index);
      return next;
    });
  }, []);

  const legendItems = topProducts.map((p, i) => ({
    label: shortLabel(p.productName),
    color: solidColors[i],
  }));

  return (
    <SectionCard title="Product breakdown (net amount)">
      <div className="h-56">
        <Doughnut ref={doughnutRef} data={data} options={options} />
      </div>
      <DoughnutLegend
        items={legendItems}
        hiddenSet={hiddenSegments}
        onToggle={handleToggle}
      />
    </SectionCard>
  );
}
