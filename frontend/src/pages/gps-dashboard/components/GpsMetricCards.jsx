// components/GpsMetricCards.jsx

export default function GpsMetricCards({ cards = [] }) {
  const unitMap = {
    averageSpeed: "km/h",
    maxSpeed: "km/h",
    totalGpsKm: "km",
    gpsCoveragePercent: "%",
  };

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => {
        const unit = unitMap[card.key] ?? "";
        const isZero = card.value === 0;
        return (
          <div
            key={card.key}
            className="rounded-2xl border-[1.5px] border-emerald-400/70 bg-gradient-to-br from-emerald-400/20 via-teal-300/10 to-emerald-200/5 p-5 dark:border dark:border-emerald-400/15 dark:from-emerald-400/10 dark:via-teal-400/5 dark:to-transparent"
          >
            <p className="mb-3 text-xs text-gray-700 dark:text-gray-400">
              {card.label}
            </p>
            <p
              className={`text-2xl font-semibold tabular-nums leading-none ${
                card.key === "gpsCoveragePercent" && isZero
                  ? "text-red-500"
                  : "text-gray-800 dark:text-gray-100"
              }`}
            >
              {card.value}
              {unit && (
                <span className="ml-1 text-sm font-normal text-gray-600 dark:text-gray-400">
                  {unit}
                </span>
              )}
            </p>
            {card.key === "gpsCoveragePercent" && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, Number(card.value) || 0))}%`,
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
