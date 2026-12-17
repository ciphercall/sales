import { FiBattery, FiNavigation, FiPower } from "react-icons/fi";

const statusColor = (value) =>
  value === true
    ? "text-emerald-500"
    : value === false
      ? "text-slate-400"
      : "text-slate-300";

export default function VehicleStatusIcons({ point, compact = false }) {
  const items = [
    { label: "Battery", value: point?.battery, Icon: FiBattery },
    { label: "Moving", value: point?.moving, Icon: FiNavigation },
    { label: "Ignition", value: point?.ignition, Icon: FiPower },
  ];
  return (
    <span
      className={`flex items-center ${compact ? "gap-1" : "gap-2"}`}
      aria-label="Vehicle status"
    >
      {items.map(({ label, value, Icon }) => (
        <span
          key={label}
          title={`${label}: ${value === true ? "Active" : value === false ? "Inactive" : "Unavailable"}`}
          className={statusColor(value)}
        >
          <Icon size={compact ? 11 : 14} strokeWidth={2.2} aria-hidden="true" />
        </span>
      ))}
    </span>
  );
}
