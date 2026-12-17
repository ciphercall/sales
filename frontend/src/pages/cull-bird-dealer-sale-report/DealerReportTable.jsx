import { TableCard, TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import DealerReportView from "./DealerReportView";
import {
  reportColumns,
  sortFields,
  number,
  reportTotal,
  exportRows,
} from "./reportColumns";

export default function DealerReportTable({
  rows,
  totals,
  loading,
  searched,
  onReload,
}) {
  const data = rows.map((row, index) => ({ ...row, id: index + 1 }));
  const total = (key) => number(reportTotal(totals, rows, key));
  return (
    <TableCard
      title="Cull Bird Dealer Sale Report"
      compactHeaderActions
      loading={loading}
      onReload={onReload}
      headerActions={<ExportCSV data={exportRows(rows)} />}
    >
      {
        <GroupedRecordsTable
          data={data}
          schema={reportColumns}
          sortFields={sortFields}
          showStatus={false}
          actionCell={DealerReportView}
          totalKey="reportTotal"
          sortId="cull-bird-dealer-report-sort"
          emptyMessage={
            searched ? "No data found" : "Search দিন, তারপর data show হবে।"
          }
          renderFooter={() =>
            searched && rows.length > 0 ? (
              <TableFooter>
                <tr className="[&_td]:p-2 [&_td]:align-top">
                  <td colSpan={2} className="text-right font-semibold">
                    Total
                  </td>
                  <td>
                    Current: {total("currentBalance")}
                    <br />
                    Ledger:{" "}
                    {totals.ledgerRunningBalance == null &&
                    !rows.some((row) => row.ledgerRunningBalance != null)
                      ? "—"
                      : total("ledgerRunningBalance")}
                  </td>
                  <td>
                    Sale Qty (KG): {total("totalSaleQty")}
                    <br />
                    Sale Qty (PCS): {total("totalSalePcs")}
                    <br />
                    Sale Amount: {total("totalSaleAmount")}
                  </td>
                  <td>PR Total: {total("companyWiseReceivedTotal")}</td>
                  <td>
                    Due Limit: {total("dueLimitTotal")}
                    <br />
                    Due Amount: {total("dueAmount")}
                  </td>
                </tr>
              </TableFooter>
            ) : null
          }
        />
      }
    </TableCard>
  );
}
