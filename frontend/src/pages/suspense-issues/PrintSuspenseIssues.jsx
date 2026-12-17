import WaveLoader from "@/components/ui/WaveLoader";
import { lazy, Suspense, useMemo } from "react";
import { amount, date, requestedAmount } from "./issueHelpers";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const field = (key, label, value) => ({ key, label, value });
const amounts = [
  ["requested", "Requested", requestedAmount],
  ["approved", "Approved", (row) => Number(row.approved_amount || 0)],
  ["settled", "Settled", (row) => Number(row.settled_amount || 0)],
  ["remaining", "Remaining", (row) => Number(row.remaining_amount || 0)],
];
export const issuePrintColumns = [
  { key: "id", label: "ID", width: "4%" },
  { key: "status", label: "Status", width: "7%" },
  {
    key: "employee",
    label: "Company / Employee",
    width: "18%",
    fields: [
      field(
        "company",
        "Company",
        (row) => row.company?.nameEn || row.company?.name || "—",
      ),
      field("employee", "Employee", (row) => row.employee?.employeeName || "—"),
      field("sector", "Sector", (row) => row.sector?.name || "—"),
    ],
  },
  {
    key: "voucher",
    label: "Voucher / Issue Date",
    width: "12%",
    fields: [
      field("voucher", "Voucher", (row) => row.voucher_number || "—"),
      field("date", "Issue Date", (row) =>
        date(row.issue_date || row.created_at),
      ),
    ],
  },
  {
    key: "amounts",
    label: "Amounts",
    width: "15%",
    fields: amounts.map(([key, label, read]) =>
      field(key, label, (row) => `${label}: ${amount(read(row))}`),
    ),
  },
  {
    key: "payment",
    label: "Accounts / Payment",
    width: "20%",
    fields: [
      field(
        "ledger",
        "Account Ledger",
        (row) => `Account Ledger: ${row.accountLedgerName?.name || "—"}`,
      ),
      field(
        "head",
        "Payment Head",
        (row) =>
          `Payment Head: ${row.bank?.name || row.bank?.bankName || row.bank?.shortName || "—"}`,
      ),
      field(
        "method",
        "Payment Method",
        (row) => `Method: ${row.payment_method || "—"}`,
      ),
      field(
        "reference",
        "Payment Reference",
        (row) => `Reference: ${row.payment_reference || "—"}`,
      ),
    ],
  },
  {
    key: "purpose",
    label: "Purpose / Note",
    width: "14%",
    fields: [
      field("purpose", "Purpose", (row) => `Purpose: ${row.purpose || "—"}`),
      field("note", "Note", (row) => `Note: ${row.note || "—"}`),
    ],
  },
  {
    key: "authorization",
    label: "Authorization",
    width: "10%",
    fields: [
      field(
        "created",
        "Created By",
        (row) => `Created By: ${row.cr_by || "—"}`,
      ),
      field(
        "approved",
        "Approved By",
        (row) => `Approved By: ${row.app_by || "—"}`,
      ),
    ],
  },
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  ...(column.fields
    ? { lines: (row) => column.fields.map((item) => item.value(row)) }
    : {}),
}));
const detailFields = [
  field(
    "rejection_reason",
    "Rejection Reason",
    (row) => row.rejection_reason || "—",
  ),
  ...["approved_at", "rejected_at", "paid_at", "settled_at"].map((key) =>
    field(key, key.replaceAll("_", " "), (row) =>
      row[key] ? date(row[key]) : "—",
    ),
  ),
];
export default function PrintSuspenseIssues({ data = [], filters = {} }) {
  const summarySections = useMemo(
    () => [
      {
        title: "Applied filters",
        fields: Object.entries(filters)
          .filter(
            ([, value]) =>
              value != null &&
              value !== "" &&
              (!Array.isArray(value) || value.length),
          )
          .map(([key, value]) => ({
            label: key.replaceAll("_", " "),
            value: Array.isArray(value) ? value.join(", ") : value,
          })),
      },
      {
        title: "Totals",
        inline: true,
        fields: amounts.map(([, label, read]) => ({
          label,
          value: amount(data.reduce((sum, row) => sum + read(row), 0)),
        })),
      },
    ],
    [data, filters],
  );
  return (
    <Suspense
      fallback={
        <div className="flex justify-center p-4">
          <WaveLoader label="Loading print preview" />
        </div>
      }
    >
      <TablePdfViewer
        title="Suspense Issues"
        filename="suspense-issues.pdf"
        data={data}
        columns={issuePrintColumns}
        summarySections={summarySections}
        detailFields={detailFields}
        detailLayout="sentence"
        getRowLabel={(row) => `Suspense Issue #${row.id}`}
      />
    </Suspense>
  );
}
