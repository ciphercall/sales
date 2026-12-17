import clsx from "clsx";
import { FiRotateCw } from "react-icons/fi";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";

export default function EggFilterPanel({
  children,
  onSearch,
  onReset,
  loading = false,
  searchLabel = "Search",
  resetLabel = "Reset",
  gridClassName,
  extra,
  className,
}) {
  return (
    <SearchFilterCard
      as="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!loading) onSearch?.();
      }}
      className={clsx("p-4", className)}
    >
      <div
        className={clsx(
          "grid grid-cols-1 gap-3",
          gridClassName || "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4",
        )}
      >
        {children}
      </div>
      <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 ${filterActionsClass}`}>
        <div className="text-[11px] text-slate-400 dark:text-slate-500">
          {extra}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className={`btn btn-sm ${secondaryFilterButtonClass}`}
          >
            <FiRotateCw className="h-3.5 w-3.5" />
            {resetLabel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`btn btn-sm disabled:opacity-50 ${searchButtonClass}`}
          >
            {loading ? (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            ) : null}
            {searchLabel}
          </button>
        </div>
      </div>
    </SearchFilterCard>
  );
}
