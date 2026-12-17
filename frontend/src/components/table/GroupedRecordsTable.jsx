import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  DataTable,
  TableFooter,
  StatusBadge,
  TablePagination,
} from "@/components/table";

export default function GroupedRecordsTable({
  data = [],
  statusCell: StatusCell,
  actionCell: ActionCell,
  onReload,
  schema,
  sortFields,
  totalValue,
  formatMoney,
  readStatus,
  totalKey = "balance",
  sortId = "records-sort",
  emptyMessage = "No records found.",
  pagination,
  onPageChange,
  selectedIds,
  onSelectionChange,
  totalLabel = "Total",
  showStatus = true,
  showActions = true,
  onAction,
  renderFooter,
  toolbarActions,
  renderExpandedRow,
  rowsPerPageOptions = [25, 50, 75, 100],
  defaultAscending = true,
}) {
  const [sort, setSort] = useState("id");
  const [ascending, setAscending] = useState(defaultAscending);
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const scrollRef = useRef(null);
  const [rowHeightLimit, setRowHeightLimit] = useState(null);
  useLayoutEffect(() => {
    const container = scrollRef.current;
    const table = container?.querySelector("table");
    if (!table) return;
    const measure = () => {
      const rows = [...table.querySelectorAll(":scope > tbody > tr")];
      const height =
        table.querySelector("thead").getBoundingClientRect().height +
        rows
          .slice(0, 25)
          .reduce((sum, row) => sum + row.getBoundingClientRect().height, 0);
      setRowHeightLimit(rows.length > 25 && height > 0 ? height : null);
    };
    measure();
    container.scrollTop = 0;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => observer.disconnect();
  }, [data, limit, page, sort, ascending]);
  const sorted = useMemo(() => {
    const sortField = sortFields.find((field) => field.key === sort);
    const read = sortField?.value || ((row) => row.id);
    return [...data].sort((a, b) => {
      const comparison =
        sortField?.numeric || sort === totalKey || sort === "id"
          ? Number(read(a)) - Number(read(b))
          : String(read(a)).localeCompare(String(read(b)), undefined, {
              numeric: true,
              sensitivity: "base",
            });
      return ascending ? comparison : -comparison;
    });
  }, [data, sort, ascending, sortFields, totalKey]);
  const currentPage =
    pagination?.page ??
    Math.min(page, Math.max(0, Math.ceil(data.length / limit) - 1));
  const visible = pagination
    ? sorted
    : sorted.slice(currentPage * limit, (currentPage + 1) * limit);
  const selectable = typeof onSelectionChange === "function";
  const selected = selectedIds || [];
  const toggle = (row) =>
    onSelectionChange(
      selected.includes(row.id)
        ? selected.filter((id) => id !== row.id)
        : [...selected, row.id],
    );
  const columns = [
    ...(showActions
      ? [
          {
            key: "actions",
            header: (
              <div className="flex items-center gap-2">
                {selectable && (
                  <input
                    type="checkbox"
                    aria-label="Select all records on this page"
                    checked={
                      visible.length > 0 &&
                      visible.every((row) => selected.includes(row.id))
                    }
                    onChange={(event) =>
                      onSelectionChange(
                        event.target.checked
                          ? visible.map((row) => row.id)
                          : [],
                      )
                    }
                  />
                )}
                Actions
              </div>
            ),
            render: (row) => (
              <div className="flex items-center gap-2">
                {selectable && (
                  <input
                    type="checkbox"
                    aria-label={`Select record ${row.id}`}
                    checked={selected.includes(row.id)}
                    onChange={() => toggle(row)}
                  />
                )}
                {ActionCell ? (
                  <ActionCell
                    row={row}
                    onReload={onReload}
                    onAction={onAction}
                  />
                ) : (
                  "—"
                )}
              </div>
            ),
          },
        ]
      : []),
    ...(showStatus
      ? [
          {
            key: "status",
            header: "Status",
            render: (row) =>
              StatusCell ? (
                <StatusCell row={row} onReload={onReload} onAction={onAction} />
              ) : (
                <StatusBadge status={readStatus(row)} />
              ),
          },
        ]
      : []),
    ...schema
      .filter((column) => column.key !== "status")
      .map((column) => ({
        key: column.key,
        header: column.label,
        cellClassName: "align-top whitespace-normal break-words",
        render: (row, index) =>
          column.render ? (
            column.render(row)
          ) : column.key === totalKey ? (
            <div className="text-right font-semibold tabular-nums">
              {column.value(row)}
            </div>
          ) : (
            <div className="min-w-[140px] space-y-1">
              {column.fields.map((field) => (
                <div key={field.key}>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {field.label}:{" "}
                  </span>
                  {field.rowNumber
                    ? (pagination?.first ?? currentPage * limit) + index + 1
                    : field.value(row)}
                </div>
              ))}
            </div>
          ),
      })),
  ];
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-3 pb-2 pt-1 text-sm">
        <label htmlFor={sortId}>
          {pagination ? "Sort this page by" : "Sort by"}
        </label>
        <select
          id={sortId}
          className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(0);
          }}
        >
          {sortFields.map((field) => (
            <option key={field.key} value={field.key}>
              {field.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setAscending((value) => !value)}
          className="rounded border border-slate-300 px-2 py-1 dark:border-slate-600"
        >
          {ascending ? "Ascending ↑" : "Descending ↓"}
        </button>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {toolbarActions}
          <span>{pagination?.totalRecords ?? data.length} records</span>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="overflow-auto"
        style={{
          maxHeight: rowHeightLimit
            ? `min(82.5vh, ${rowHeightLimit}px)`
            : "82.5vh",
        }}
      >
        <DataTable
          className="min-w-[1600px] [&_th]:px-2 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-amber-500 dark:[&_thead_th]:bg-yellow-900"
          data={visible}
          columns={columns}
          emptyMessage={emptyMessage}
          renderExpandedRow={renderExpandedRow}
          footer={
            renderFooter ? (
              renderFooter(columns)
            ) : (
              <TableFooter>
                <tr>
                  <td
                    colSpan={columns.findIndex(
                      (column) => column.key === totalKey,
                    )}
                    className="sticky bottom-0 z-10 bg-amber-100 p-2 text-right dark:bg-yellow-950"
                  >
                    {totalLabel}
                  </td>
                  <td className="sticky bottom-0 z-10 bg-amber-100 p-2 text-right font-semibold tabular-nums dark:bg-yellow-950">
                    {formatMoney(
                      data.reduce((sum, row) => sum + totalValue(row), 0),
                    )}
                  </td>
                  {columns.length -
                    columns.findIndex((column) => column.key === totalKey) -
                    1 >
                    0 && (
                    <td
                      colSpan={
                        columns.length -
                        columns.findIndex((column) => column.key === totalKey) -
                        1
                      }
                      className="sticky bottom-0 z-10 bg-amber-100 p-2 dark:bg-yellow-950"
                    />
                  )}
                </tr>
              </TableFooter>
            )
          }
        />
      </div>
      <TablePagination
        pagination={
          pagination || {
            first: currentPage * limit,
            rows: limit,
            page: currentPage,
            totalRecords: data.length,
          }
        }
        rowsPerPageOptions={rowsPerPageOptions}
        loadDeliveries={
          onPageChange ||
          ((nextPage, rows) => {
            setLimit(rows);
            setPage(nextPage - 1);
          })
        }
      />
    </>
  );
}
