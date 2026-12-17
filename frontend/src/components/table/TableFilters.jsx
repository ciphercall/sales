import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { FiRotateCw } from "react-icons/fi";
import clsx from "clsx";

export default function TableFilters({
  children,
  onSearch,
  onReset,
  loading = false,
  searchLabel = "Search",
  resetLabel = "Reset",
  columnsClassName = "md:grid-cols-3 xl:grid-cols-6",
  className,
}) {
  return (
    <SearchFilterCard
      as="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!loading) onSearch?.();
      }}
      className={clsx(
        "my-4 grid grid-cols-1 gap-3 p-4",
        columnsClassName,
        className,
      )}
    >
      {children}
      <div className={`col-span-full flex flex-wrap items-end gap-2 ${filterActionsClass}`}>
        <button
          type="submit"
          disabled={loading}
          className={`btn btn-sm disabled:opacity-50 ${searchButtonClass}`}
        >
          {loading && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            />
          )}
          {searchLabel}
        </button>
        <button
          type="button"
          onClick={onReset}
          className={`btn btn-sm ${secondaryFilterButtonClass}`}
        >
          <FiRotateCw className="text-base" />
          {resetLabel}
        </button>
      </div>
    </SearchFilterCard>
  );
}
