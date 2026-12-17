import clsx from "clsx";
import statusColors from "@/constant/statusColors";

export function getStatusColors(status) {
  return (
    statusColors[String(status || "").toLowerCase()] || statusColors.default
  );
}

export default function StatusBadge({ status, children, className }) {
  const color = getStatusColors(status);
  return (
    <span
      className={clsx(
        "inline-flex items-center justify-center rounded-full px-2 py-1 text-xs font-semibold capitalize",
        color.bg,
        color.text,
        color.ring,
        className,
      )}
    >
      {children ?? status}
    </span>
  );
}

export function StatusCounts({ data = {}, options = [], compact = false }) {
  return (
    <div
      className={compact ? "flex flex-nowrap gap-1" : "flex flex-wrap gap-2"}
    >
      {options.map(({ label, value, status }) => {
        const color = getStatusColors(status ?? value);
        return (
          <div
            key={value}
            className={clsx(
              "flex items-center gap-1 rounded py-0.5",
              compact
                ? "flex-1 justify-center whitespace-nowrap px-1 sm:flex-none"
                : "min-w-[72px] px-2",
              color.bg,
              color.ring,
            )}
          >
            <span
              className={clsx(
                compact
                  ? "text-[9px] uppercase sm:text-xs"
                  : "text-xs uppercase",
                color.text,
              )}
            >
              {label}:
            </span>
            <span
              className={clsx(
                compact
                  ? "text-xs font-medium leading-tight"
                  : "text-base font-medium leading-tight",
                color.text,
              )}
            >
              {data[value] ?? 0}
            </span>
          </div>
        );
      })}
    </div>
  );
}
