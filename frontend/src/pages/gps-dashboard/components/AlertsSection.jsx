// components/AlertsSection.jsx
import { useEffect, useMemo, useRef } from "react";
import Card from "./PanelCard.jsx";

const ALERT_COLORS = ["#E24B4A", "#378ADD", "#BA7517", "#639922", "#888780"];

function AlertBarChart({ cards = [], typeWise = [] }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const items = useMemo(
    () =>
      typeWise.length > 0
        ? typeWise
        : cards
            .filter((c) => c.key !== "totalAlerts")
            .map((c) => ({
              ...c,
              label: (c.label ?? c.key).replace(" Alerts", ""),
            })),
    [cards, typeWise],
  );

  useEffect(() => {
    if (typeof window === "undefined" || !items.length) return;
    let cancelled = false;
    import("chart.js/auto").then(({ default: Chart }) => {
      if (cancelled || !canvasRef.current) return;
      if (chartRef.current) chartRef.current.destroy();
      chartRef.current = new Chart(canvasRef.current, {
        type: "bar",
        data: {
          labels: items.map((i) => i.label),
          datasets: [
            {
              data: items.map((i) => i.value),
              backgroundColor: items.map(
                (_, idx) => ALERT_COLORS[idx] ?? "#888780",
              ),
              borderRadius: 4,
              borderSkipped: false,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, ticks: { font: { size: 10 } } },
            y: {
              grid: { color: "rgba(128,128,128,.1)" },
              ticks: { stepSize: 1, font: { size: 10 } },
              min: 0,
            },
          },
        },
      });
    });
    return () => {
      cancelled = true;
      if (chartRef.current) chartRef.current.destroy();
    };
  }, [items]);

  if (!items.some((item) => Number(item.value) > 0))
    return (
      <div className="flex h-40 items-center justify-center text-sm text-gray-400">
        No alert activity in this period
      </div>
    );

  return (
    <div style={{ position: "relative", width: "100%", height: 160 }}>
      <canvas ref={canvasRef} />
    </div>
  );
}

function RecentAlerts({ recentAlerts = [] }) {
  if (!recentAlerts.length) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <span className="mb-2 text-3xl opacity-30">🔕</span>
        <p className="text-[13px] text-gray-400">No recent alerts</p>
      </div>
    );
  }
  return (
    <div>
      {recentAlerts.map((a, i) => (
        <div
          key={i}
          className="flex items-center justify-between border-b border-gray-100 py-2 text-[13px] last:border-0 dark:border-white/10"
        >
          <span className="text-gray-700 dark:text-gray-200">
            {a.vehicleNo}
          </span>
          <span className="text-gray-500">{a.type}</span>
          <span className="text-gray-400">{a.time}</span>
        </div>
      ))}
    </div>
  );
}

export default function AlertsSection({ alerts = {} }) {
  const { cards = [], typeWise = [], recentAlerts = [] } = alerts;

  return (
    <div className="space-y-3">
      {/* Summary + chart row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Summary */}
        <Card>
          <p className="mb-3 text-[13px] font-medium text-gray-800 dark:text-gray-100">
            Alert summary
          </p>
          {!cards.length && (
            <p className="py-5 text-sm text-gray-400">
              No alert summary available.
            </p>
          )}
          {cards.map((c) => (
            <div
              key={c.key}
              className="flex items-center justify-between border-b border-gray-100 py-1.5 text-[13px] last:border-0 dark:border-white/10"
            >
              <span className="text-gray-600 dark:text-gray-300">
                {c.label}
              </span>
              <span
                className={`font-medium ${
                  c.value > 0
                    ? "text-red-600 dark:text-red-400"
                    : "text-gray-400"
                }`}
              >
                {c.value}
              </span>
            </div>
          ))}
        </Card>

        {/* Chart */}
        <Card>
          <p className="mb-3 text-[13px] font-medium text-gray-800 dark:text-gray-100">
            Alerts by type
          </p>
          <AlertBarChart cards={cards} typeWise={typeWise} />
        </Card>
      </div>

      {/* Recent alerts */}
      <Card>
        <p className="mb-3 text-[13px] font-medium text-gray-800 dark:text-gray-100">
          Recent alerts
        </p>
        <RecentAlerts recentAlerts={recentAlerts} />
      </Card>
    </div>
  );
}
