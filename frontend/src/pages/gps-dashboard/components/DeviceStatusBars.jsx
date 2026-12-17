import Card from "./PanelCard.jsx";

function HBarRow({ label, value, max, color }) {
  const pct =
    max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className="mb-4 flex items-center gap-2 text-[12px]">
      <span className="w-24 shrink-0 truncate text-gray-500 dark:text-gray-400">
        {label}
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span className="w-6 shrink-0 text-right text-[11px] font-medium text-gray-700 dark:text-gray-200">
        {value}
      </span>
    </div>
  );
}

export default function DeviceStatusBars({
  deviceStatusWise = [],
  statusWise = [],
  totalVehicles = 0,
}) {
  return (
    <Card>
      <p className="mb-3 text-[13px] font-medium text-gray-800 dark:text-gray-100">
        Device status
      </p>
      {!deviceStatusWise.length && (
        <p className="py-4 text-sm text-gray-400">
          No device status data available.
        </p>
      )}
      {deviceStatusWise.map((s) => (
        <HBarRow
          key={s.key}
          label={s.label}
          value={s.value}
          max={totalVehicles}
          color={s.color}
        />
      ))}

      <div className="my-3 border-t border-gray-100 dark:border-white/10" />

      {/* GPS status breakdown */}
      <p className="mb-3 text-[13px] font-medium text-gray-800 dark:text-gray-100">
        GPS status breakdown
      </p>
      {!statusWise.length && (
        <p className="py-4 text-sm text-gray-400">
          No GPS status data available.
        </p>
      )}
      {statusWise.map((s) => (
        <HBarRow
          key={s.key}
          label={s.label}
          value={s.value}
          max={totalVehicles}
          color={s.color}
        />
      ))}
    </Card>
  );
}
