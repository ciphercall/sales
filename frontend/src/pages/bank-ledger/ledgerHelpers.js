import dayjs from "dayjs";
export const number = (value) => {
  const n = Number(String(value ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const money = (value) =>
  number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "—";
export function prepareLedger(data = {}) {
  const previousBalance = number(data.previousBalance);
  let balance = previousBalance,
    totalDebit = 0,
    totalCredit = 0;
  const rows = (Array.isArray(data.reportData) ? data.reportData : []).map(
    (row, index) => {
      const debit = number(row.debit),
        credit = number(row.credit);
      const openingBalance = balance;
      totalDebit += debit;
      totalCredit += credit;
      balance += debit - credit;
      return {
        ...row,
        debit,
        credit,
        balance,
        openingBalance,
        serial: index + 1,
        _ledgerKey: `transaction-${index}`,
      };
    },
  );
  return {
    rows,
    previousBalance,
    totalDebit,
    totalCredit,
    closingBalance: balance,
  };
}
export const openingRow = (balance) => ({
  _ledgerKey: "opening-balance",
  isBF: true,
  bankname: "BF",
  debit: 0,
  credit: 0,
  balance,
});
const field = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const ledgerColumns = [
  {
    key: "serial",
    label: "SN",
    value: (row) => (row.isBF ? "—" : text(row.serial)),
  },
  {
    key: "bank",
    label: "Bank / Company",
    fields: [
      field("bankcode", "Bank Code"),
      field("bankname", "Bank"),
      field("companyname", "Company"),
    ],
  },
  {
    key: "voucher",
    label: "Voucher / Type / Date",
    fields: [
      field("voucherNo", "Voucher No"),
      field("voucherType", "Voucher Type"),
      field("voucherDate", "Voucher Date", (row) =>
        row.isBF ? "" : date(row.voucherDate),
      ),
    ],
  },
  { key: "debit", label: "Debit", value: (row) => money(row.debit) },
  { key: "credit", label: "Credit", value: (row) => money(row.credit) },
  { key: "balance", label: "Balance", value: (row) => money(row.balance) },
  { key: "note", label: "Note", fields: [field("note", "Note")] },
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  ...(column.fields
    ? {
        lines: (row) =>
          row.isBF
            ? column.key === "bank"
              ? ["BF"]
              : []
            : column.fields.map((item) => `${item.label}: ${item.value(row)}`),
      }
    : {}),
}));
