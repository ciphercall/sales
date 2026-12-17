import { useEffect, useRef, useState } from "react";
import { DataTable, TableFooter, TablePagination } from "@/components/table";
import LedgerView from "./LedgerView";
import { ledgerColumns, money, openingRow } from "./ledgerHelpers";
export default function BankLedgerTable({
  ledger,
  schema = ledgerColumns,
  viewCell: ViewCell = LedgerView,
  bfColumnKey = "bank",
  toolbarActions,
}) {
  const [page, setPage] = useState(0),
    [limit, setLimit] = useState(25);
  const scrollRef = useRef(null);
  useEffect(() => {
    setPage(0);
  }, [ledger]);
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(ledger.rows.length / limit) - 1),
  );
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [currentPage, limit, ledger]);
  const visible = ledger.rows.slice(
    currentPage * limit,
    (currentPage + 1) * limit,
  );
  const bf = visible[0]?.openingBalance ?? ledger.previousBalance;
  const columns = [
    {
      key: "actions",
      header: "Actions",
      render: (row) => (row.isBF ? "—" : <ViewCell row={row} />),
    },
    ...schema.map((column) => ({
      key: column.key,
      header: column.label,
      cellClassName: "align-top whitespace-normal break-words",
      render: (row) => {
        if (row.isBF && column.key === bfColumnKey)
          return <strong>BF{currentPage ? " (page opening)" : ""}</strong>;
        if (row.isBF && !["debit", "credit", "balance"].includes(column.key))
          return "—";
        if (column.render) return column.render(row);
        return column.fields ? (
          <div className="min-w-[150px] space-y-1">
            {column.fields.map((field) => (
              <div key={field.key}>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {field.label}:{" "}
                </span>
                {field.value(row)}
              </div>
            ))}
          </div>
        ) : (
          <div
            className={
              ["debit", "credit", "balance"].includes(column.key)
                ? "text-right tabular-nums"
                : ""
            }
          >
            {column.value(row)}
          </div>
        );
      },
    })),
  ];
  const sticky =
    "sticky bottom-0 z-10 bg-amber-100 p-2 text-right font-semibold tabular-nums dark:bg-yellow-950";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2 pt-1 text-sm">
        <span>Transactions in ledger order</span>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {toolbarActions}
          <span>{ledger.rows.length} records</span>
        </div>
      </div>
      <div ref={scrollRef} className="max-h-[82.5vh] overflow-auto">
        <DataTable
          data={[openingRow(bf), ...visible]}
          rowKey="_ledgerKey"
          columns={columns}
          className="min-w-[1300px] [&_th]:px-2 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-amber-500 dark:[&_thead_th]:bg-yellow-900"
          footer={
            <TableFooter>
              <tr>
                <td
                  colSpan={columns.findIndex(
                    (column) => column.key === "debit",
                  )}
                  className={sticky}
                >
                  Total
                </td>
                <td className={sticky}>{money(ledger.totalDebit)}</td>
                <td className={sticky}>{money(ledger.totalCredit)}</td>
                <td className={sticky}>{money(ledger.closingBalance)}</td>
                <td className={sticky} />
              </tr>
            </TableFooter>
          }
        />
      </div>
      <TablePagination
        pagination={{
          first: currentPage * limit,
          rows: limit,
          page: currentPage,
          totalRecords: ledger.rows.length,
        }}
        rowsPerPageOptions={[25, 50, 75, 100]}
        loadDeliveries={(next, size) => {
          setPage(next - 1);
          setLimit(size);
        }}
      />
    </>
  );
}
