// components/GpsCoverageBanner.jsx

export default function GpsCoverageBanner({
  gpsCoveragePercent = 0,
  noGpsVehicles = 0,
  totalVehicles = 0,
  startDate,
  endDate,
}) {
  const isFullCoverage = Number(gpsCoveragePercent) >= 100;

  if (isFullCoverage || Number(totalVehicles) <= 0) return null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-300">
      <span className="text-lg">⚠️</span>
      <div>
        <span className="font-medium">GPS coverage: {gpsCoveragePercent}%</span>
        {" — "}
        {noGpsVehicles} of {totalVehicles} vehicles have no GPS device
        installed.
        {startDate && endDate && (
          <span className="ml-1 text-amber-600 dark:text-amber-400">
            Period: {startDate} – {endDate}
          </span>
        )}
      </div>
    </div>
  );
}
