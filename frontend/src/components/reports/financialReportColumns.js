import dayjs from "dayjs";
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY") : "—";
export const amount = (row) => {
  const n = Number(String(row.amount ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const f = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const reportColumns = [
  {
    key: "voucher",
    label: "ID / Voucher / Date",
    fields: [
      f("id", "ID"),
      f("voucherNo", "Voucher No"),
      f("recDate", "Date", (row) => date(row.recDate)),
    ],
  },
  {
    key: "party",
    label: "Company / Payment For / Chart Head",
    fields: [
      f("companyname", "Company"),
      f("paymentforname", "Payment For"),
      f("chartofheadname", "Chart Head"),
    ],
  },
  {
    key: "payment",
    label: "Bank / Transaction",
    fields: [
      f("bankname", "Bank"),
      f("trxId", "Transaction ID"),
      f("ref", "Reference"),
    ],
  },
  {
    key: "cheque",
    label: "Cheque Information",
    fields: [
      f("checkNo", "Cheque No"),
      f("checkDate", "Cheque Date", (row) => date(row.checkDate)),
    ],
  },
  { key: "note", label: "Note", fields: [f("note", "Note")] },
  { key: "amount", label: "Amount", value: (row) => money(amount(row)) },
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
export const reportSortFields = reportColumns.flatMap(
  (column) =>
    column.fields || [{ key: column.key, label: column.label, value: amount }],
);
