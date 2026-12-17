import clsx from "clsx";
import Icon from "@/components/ui/Icon";

const TONES = {
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  emerald:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  primary:
    "bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  sky: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export default function EggStatTiles({
  items = [],
  loading = false,
  className,
}) {
  if (!items.length) return null;

  return (
    <div className={clsx("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {items.map((item) => (
        <div
          key={item.key ?? item.label}
          className="dashboard-card-glow dashboard-card-glow--egg rounded-2xl border border-slate-200 p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {item.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {loading && item.value === null ? "—" : (item.value ?? 0)}
              </p>
              {item.hint ? (
                <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                  {item.hint}
                </p>
              ) : null}
            </div>
            {item.icon ? (
              <span
                className={clsx(
                  "inline-flex h-9 w-9 flex-none items-center justify-center rounded-xl",
                  TONES[item.tone] || TONES.amber,
                )}
              >
                <Icon icon={item.icon} className="h-5 w-5" />
              </span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
