import Card from "@/components/ui/Card";
import { useState } from "react";
import { ChevronDownIcon } from "@heroicons/react/16/solid";
import { DataTable, TableFooter, StatusBadge } from "@/components/table";
import { formatDate } from "../helpers/date";

export const suspenseAvailableAmount = (row) =>
  Number(
    row.remaining_amount ?? row.approved_amount ?? row.advance_amount ?? 0,
  );
const money = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const Field = ({ label, value }) => (
  <div>
    <span className="text-xs text-slate-500 dark:text-slate-400">
      {label}:{" "}
    </span>
    {value ?? "—"}
  </div>
);
const amountFields = [
  [
    "Requested",
    (row) => Number(row.requested_amount ?? row.advance_amount ?? 0),
  ],
  ["Approved", (row) => Number(row.approved_amount ?? row.advance_amount ?? 0)],
  ["Settled", (row) => Number(row.settled_amount ?? 0)],
  ["Remaining", suspenseAvailableAmount],
];
function Amounts({ read }) {
  return (
    <div className="min-w-[180px] space-y-1">
      {amountFields.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}:
          </span>
          <span className="tabular-nums">{money(read(value))}</span>
        </div>
      ))}
    </div>
  );
}
export default function SuspenseTable({ suspenses = [] }) {
  const [showTotals, setShowTotals] = useState(false);
  const columns = [
    { key: "id", header: "ID" },
    {
      key: "voucher",
      header: "Voucher / Issue Date",
      render: (row) => (
        <div className="space-y-1">
          <strong>{row.voucher_number || "—"}</strong>
          <Field label="Issue Date" value={formatDate(row.issue_date)} />
        </div>
      ),
    },
    {
      key: "entities",
      header: "Company / Sector / Employee",
      render: (row) => (
        <div className="min-w-[170px] space-y-1">
          <Field
            label="Company"
            value={row.companyName || row.company?.nameEn || row.company?.name}
          />
          <Field label="Sector" value={row.sectorName || row.sector?.name} />
          <Field
            label="Employee"
            value={row.employeeName || row.employee?.employeeName}
          />
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "amounts",
      header: "Amounts",
      render: (row) => <Amounts read={(value) => value(row)} />,
    },
    {
      key: "heads",
      header: "Account Heads",
      render: (row) => (
        <div className="min-w-[160px] space-y-1">
          <Field
            label="Receive Account Head"
            value={row.receiveAccountHeadName || row.accountLedgerName?.name}
          />
          <Field
            label="Payment Head"
            value={row.paymentHeadName || row.bank?.shortName || row.bank?.name}
          />
        </div>
      ),
    },
    {
      key: "payment",
      header: "Payment",
      render: (row) => (
        <div className="min-w-[140px] space-y-1">
          <Field label="Method" value={row.payment_method} />
          <Field label="Reference" value={row.payment_reference} />
        </div>
      ),
    },
    {
      key: "purpose",
      header: "Purpose / Note",
      render: (row) => (
        <div className="min-w-[170px] space-y-1">
          <Field label="Purpose" value={row.purpose} />
          <Field label="Note" value={row.note} />
          {row.rejection_reason && (
            <Field label="Rejection Reason" value={row.rejection_reason} />
          )}
        </div>
      ),
    },
    {
      key: "authorization",
      header: "Authorization",
      render: (row) => (
        <div className="min-w-[130px] space-y-1">
          <Field
            label="Created By"
            value={row.createdByName || row.createdBy?.name}
          />
          <Field
            label="Approved By"
            value={row.approvedByName || row.approvedBy?.name}
          />
        </div>
      ),
    },
  ];
  return (
    <Card
      title="Suspense List"
      className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
      bodyClass="p-0"
      headerslot={
        <span className="rounded-full bg-primary-500/10 px-3 py-1 text-xs font-medium text-primary-500">
          {suspenses.length} {suspenses.length === 1 ? "record" : "records"}
        </span>
      }
    >
      <div className="overflow-x-auto">
        <DataTable
          className="min-w-[1500px]"
          columns={columns}
          data={suspenses}
          footer={
            <TableFooter>
              <tr>
                <td colSpan={columns.length} className="p-2">
                  <button
                    type="button"
                    aria-expanded={showTotals}
                    aria-controls="suspense-totals"
                    onClick={() => setShowTotals((value) => !value)}
                    className="flex items-center gap-2 rounded px-2 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
                  >
                    Total
                    <ChevronDownIcon
                      className={`h-4 w-4 transition-transform ${showTotals ? "rotate-180" : ""}`}
                    />
                  </button>
                </td>
              </tr>
              {showTotals && (
                <tr id="suspense-totals">
                  <td colSpan={4} />
                  <td className="p-2">
                    <Amounts
                      read={(value) =>
                        suspenses.reduce((sum, row) => sum + value(row), 0)
                      }
                    />
                  </td>
                  <td colSpan={4} />
                </tr>
              )}
            </TableFooter>
          }
        />
      </div>
    </Card>
  );
}
