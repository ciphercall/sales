import { Fragment } from "react";
import {
  Table,
  TableHead,
  TableHeaderCell,
  TableBody,
  TableRow,
  TableCell,
  TableFooter,
  RowActions,
  StatusBadge,
} from "@/components/table";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { amount, date, groupIssues, requestedAmount } from "./issueHelpers";

const colors = [
  "bg-green-100 dark:bg-green-900/30",
  "bg-yellow-100 dark:bg-yellow-900/20",
  "bg-blue-100 dark:bg-blue-900/30",
  "bg-purple-100 dark:bg-purple-900/30",
  "bg-pink-100 dark:bg-pink-900/30",
];
const headers = [
  "Actions",
  "Status",
  "Employee / Sector",
  "Voucher / Issue Date",
  "Amounts",
  "Accounts / Payment",
  "Purpose / Note",
  "Authorization",
];
const amountFields = [
  ["Requested Amount", requestedAmount],
  ["Approved Amount", (row) => Number(row.approved_amount || 0)],
  ["Settled Amount", (row) => Number(row.settled_amount || 0)],
  ["Remaining Amount", (row) => Number(row.remaining_amount || 0)],
];
function Amounts({ getValue }) {
  return (
    <div className="min-w-[180px] space-y-1">
      {amountFields.map(([label, read]) => (
        <div
          key={label}
          className="flex justify-between gap-3 whitespace-nowrap"
        >
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}:
          </span>
          <span>{amount(getValue(read))}</span>
        </div>
      ))}
    </div>
  );
}
function Field({ label, children }) {
  return (
    <div>
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {label}:{" "}
      </span>
      {children || "—"}
    </div>
  );
}
const p = permissions.suspenseIssue;
const actions = [
  {
    value: "view",
    label: "View",
    icon: "heroicons-outline:eye",
    permission: p.read,
  },
  {
    value: "status",
    label: "Status",
    icon: "heroicons-outline:cog",
    permission: p.status,
  },
  {
    value: "edit",
    label: "Edit",
    icon: "heroicons:pencil-square",
    permission: p.update,
  },
  {
    value: "delete",
    label: "Delete",
    icon: "heroicons-outline:trash",
    permission: p.delete,
  },
];

export default function SuspenseIssueTable({
  data = [],
  loading,
  onAction,
  selectedIds,
  setSelectedIds,
}) {
  const allSelected =
    data.length > 0 && data.every((row) => selectedIds.includes(row.id));
  const toggle = (id) =>
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );
  return (
    <Table aria-busy={loading}>
      <TableHead>
        <tr>
          {headers.map((header, index) => (
            <TableHeaderCell
              key={header}
              className={
                index === 0 ? "w-[72px] whitespace-nowrap !px-2" : undefined
              }
            >
              {index === 0 ? (
                <div className="flex items-center gap-2">
                  <Renderer permissions={[p.multi]}>
                    <input
                      type="checkbox"
                      aria-label="Select all issues"
                      checked={allSelected}
                      onChange={() =>
                        setSelectedIds(
                          allSelected ? [] : data.map((row) => row.id),
                        )
                      }
                    />
                  </Renderer>
                  {header}
                </div>
              ) : (
                header
              )}
            </TableHeaderCell>
          ))}
        </tr>
      </TableHead>
      <TableBody>
        {groupIssues(data).map((group, index) => (
          <Fragment key={group.key}>
            <tr className={colors[index % colors.length]}>
              <TableCell colSpan={headers.length}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    Company:{" "}
                    {group.company?.nameEn ||
                      group.company?.name ||
                      "No Company"}
                  </span>
                  <span className="ml-auto text-xs text-slate-500">
                    {group.rows.length}{" "}
                    {group.rows.length === 1 ? "bill" : "bills"}
                  </span>
                  <span className="rounded bg-white/60 px-3 py-1 font-semibold dark:bg-slate-900/50">
                    Total: BDT {amount(group.total)}
                  </span>
                </div>
              </TableCell>
            </tr>
            {group.rows.map((row) => (
              <TableRow
                key={row.id}
                className={
                  selectedIds.includes(row.id)
                    ? "bg-amber-100 dark:bg-amber-500/20"
                    : colors[index % colors.length]
                }
              >
                <TableCell className="w-[72px] !px-2">
                  <div className="flex items-center gap-1">
                    <Renderer permissions={[p.multi]}>
                      <input
                        type="checkbox"
                        aria-label={`Select issue ${row.id}`}
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggle(row.id)}
                      />
                    </Renderer>
                    <RowActions
                      row={row}
                      actions={actions}
                      onAction={onAction}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <Renderer permissions={[p.status]} status={row.status}>
                    <button
                      type="button"
                      aria-label={`Update status for issue ${row.id}`}
                      onClick={() => onAction("status", row)}
                      className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
                    >
                      <StatusBadge status={row.status} />
                    </button>
                  </Renderer>
                </TableCell>
                <TableCell>
                  <div className="min-w-[150px] space-y-1">
                    <div className="font-semibold">
                      {row.employee?.employeeName || "—"}
                    </div>
                    <Field label="Sector">{row.sector?.name}</Field>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1 whitespace-nowrap">
                    <div className="font-semibold">
                      {row.voucher_number || "—"}
                    </div>
                    <Field label="Issue Date">
                      {date(row.issue_date || row.created_at)}
                    </Field>
                  </div>
                </TableCell>
                <TableCell>
                  <Amounts getValue={(read) => read(row)} />
                </TableCell>
                <TableCell>
                  <div className="min-w-[220px] space-y-1">
                    <Field label="Account Ledger">
                      {row.accountLedgerName?.name}
                    </Field>
                    <Field label="Payment Head">
                      {row.bank?.name ||
                        row.bank?.bankName ||
                        row.bank?.shortName}
                    </Field>
                    <Field label="Payment Method">{row.payment_method}</Field>
                    <Field label="Payment Reference">
                      {row.payment_reference}
                    </Field>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-[170px] space-y-1">
                    <Field label="Purpose">{row.purpose}</Field>
                    <Field label="Note">{row.note}</Field>
                    {row.rejection_reason && (
                      <div className="text-xs text-danger-500">
                        Rejection Reason: {row.rejection_reason}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-[130px] space-y-1">
                    <Field label="Created By">{row.cr_by}</Field>
                    <Field label="Approved By">{row.app_by}</Field>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </Fragment>
        ))}
        {!data.length && (
          <TableRow>
            <TableCell colSpan={headers.length} className="py-6 text-center">
              {loading ? "Loading issues..." : "No suspense issues available"}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
      <TableFooter>
        <tr>
          <TableCell colSpan={4} className="text-right">
            Total
          </TableCell>
          <TableCell>
            <Amounts
              getValue={(read) => data.reduce((sum, row) => sum + read(row), 0)}
            />
          </TableCell>
          <TableCell colSpan={3} />
        </tr>
      </TableFooter>
    </Table>
  );
}
