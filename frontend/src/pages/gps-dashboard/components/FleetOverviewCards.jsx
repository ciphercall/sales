import {
  FiTruck,
  FiWifi,
  FiWifiOff,
  FiNavigation,
  FiPauseCircle,
  FiAlertTriangle,
  FiMapPin,
  FiActivity,
} from "react-icons/fi";

const ICONS = {
  totalVehicles: FiTruck,
  gpsInstalledVehicles: FiMapPin,
  noGpsVehicles: FiWifiOff,
  onlineVehicles: FiWifi,
  offlineVehicles: FiWifiOff,
  movingVehicles: FiNavigation,
  idleVehicles: FiPauseCircle,
  stoppedVehicles: FiPauseCircle,
  overSpeedVehicles: FiAlertTriangle,
  totalAlerts: FiAlertTriangle,
};
const PRIORITY = [
  "totalVehicles",
  "gpsInstalledVehicles",
  "onlineVehicles",
  "movingVehicles",
  "offlineVehicles",
  "noGpsVehicles",
];
const ATTENTION = [
  "offlineVehicles",
  "noGpsVehicles",
  "overSpeedVehicles",
  "totalAlerts",
];

export default function FleetOverviewCards({ cards = [], loading = false }) {
  const sorted = [...cards].sort((a, b) => {
    const rank = (key) =>
      PRIORITY.includes(key) ? PRIORITY.indexOf(key) : PRIORITY.length;
    return rank(a.key) - rank(b.key);
  });
  if (loading)
    return (
      <div
        aria-label="Loading fleet summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl bg-gray-200 motion-reduce:animate-none dark:bg-gray-800"
          />
        ))}
      </div>
    );
  if (!cards.length)
    return (
      <p className="rounded-xl border border-dashed border-gray-200 p-5 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
        No fleet summary available for this period.
      </p>
    );
  return (
    <div
      className={`grid grid-cols-2 gap-3 md:grid-cols-3 ${cards.length === 6 ? "xl:grid-cols-6" : "xl:grid-cols-4 2xl:grid-cols-6"}`}
    >
      {sorted.map((card) => {
        const Icon = ICONS[card.key] ?? FiActivity;
        const hero = card.key === "totalVehicles";
        const attention =
          ATTENTION.includes(card.key) && Number(card.value) > 0;
        return (
          <div
            key={card.key}
            className={`relative min-w-0 overflow-hidden rounded-2xl border-[1.5px] bg-gradient-to-br p-4 shadow-sm dark:border ${hero ? "border-emerald-500/80 from-emerald-500/25 via-emerald-400/10 to-emerald-200/5 dark:border-emerald-400/20 dark:from-emerald-400/15 dark:via-emerald-500/5 dark:to-transparent" : attention ? "border-red-400/70 from-red-400/20 via-red-300/10 to-red-200/5 dark:border-red-400/15 dark:from-red-400/10 dark:via-red-500/5 dark:to-transparent" : "border-emerald-400/70 from-emerald-400/20 via-teal-300/10 to-emerald-200/5 dark:border-emerald-400/15 dark:from-emerald-400/10 dark:via-teal-400/5 dark:to-transparent"}`}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <p
                className={`text-xs font-medium leading-5 ${hero ? "text-emerald-800 dark:text-emerald-200" : "text-gray-700 dark:text-gray-400"}`}
              >
                {card.label}
              </p>
              <span
                className={`shrink-0 rounded-lg p-2 ${hero ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : attention ? "bg-red-500/10 text-red-500 dark:bg-red-500/10 dark:text-red-400" : "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"}`}
              >
                <Icon size={16} />
              </span>
            </div>
            <p
              className={`break-words text-3xl font-semibold tabular-nums tracking-tight ${hero ? "text-emerald-900 dark:text-emerald-100" : attention ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"}`}
            >
              {card.value == null
                ? "—"
                : Number.isFinite(Number(card.value))
                  ? Number(card.value).toLocaleString("en-BD")
                  : card.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
