import PanelCard from "./PanelCard.jsx";

export default function GpsStatusDonut({ statusWise = [] }) {
  const items = statusWise.map((item) => ({
    ...item,
    value: Math.max(0, Number(item.value) || 0),
  }));
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let offset = 0;
  return (
    <PanelCard>
      <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
        Fleet status distribution
      </h3>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        Vehicle counts by reported GPS status
      </p>
      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-52 w-52 shrink-0">
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={
              total
                ? `${total} vehicles: ${items.map((item) => `${item.label} ${item.value}`).join(", ")}`
                : "No vehicle GPS status data"
            }
          >
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="currentColor"
              strokeWidth="13"
              className="text-gray-100 dark:text-gray-700"
            />
            {total > 0 &&
              items.map((item) => {
                const percentage = (item.value / total) * 100;
                const start = offset;
                offset += percentage;
                return (
                  <circle
                    key={item.key}
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke={item.color ?? "#10b981"}
                    strokeWidth="13"
                    pathLength="100"
                    strokeDasharray={`${percentage} ${100 - percentage}`}
                    strokeDashoffset={-start}
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-semibold tabular-nums text-gray-900 dark:text-white">
              {total.toLocaleString("en-BD")}
            </span>
            <span className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {total ? "Vehicles" : "No status data"}
            </span>
          </div>
        </div>
        <div className="w-full min-w-0 flex-1 space-y-3">
          {items.map((item) => (
            <div key={item.key} className="flex items-center gap-2 text-xs">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color ?? "#10b981" }}
              />
              <span className="flex-1 text-gray-600 dark:text-gray-300">
                {item.label}
              </span>
              <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                {item.value}
              </span>
              <span className="w-10 text-right tabular-nums text-gray-400">
                {total ? Math.round((item.value / total) * 100) : 0}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </PanelCard>
  );
}
