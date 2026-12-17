import { ArrowPathIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";
import WaveLoader from "@/components/ui/WaveLoader";

export default function TableCard({
  title,
  children,
  loading = false,
  loadingLabel = "Updating data",
  onReload,
  reloadLabel = "Reload table",
  headerActions,
  compactHeaderActions = false,
  className,
}) {
  return (
    <div
      className={clsx(
        "relative mt-4 min-w-0 overflow-hidden rounded-lg border border-yellow-500 shadow dark:border-yellow-900",
        className,
      )}
    >
      <div
        className={
          compactHeaderActions
            ? "flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            : "flex flex-wrap items-center justify-between gap-3 px-4 py-5"
        }
      >
        <h2 className="text-2xl font-semibold">{title}</h2>
        {loading && (
          <div className="pointer-events-none flex h-7 w-full items-center justify-center md:absolute md:left-[30%] md:right-[27%] md:top-4 md:w-auto">
            <WaveLoader label={loadingLabel} />
          </div>
        )}
        <div
          className={
            compactHeaderActions
              ? "flex w-full flex-nowrap items-center justify-end gap-2 sm:w-auto [&>div]:flex-1 sm:[&>div]:flex-none"
              : "flex flex-wrap items-center gap-2"
          }
        >
          {headerActions}
          {onReload && (
            <button
              type="button"
              aria-label={reloadLabel}
              title={reloadLabel}
              onClick={onReload}
              disabled={loading}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-amber-50 text-amber-700 shadow-sm transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20 dark:focus-visible:ring-offset-slate-900"
            >
              <ArrowPathIcon
                className={clsx("h-6 w-6", loading && "animate-spin")}
              />
            </button>
          )}
        </div>
      </div>
      <div className="w-full min-w-0 overflow-x-auto scrollbar-thin">
        {children}
      </div>
    </div>
  );
}
