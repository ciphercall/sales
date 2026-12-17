import dayjs from "dayjs";
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const amount = (row) => {
  const n = Number(String(row.debit ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const money = (value) =>
  Number(String(value ?? 0).replace(/,/g, "")).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "—";
export const statusCode = (row) =>
  typeof row.status === "object" ? row.status?.status : row.status;
export const statusLabel = (row) =>
  ({ 0: "Pending", 1: "Approved", 2: "Rejected" })[statusCode(row)] ||
  "Unknown";
const name = (value, key = "name") =>
  typeof value === "object" && value !== null ? value[key] : value;
const f = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const journalColumns = [
  { key: "status", label: "Status", value: statusLabel },
  {
    key: "voucher",
    label: "ID / Voucher / Date",
    fields: [
      f("id", "ID"),
      f("voucherNo", "Voucher No"),
      f("voucherDate", "Voucher Date", (row) => date(row.voucherDate)),
    ],
  },
  {
    key: "company",
    label: "Company / Sector",
    fields: [
      f("company", "Company", (row) => name(row.company, "nameEn")),
      f("sector", "Sector", (row) => name(row.sector)),
    ],
  },
  {
    key: "debitAccounts",
    label: "Debit Accounts",
    fields: [
      f("debitSubGroup", "Debit SubGroup", (row) => name(row.debitSubGroup)),
      f("debitHead", "Debit Ledger", (row) => name(row.debitHead)),
    ],
  },
  {
    key: "creditAccounts",
    label: "Credit Accounts",
    fields: [
      f("creditSubGroup", "Credit SubGroup", (row) => name(row.creditSubGroup)),
      f("creditHead", "Credit Ledger", (row) => name(row.creditHead)),
    ],
  },
  {
    key: "reference",
    label: "Transaction / Cheque",
    fields: [
      f("trxId", "Transaction No"),
      f("ref", "Reference"),
      f("checkNo", "Cheque No"),
      f("checkDate", "Cheque Date", (row) => date(row.checkDate)),
    ],
  },
  { key: "note", label: "Note", fields: [f("note", "Note")] },
  { key: "debit", label: "Amount", value: (row) => money(amount(row)) },
  {
    key: "authorization",
    label: "Authorization",
    fields: [f("createdBy", "Created By"), f("appBy", "Approved By")],
  },
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  ...(column.fields
    ? {
        lines: (row) =>
          column.fields.map((field) => `${field.label}: ${field.value(row)}`),
      }
    : {}),
}));
export const journalSortFields = journalColumns.flatMap(
  (column) =>
    column.fields || [
      {
        key: column.key,
        label: column.label,
        value: column.key === "debit" ? amount : column.value,
      },
    ],
);
