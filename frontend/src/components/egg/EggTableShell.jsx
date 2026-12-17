import clsx from "clsx";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

export default function EggTableShell({
  summary,
  actions,
  loading = false,
  onReload,
  reloadLabel = "Reload table",
  footer,
  children,
  className,
}) {
  return (
    <div
      className={clsx(
        "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {summary}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {loading ? (
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Refreshing…
            </span>
          ) : null}
          {actions}
          {onReload ? (
            <button
              type="button"
              aria-label={reloadLabel}
              title={reloadLabel}
              onClick={onReload}
              disabled={loading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            >
              <ArrowPathIcon
                className={clsx("h-5 w-5", loading && "animate-spin")}
              />
            </button>
          ) : null}
        </div>
      </div>
      {children}
      {footer ? (
        <div className="border-t border-slate-100 dark:border-slate-800">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
