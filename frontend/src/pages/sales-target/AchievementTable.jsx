import { useState, Fragment } from "react";
import {
  Table,
  TableHead,
  TableHeaderCell,
  TableBody,
  TableRow,
  TableCard,
  TableCell,
  TableFooter,
  TablePagination,
  RowActions,
} from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import permissions from "@/constant/permissions";
import AuthorizationService from "@/services/AuthorizationService";
import {
  achievementColumns,
  achievementRows,
  format,
} from "./achievementColumns";
export default function AchievementTable({
  report,
  onReload,
  loading = false,
}) {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const rows = achievementRows(report);
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / limit) - 1),
  );
  const visible = rows.slice(current * limit, (current + 1) * limit);
  const columns = [
    {
      key: "actions",
      header: "Actions",
      render: (row) => <AchievementView row={row} />,
    },
    ...achievementColumns.map((column) => ({
      ...column,
      header: column.label,
      render: (row) => column.value(row),
      cellClassName: [
        "serial",
        "month",
        "zoneName",
        "employeeName",
        "designationName",
      ].includes(column.key)
        ? "align-top"
        : "text-right align-top tabular-nums",
    })),
  ];
  return (
    <TableCard
      title="Target Achievement Details"
      loading={loading}
      compactHeaderActions
      onReload={onReload}
      headerActions={
        <ExportCSV
          data={rows.map((row) =>
            Object.fromEntries(
              achievementColumns.map((column) => [
                column.label,
                column.value(row),
              ]),
            ),
          )}
        />
      }
    >
      <div className="px-3 pb-2 text-right text-sm">{rows.length} records</div>
      <div className="max-h-[82.5vh] overflow-auto">
        <Table className="min-w-[1800px] [&_th]:px-2 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-amber-500 dark:[&_thead_th]:bg-yellow-900">
          <TableHead>
            <tr>
              {columns.map((column) => (
                <TableHeaderCell
                  key={column.key}
                  className={
                    column.key === "actions"
                      ? "w-px whitespace-nowrap !px-2"
                      : ""
                  }
                >
                  {column.header}
                </TableHeaderCell>
              ))}
            </tr>
          </TableHead>
          <TableBody>
            {visible.map((row) => (
              <Fragment key={row.id}>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell
                      key={column.key}
                      className={
                        column.key === "actions"
                          ? "w-px whitespace-nowrap !px-2"
                          : column.cellClassName
                      }
                    >
                      {column.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
                {row.lastInZone && (
                  <tr>
                    <TotalCells
                      label={`${row.zoneName} Total`}
                      values={row.zone.totals}
                      zoneTarget={row.zone.savedZoneTargetTon}
                    />
                  </tr>
                )}
              </Fragment>
            ))}
            {!visible.length && (
              <tr>
                <TableCell colSpan={14} className="p-8 text-center">
                  No report data found.
                </TableCell>
              </tr>
            )}
          </TableBody>
          <TableFooter className="sticky bottom-0 z-20 bg-amber-100 dark:bg-yellow-950">
            <tr>
              <TotalCells
                label="Grand Total"
                values={report.grandTotal}
                zoneTarget={report.grandTotal?.targetTon}
              />
            </tr>
          </TableFooter>
        </Table>
      </div>
      <TablePagination
        pagination={{
          first: current * limit,
          rows: limit,
          page: current,
          totalRecords: rows.length,
        }}
        rowsPerPageOptions={[25, 50, 75, 100]}
        loadDeliveries={(page, rows) => {
          setLimit(rows);
          setPage(page - 1);
        }}
      />
    </TableCard>
  );
}
function TotalCells({ label, values = {}, zoneTarget }) {
  return (
    <>
      <TableCell
        colSpan={6}
        className="bg-amber-100 text-right font-semibold dark:bg-yellow-950"
      >
        {label}
      </TableCell>
      {[
        values.targetTon,
        zoneTarget,
        values.soldBagQty,
        values.returnBagQty,
        values.achievementBagQty,
        values.achievementTon,
        values.achievementPercent,
        values.honorarium,
      ].map((value, index) => (
        <TableCell
          key={index}
          className="bg-amber-100 text-right font-semibold tabular-nums dark:bg-yellow-950"
        >
          {format(value, index > 5 ? 2 : 4)}
          {index === 6 ? "%" : ""}
        </TableCell>
      ))}
    </>
  );
}
function AchievementView({ row }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(null);
  return (
    <>
      <RowActions
        row={row}
        actions={[
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.salesTargetPlans.read,
          },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          title="Target Achievement Details"
          onClose={() => setOpen(false)}
          headerActions={<div ref={setTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl"
          themeClass="bg-teal-800 dark:bg-teal-950"
        >
          <GlobalViewPrint
            title="Target Achievement Details"
            printTarget={target}
            canPrint={new AuthorizationService().canShow(
              permissions.salesTargetPlans.print,
            )}
          >
            <h3 className="mb-4 text-lg font-semibold">{row.employeeName}</h3>
            <dl className="grid gap-4 sm:grid-cols-2">
              {achievementColumns.map((column) => (
                <div
                  key={column.key}
                  className="rounded-lg border border-slate-300 p-3 dark:border-slate-600"
                >
                  <dt className="text-xs text-slate-500 dark:text-slate-400">
                    {column.label}
                  </dt>
                  <dd className="mt-1 text-sm">{column.value(row)}</dd>
                </div>
              ))}
            </dl>
          </GlobalViewPrint>
        </Modal>
      )}
    </>
  );
}
