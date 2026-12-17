import { Fragment } from "react";
import {
  Table,
  TableHead,
  TableHeaderCell,
  TableBody,
  TableRow,
  TableCell,
} from "./TableElements";

export default function DataTable({
  columns,
  data = [],
  rowKey = "id",
  loading = false,
  loadingMessage = "Loading...",
  emptyMessage = "No data available",
  renderExpandedRow,
  footer,
  className,
  getRowProps,
}) {
  return (
    <Table className={className} aria-busy={loading}>
      <TableHead>
        <tr>
          {columns.map((column) => (
            <TableHeaderCell
              key={column.key}
              className={`${["action", "actions"].includes(column.key) ? "w-px whitespace-nowrap !px-2" : ""} ${column.headerClassName || ""}`}
            >
              {column.header}
            </TableHeaderCell>
          ))}
        </tr>
      </TableHead>
      <TableBody>
        {data.map((row, index) => {
          const key = typeof rowKey === "function" ? rowKey(row) : row[rowKey];
          const expanded = renderExpandedRow?.(row, index);
          return (
            <Fragment key={key}>
              <TableRow {...getRowProps?.(row, index)}>
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={`${["action", "actions"].includes(column.key) ? "w-px whitespace-nowrap !px-2" : ""} ${column.cellClassName || ""}`}
                  >
                    {column.render
                      ? column.render(row, index)
                      : row[column.key]}
                  </TableCell>
                ))}
              </TableRow>
              {expanded != null && expanded !== false && (
                <tr className="bg-gray-50 dark:bg-gray-800/40">
                  <TableCell colSpan={columns.length} className="p-4">
                    {expanded}
                  </TableCell>
                </tr>
              )}
            </Fragment>
          );
        })}
        {!data.length && (
          <TableRow>
            <TableCell colSpan={columns.length} className="p-4 text-center">
              {loading ? loadingMessage : emptyMessage}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
      {footer}
    </Table>
  );
}
