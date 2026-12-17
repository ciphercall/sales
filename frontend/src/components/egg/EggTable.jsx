import clsx from "clsx";
import EggEmptyState from "./EggEmptyState";

export default function EggTable({
  columns = [],
  data = [],
  rowKey = "id",
  loading = false,
  loadingMessage = "Loading...",
  emptyMessage = "No data available",
  emptyHint,
  emptyIcon,
  footer,
  className,
  maxHeightClass = "max-h-[68vh]",
  getRowProps,
}) {
  const rows = Array.isArray(data) ? data : [];

  return (
    <div
      className={clsx(
        "w-full overflow-auto scrollbar-thin",
        maxHeightClass,
        className,
      )}
    >
      <table className="min-w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-[11px] uppercase tracking-wide text-slate-500 backdrop-blur dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-400">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={clsx(
                  "whitespace-nowrap px-4 py-3 text-left font-semibold",
                  column.headerClassName,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key =
              typeof rowKey === "function" ? rowKey(row) : row[rowKey];
            const { className: rowClassName, ...rowProps } =
              getRowProps?.(row, index) || {};

            return (
              <tr
                key={key}
                {...rowProps}
                className={clsx(
                  "border-b border-slate-100 transition-colors last:border-b-0 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/50",
                  rowClassName,
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={clsx(
                      "px-4 py-3 align-top text-slate-700 dark:text-slate-300",
                      column.cellClassName,
                    )}
                  >
                    {column.render
                      ? column.render(row, index)
                      : row[column.key]}
                  </td>
                ))}
              </tr>
            );
          })}
          {!rows.length ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-2">
                {loading ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500 dark:text-slate-400">
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-primary-500 border-t-transparent"
                    />
                    {loadingMessage}
                  </div>
                ) : (
                  <EggEmptyState
                    icon={emptyIcon}
                    title={emptyMessage}
                    hint={emptyHint}
                  />
                )}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      {footer}
    </div>
  );
}
