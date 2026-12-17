import { createContext, useContext, useState } from "react";
import { TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import permissions from "@/constant/permissions";
import PeriodView from "./PeriodView";
import PeriodSalesDetails from "./PeriodSalesDetails";
import { periodColumns, periodSortFields } from "./periodColumns";
const Context = createContext(null);
function Actions({ row }) {
  const { expanded, setExpanded } = useContext(Context);
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`Sales details for ${row.productname}`}
        aria-expanded={Boolean(expanded[row.id])}
        onClick={() =>
          setExpanded((previous) => ({
            ...previous,
            [row.id]: !previous[row.id],
          }))
        }
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-amber-300 bg-amber-50 text-amber-800 dark:border-yellow-700 dark:bg-yellow-900/40 dark:text-amber-200"
      >
        {expanded[row.id] ? "▾" : "▸"}
      </button>
      <PeriodView
        row={row}
        readPermission={permissions.eggSaleTotalReport.read}
        printPermission={permissions.eggSaleTotalReport.print}
      />
    </div>
  );
}
const columns = periodColumns.map((column) =>
  column.key === "period"
    ? {
        ...column,
        label: "Product",
        fields: column.fields.filter((field) => field.key === "productname"),
      }
    : column,
);
export default function TotalSalesTable({ rows, totals }) {
  const [expanded, setExpanded] = useState({});
  return (
    <Context.Provider value={{ expanded, setExpanded }}>
      <GroupedRecordsTable
        data={rows}
        schema={columns}
        sortFields={periodSortFields}
        totalKey="netAmount"
        totalValue={(row) => Number(row.netAmount || 0)}
        formatMoney={(value) => Number(value || 0).toFixed(2)}
        showStatus={false}
        actionCell={Actions}
        sortId="total-egg-sort"
        emptyMessage="No data. Use search."
        renderExpandedRow={(row) =>
          expanded[row.id] ? <PeriodSalesDetails row={row} /> : null
        }
        renderFooter={(cols) => (
          <TableFooter>
            <tr>
              <td
                colSpan={cols.length}
                className="bg-amber-100 p-3 dark:bg-yellow-950"
              >
                <div className="flex flex-wrap justify-end gap-4">
                  <strong>Total:</strong>
                  {[
                    ["Qty", totals.qty],
                    ["Avg Price", totals.avg],
                    ["Amount", totals.amount],
                    ["Return Qty", totals.rqty],
                    ["Return Amt", totals.ramount],
                    ["Net Qty", totals.net_qty],
                    ["Net Amount", totals.net_amount],
                  ].map(([label, value]) => (
                    <span key={label}>
                      {label}: <strong>{Number(value || 0).toFixed(2)}</strong>
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          </TableFooter>
        )}
      />
    </Context.Provider>
  );
}
