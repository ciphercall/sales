import WaveLoader from "@/components/ui/WaveLoader";
import { lazy, Suspense, useMemo } from "react";
import { formatDate } from "./helpers/date";
import { normalizeSettlementRelations } from "./helpers/normalizeRelations";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const money = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const amountField = (key, label) => ({
  key,
  label,
  value: (row) => `${label}: ${money(row[key])}`,
});
const amountGroups = [
  [
    "amounts",
    "Amounts",
    "16%",
    [
      ["advance_amount", "Advance"],
      ["expense_total", "Expense"],
      ["used_total", "Used"],
    ],
  ],
  [
    "payment",
    "Return / Payment",
    "18%",
    [
      ["return_amount", "Return"],
      ["payable_amount", "Payable"],
      ["cash_return_received", "Cash Received"],
      ["cash_paid_to_employee", "Cash Paid"],
    ],
  ],
  [
    "carried",
    "Employee Carried",
    "14%",
    [
      ["employee_due_carried", "Due"],
      ["employee_payable_carried", "Payable"],
    ],
  ],
];
export const settlementPrintColumns = [
  { key: "id", label: "ID", width: "5%" },
  {
    key: "settlement",
    label: "Settlement",
    width: "15%",
    fields: [
      {
        key: "voucher",
        label: "Suspense Voucher",
        value: (row) =>
          row.suspense.map((item) => item.voucher_number).join(", ") || "—",
      },
      {
        key: "date",
        label: "Date",
        value: (row) => formatDate(row.settlement_date),
      },
    ],
  },
  { key: "status", label: "Status", width: "8%" },
  {
    key: "company",
    label: "Company / Sector",
    width: "14%",
    fields: [
      {
        key: "company",
        label: "Company",
        value: (row) => row.company?.nameEn || row.company?.name || "—",
      },
      {
        key: "sector",
        label: "Sector",
        value: (row) => row.sector?.name || "—",
      },
    ],
  },
  {
    key: "employee",
    label: "Employee",
    width: "10%",
    value: (row) => row.employee?.employeeName || "—",
  },
  ...amountGroups.map(([key, label, width, fields]) => ({
    key,
    label,
    width,
    fields: fields.map(([key, label]) => amountField(key, label)),
  })),
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  ...(column.fields
    ? { lines: (row) => column.fields.map((field) => field.value(row)) }
    : {}),
}));

export const settlementPrintDetails = [
  ["payment_method", "Payment Method"],
  ["payment_reference", "Payment Reference"],
  ["note", "note"],
  ["createdBy", "Created By"],
  ["approvedBy", "Approved By"],
]
  .map(([key, label]) => ({ key, label, value: (row) => row[key] || "—" }))
  .concat([
    ...[
      ["accountLedgerName", "Receive Account Head"],
      ["bank", "Payment Head"],
      ["expenseLedger", "Expense Head"],
      ["payableLedger", "Payable Ledger"],
      ["receivableLedger", "Receivable Ledger"],
    ].map(([key, label]) => ({
      key,
      label,
      value: (row) => row[key]?.shortName || row[key]?.name || "—",
    })),
  ]);

export const settlementPrintTables = [
  {
    key: "suspense",
    label: "Suspense",
    rows: (row) => row.suspense,
    columns: [
      {
        key: "issue_date",
        label: "Issue Date",
        value: (row) => formatDate(row.issue_date),
      },
      { key: "voucher_number", label: "Voucher" },
      { key: "purpose", label: "Purpose", weight: 2 },
      {
        key: "advance_amount",
        label: "Amount",
        value: (row) => money(row.advance_amount),
      },
      { key: "payment_method", label: "Payment Method" },
      { key: "status", label: "Status" },
    ],
  },
  {
    key: "expenses",
    label: "Expenses",
    rows: (row) => row.expense,
    columns: [
      { key: "date", label: "Date", value: (row) => formatDate(row.date) },
      { key: "voucher_number", label: "Voucher" },
      { key: "amount", label: "Amount", value: (row) => money(row.amount) },
      { key: "payment_method", label: "Payment Method" },
      { key: "status", label: "Status" },
      { key: "note", label: "Note", weight: 2 },
    ],
  },
];

export default function PrintSettlements({ data = [], filters = {} }) {
  const rows = useMemo(() => data.map(normalizeSettlementRelations), [data]);
  const summarySections = useMemo(
    () => [
      {
        title: "Applied filters",
        fields: Object.entries(filters)
          .filter(([, value]) => value !== "" && value != null)
          .map(([key, value]) => ({ label: key.replaceAll("_", " "), value })),
      },
      {
        title: "Page Totals",
        inline: true,
        fields: amountGroups
          .flatMap(([, , , fields]) => fields)
          .map(([key, label]) => ({
            label,
            value: money(
              rows.reduce((sum, row) => sum + Number(row[key] ?? 0), 0),
            ),
          })),
      },
    ],
    [rows, filters],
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
        title="Settlement Information"
        filename="settlements.pdf"
        data={rows}
        columns={settlementPrintColumns}
        detailFields={settlementPrintDetails}
        getRowLabel={(row) => `Settlement #${row.id}`}
        maxDetailColumns={3}
        detailLayout="sentence"
        recordTables={settlementPrintTables}
        summarySections={summarySections}
      />
    </Suspense>
  );
}
