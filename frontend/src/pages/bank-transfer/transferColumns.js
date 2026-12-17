import dayjs from "dayjs";
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "—";
export const status = (row) =>
  typeof row.status === "object" ? row.status?.status : row.status;
export const amount = (row) =>
  Number.isFinite(Number(row.amount)) ? Number(row.amount) : 0;
const bank = (value) =>
  typeof value === "string"
    ? value
    : [value?.bankName, value?.accountNo].filter(Boolean).join(" · ");
const f = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const transferColumns = [
  { key: "status", label: "Status", value: (row) => text(status(row)) },
  {
    key: "transfer",
    label: "Transfer / Date",
    fields: [
      f("id", "ID"),
      f("btrId", "BTR ID"),
      f("transactionDate", "Transfer Date", (row) => date(row.transactionDate)),
    ],
  },
  {
    key: "banks",
    label: "Bank From / To",
    fields: [
      f("bankFrom", "From", (row) => bank(row.bankFrom)),
      f("bankTo", "To", (row) => bank(row.bankTo)),
    ],
  },
  {
    key: "payment",
    label: "Type / Mode / Reference",
    fields: [
      f("transferType", "Type"),
      f("modeOfTransfer", "Mode"),
      f("transactionId", "Transaction ID"),
    ],
  },
  {
    key: "cheque",
    label: "Cheque",
    fields: [
      f("chequeNo", "Cheque No"),
      f("chequeDate", "Cheque Date", (row) => date(row.chequeDate)),
    ],
  },
  {
    key: "purpose",
    label: "Purpose / Note",
    fields: [f("trPurpose", "Purpose"), f("note", "Note")],
  },
  { key: "amount", label: "Amount", value: (row) => money(amount(row)) },
  {
    key: "authorization",
    label: "Authorization",
    fields: [f("entryBy", "Entry By"), f("appBy", "Approved By")],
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
export const transferSortFields = transferColumns.flatMap(
  (column) =>
    column.fields || [
      {
        key: column.key,
        label: column.label,
        value: column.key === "amount" ? amount : column.value,
      },
    ],
);
