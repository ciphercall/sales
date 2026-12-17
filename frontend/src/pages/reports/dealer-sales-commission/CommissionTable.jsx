import { TableCard, TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import CommissionView from "./CommissionView";
import {
  commissionColumns,
  commissionSortFields,
  commissionTotals,
  commissionExport,
  number,
} from "./commissionColumns";

export default function CommissionTable({
  rows,
  totals,
  loading,
  searched,
  onReload,
  onProductCount,
  onSaleDetails,
}) {
  const summary = commissionTotals(totals, rows);
  const schema = commissionColumns.map((column) =>
    column.key !== "incentives"
      ? column
      : {
          ...column,
          render: (row) => (
            <div className="space-y-2">
              <div>IC: {number(row.incentiveCashBack)}</div>
              <button
                type="button"
                className="text-sky-700 underline dark:text-sky-300"
                onClick={(event) => onProductCount(row, event)}
                title="View Product Count Details"
              >
                PC: {number(row.productCount)}
              </button>
              <div>
                <button
                  type="button"
                  className="text-sky-700 underline dark:text-sky-300"
                  onClick={() => onSaleDetails(row)}
                  title="View Product-wise Sale Details"
                >
                  Sale Details
                </button>
              </div>
            </div>
          ),
        },
  );
  return (
    <TableCard
      title="Dealer Sale Commission Report"
      compactHeaderActions
      loading={loading}
      onReload={searched ? onReload : undefined}
      headerActions={<ExportCSV data={commissionExport(rows)} />}
    >
      {
        <GroupedRecordsTable
          data={rows.map((row, index) => ({ ...row, id: index + 1 }))}
          schema={schema}
          sortFields={commissionSortFields}
          showStatus={false}
          actionCell={CommissionView}
          totalKey="reportTotal"
          sortId="commission-report-sort"
          emptyMessage={
            searched ? "No data found" : "Search দিন, তারপর data show হবে।"
          }
          renderFooter={() =>
            searched && rows.length ? (
              <TableFooter>
                <tr className="[&_td]:p-2 [&_td]:align-top">
                  <td colSpan={2} className="text-right font-semibold">
                    Total
                  </td>
                  {commissionColumns.slice(1).map((column) => (
                    <td key={column.key}>
                      <div className="space-y-1">
                        {column.fields.map((item) => (
                          <div key={item.key}>
                            {item.label}: {item.value(summary)}
                          </div>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </TableFooter>
            ) : null
          }
        />
      }
    </TableCard>
  );
}
